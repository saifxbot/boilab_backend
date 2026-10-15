import { HttpStatus, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import { StaffContextService } from '@app/auth/staff-context.service';
import { AuditService } from '@app/audit/audit.service';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import type { AttachAssetDto } from './dto/attach-asset.dto';
import type { AttachAssetResponseDto } from './dto/version-response.dto';

interface UploadRow extends QueryResultRow {
  status: string;
  s3_bucket: string;
  s3_key: string;
  file_name: string;
  content_type: string;
  size_bytes: string;
  checksum_sha256: string | null;
}

@Injectable()
export class AdminBookAssetsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
    private readonly staffContext: StaffContextService,
  ) {}

  async attachAsset(
    auth: AuthUser,
    bookId: string,
    dto: AttachAssetDto,
    requestId?: string,
  ): Promise<AttachAssetResponseDto> {
    const staff = await this.staffContext.resolve(auth);
    await this.assertBookExists(bookId);

    const uploadResult = await this.database.query<UploadRow>(
      `
        SELECT status, s3_bucket, s3_key, file_name, content_type,
               size_bytes, checksum_sha256
        FROM app_database.uploads
        WHERE id = $1
      `,
      [dto.uploadId],
    );
    const upload = uploadResult.rows[0];
    if (!upload) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Upload not found.',
        HttpStatus.NOT_FOUND,
      );
    }
    if (upload.status !== 'CLEAN') {
      throw new ApiException(
        ErrorCodes.Conflict,
        `Upload must be CLEAN to attach (current: ${upload.status}).`,
        HttpStatus.CONFLICT,
      );
    }
    if (!upload.checksum_sha256) {
      throw new ApiException(
        ErrorCodes.ValidationFailed,
        'Upload has no checksum; cannot attach.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    try {
      return await this.database.withTransaction(async (client) => {
        // Retire the current primary asset of the same role at book level.
        await client.query(
          `
            UPDATE app_database.book_files
            SET is_primary = false, status = 'RETIRED', retired_at = now()
            WHERE book_id = $1 AND role = $2 AND is_primary = true
              AND status = 'ACTIVE' AND book_version_id IS NULL
          `,
          [bookId, dto.role],
        );

        const inserted = await client.query<{ id: string }>(
          `
            INSERT INTO app_database.book_files (
              book_id, upload_id, role, status, is_primary,
              s3_bucket, s3_key, file_name, content_type, size_bytes, checksum_sha256
            )
            VALUES ($1, $2, $3, 'ACTIVE', true, $4, $5, $6, $7, $8, $9)
            RETURNING id
          `,
          [
            bookId,
            dto.uploadId,
            dto.role,
            upload.s3_bucket,
            upload.s3_key,
            upload.file_name,
            upload.content_type,
            upload.size_bytes,
            upload.checksum_sha256,
          ],
        );
        const assetId = inserted.rows[0].id;

        await this.audit.record(
          {
            actorType: 'STAFF',
            actorStaffProfileId: staff.staffProfileId,
            action: 'BOOK_ASSET_ATTACHED',
            resourceType: 'book_file',
            resourceId: assetId,
            requestId,
            metadata: { bookId, role: dto.role, uploadId: dto.uploadId },
          },
          client,
        );

        return { assetId, role: dto.role, isPrimary: true };
      });
    } catch (error) {
      if (error instanceof ApiException) {
        throw error;
      }
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String(error.code)
          : undefined;
      if (code === '23505') {
        throw new ApiException(
          ErrorCodes.Conflict,
          'This object is already attached to a book.',
          HttpStatus.CONFLICT,
        );
      }
      if (code === '23503') {
        throw new ApiException(
          ErrorCodes.ValidationFailed,
          'Referenced book or upload does not exist.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      throw error;
    }
  }

  private async assertBookExists(bookId: string): Promise<void> {
    const result = await this.database.query<{ exists: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM app_database.books WHERE id = $1) AS exists`,
      [bookId],
    );
    if (!result.rows[0].exists) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Book not found.',
        HttpStatus.NOT_FOUND,
      );
    }
  }
}
