import { HttpStatus, Injectable } from '@nestjs/common';
import type { PoolClient, QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import { StaffContextService } from '@app/auth/staff-context.service';
import { AuditService } from '@app/audit/audit.service';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import type {
  PreviewMode,
  UpdatePreviewSettingsDto,
} from './dto/preview-settings.dto';
import type { PreviewSettingsDto } from './dto/preview-settings-response.dto';

interface SettingsRow extends QueryResultRow {
  enabled: boolean;
  mode: string;
  percentage: string | number | null;
  range_start_locator: unknown;
  range_end_locator: unknown;
  sample_file_id: string | null;
  book_version_id: string | null;
  needs_revalidation: boolean;
  last_validated_at: Date | null;
  revision: number;
}

const COLUMNS = `
  enabled, mode, percentage, range_start_locator, range_end_locator,
  sample_file_id, book_version_id, needs_revalidation, last_validated_at,
  revision
`;
const PG_FOREIGN_KEY_VIOLATION = '23503';

@Injectable()
export class AdminBookPreviewSettingsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
    private readonly staffContext: StaffContextService,
  ) {}

  async get(bookId: string): Promise<PreviewSettingsDto> {
    const book = await this.database.query(
      `SELECT 1 FROM app_database.books WHERE id = $1`,
      [bookId],
    );
    if (book.rowCount === 0) {
      throw this.bookNotFound();
    }
    const result = await this.database.query<SettingsRow>(
      `SELECT ${COLUMNS} FROM app_database.preview_settings WHERE book_id = $1`,
      [bookId],
    );
    const row = result.rows[0];
    return row ? this.toDto(row, true) : this.defaultDto();
  }

  async upsert(
    auth: AuthUser,
    bookId: string,
    dto: UpdatePreviewSettingsDto,
    ifMatch: string | undefined,
    requestId?: string,
  ): Promise<PreviewSettingsDto> {
    const staff = await this.staffContext.resolve(auth);
    this.assertModePayload(dto);

    const percentage = dto.mode === 'PERCENTAGE' ? dto.percentage ?? null : null;
    const rangeStart =
      dto.mode === 'RANGE' ? this.toJson(dto.rangeStartLocator) : null;
    const rangeEnd =
      dto.mode === 'RANGE' ? this.toJson(dto.rangeEndLocator) : null;
    const sampleFileId =
      dto.mode === 'SAMPLE_FILE' ? dto.sampleFileId ?? null : null;

    try {
      const saved = await this.database.withTransaction(async (client) => {
        const book = await client.query(
          `SELECT 1 FROM app_database.books WHERE id = $1`,
          [bookId],
        );
        if (book.rowCount === 0) {
          throw this.bookNotFound();
        }
        const existing = await client.query<{ revision: number }>(
          `SELECT revision FROM app_database.preview_settings WHERE book_id = $1 FOR UPDATE`,
          [bookId],
        );

        if (existing.rows[0]) {
          this.assertIfMatch(ifMatch, existing.rows[0].revision);
          const updated = await client.query<SettingsRow>(
            `
              UPDATE app_database.preview_settings
              SET enabled = $2,
                  mode = $3,
                  percentage = $4,
                  range_start_locator = $5::jsonb,
                  range_end_locator = $6::jsonb,
                  sample_file_id = $7,
                  book_version_id = $8,
                  needs_revalidation = true,
                  updated_by_staff_id = $9,
                  revision = revision + 1,
                  updated_at = now()
              WHERE book_id = $1
              RETURNING ${COLUMNS}
            `,
            [
              bookId,
              dto.enabled,
              dto.mode,
              percentage,
              rangeStart,
              rangeEnd,
              sampleFileId,
              dto.bookVersionId ?? null,
              staff.staffProfileId,
            ],
          );
          await this.recordAudit(client, staff.staffProfileId, bookId, requestId, false);
          return updated.rows[0];
        }

        const inserted = await client.query<SettingsRow>(
          `
            INSERT INTO app_database.preview_settings
              (book_id, enabled, mode, percentage, range_start_locator,
               range_end_locator, sample_file_id, book_version_id,
               needs_revalidation, updated_by_staff_id)
            VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8, true, $9)
            RETURNING ${COLUMNS}
          `,
          [
            bookId,
            dto.enabled,
            dto.mode,
            percentage,
            rangeStart,
            rangeEnd,
            sampleFileId,
            dto.bookVersionId ?? null,
            staff.staffProfileId,
          ],
        );
        await this.recordAudit(client, staff.staffProfileId, bookId, requestId, true);
        return inserted.rows[0];
      });

      return this.toDto(saved, true);
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  private async recordAudit(
    client: PoolClient,
    staffProfileId: string,
    bookId: string,
    requestId: string | undefined,
    created: boolean,
  ): Promise<void> {
    await this.audit.record(
      {
        actorType: 'STAFF',
        actorStaffProfileId: staffProfileId,
        action: created
          ? 'PREVIEW_SETTINGS_CREATED'
          : 'PREVIEW_SETTINGS_UPDATED',
        resourceType: 'preview_setting',
        resourceId: bookId,
        requestId,
      },
      client,
    );
  }

  private bookNotFound(): ApiException {
    return new ApiException(
      ErrorCodes.NotFound,
      'Book not found.',
      HttpStatus.NOT_FOUND,
    );
  }

  private assertModePayload(dto: UpdatePreviewSettingsDto): void {
    const missing =
      (dto.mode === 'PERCENTAGE' &&
        (dto.percentage === undefined || dto.percentage === null)) ||
      (dto.mode === 'RANGE' &&
        (!dto.rangeStartLocator || !dto.rangeEndLocator)) ||
      (dto.mode === 'SAMPLE_FILE' && !dto.sampleFileId);
    if (missing) {
      throw new ApiException(
        ErrorCodes.ValidationFailed,
        this.modeRequirement(dto.mode),
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  private modeRequirement(mode: PreviewMode): string {
    switch (mode) {
      case 'PERCENTAGE':
        return 'percentage is required when mode is PERCENTAGE.';
      case 'RANGE':
        return 'rangeStartLocator and rangeEndLocator are required when mode is RANGE.';
      default:
        return 'sampleFileId is required when mode is SAMPLE_FILE.';
    }
  }

  private assertIfMatch(
    ifMatch: string | undefined,
    currentRevision: number,
  ): void {
    const raw = (ifMatch ?? '').replace(/^"|"$/g, '').trim();
    if (!raw) {
      throw new ApiException(
        ErrorCodes.PreconditionRequired,
        'If-Match is required to update existing preview settings.',
        HttpStatus.PRECONDITION_REQUIRED,
      );
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isInteger(parsed) || parsed !== currentRevision) {
      throw new ApiException(
        ErrorCodes.StaleResourceVersion,
        'Preview settings have been modified by someone else.',
        HttpStatus.PRECONDITION_FAILED,
      );
    }
  }

  private toJson(value: unknown): string | null {
    return value === undefined || value === null ? null : JSON.stringify(value);
  }

  private defaultDto(): PreviewSettingsDto {
    return {
      configured: false,
      enabled: false,
      mode: 'PERCENTAGE',
      percentage: null,
      rangeStartLocator: null,
      rangeEndLocator: null,
      sampleFileId: null,
      bookVersionId: null,
      needsRevalidation: false,
      lastValidatedAt: null,
      revision: 0,
    };
  }

  private toDto(row: SettingsRow, configured: boolean): PreviewSettingsDto {
    return {
      configured,
      enabled: row.enabled,
      mode: row.mode,
      percentage: row.percentage === null ? null : Number(row.percentage),
      rangeStartLocator:
        (row.range_start_locator as Record<string, unknown> | null) ?? null,
      rangeEndLocator:
        (row.range_end_locator as Record<string, unknown> | null) ?? null,
      sampleFileId: row.sample_file_id,
      bookVersionId: row.book_version_id,
      needsRevalidation: row.needs_revalidation,
      lastValidatedAt: row.last_validated_at
        ? row.last_validated_at.toISOString()
        : null,
      revision: row.revision,
    };
  }

  private mapWriteError(error: unknown): ApiException {
    if (error instanceof ApiException) {
      return error;
    }
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : undefined;
    if (code === PG_FOREIGN_KEY_VIOLATION) {
      return new ApiException(
        ErrorCodes.ValidationFailed,
        'Referenced version or sample file does not exist.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    throw error;
  }
}
