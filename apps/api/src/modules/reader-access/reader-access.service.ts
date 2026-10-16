import { HttpStatus, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import { UserContextService } from '@app/auth/user-context.service';
import {
  BookAccessPolicyService,
  type BookAccessReason,
} from '@app/access-policy/book-access-policy.service';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import { StorageService } from '@app/storage/storage.service';
import type {
  AccessGrantDto,
  AccessStatusDto,
  RequestAccessDto,
} from './dto/reader-access.dto';

interface BookRow extends QueryResultRow {
  id: string;
  status: string;
  current_version_id: string | null;
}

interface VersionRow extends QueryResultRow {
  id: string;
  version_label: string;
  format: string;
  status: string;
}

@Injectable()
export class ReaderAccessService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
    private readonly userContext: UserContextService,
    private readonly policy: BookAccessPolicyService,
  ) {}

  async grantAccess(
    auth: AuthUser,
    bookId: string,
    _dto: RequestAccessDto,
  ): Promise<AccessGrantDto> {
    const { userId } = await this.userContext.resolve(auth);
    const book = await this.loadBook(bookId);

    // Authenticated + ACTIVE account is guaranteed by resolve(); the policy
    // still owns the book-level decision (publication state, future entitlements).
    const decision = this.policy.canReadBook({
      accessKind: 'FULL',
      authenticated: true,
      userStatus: 'ACTIVE',
      bookStatus: book?.status as never,
    });
    if (!book || !decision.allowed) {
      throw this.reasonToException(book ? decision.reason : 'BOOK_NOT_AVAILABLE');
    }

    const version = await this.loadActiveVersion(book);
    const epub = await this.loadPrimaryEpubKey(version.id);
    const signed = await this.storage.createProtectedContentUrl(epub);
    const resumeLocator = await this.loadResumeLocator(userId, bookId);

    return {
      bookId,
      bookVersion: version.version_label,
      format: version.format,
      url: signed.url,
      expiresAt: signed.expiresAt,
      resumeLocator,
    };
  }

  async getAccessStatus(
    auth: AuthUser,
    bookId: string,
  ): Promise<AccessStatusDto> {
    await this.userContext.resolve(auth);
    const book = await this.loadBook(bookId);

    const decision = this.policy.canReadBook({
      accessKind: 'FULL',
      authenticated: true,
      userStatus: 'ACTIVE',
      bookStatus: (book?.status ?? 'ARCHIVED') as never,
    });

    if (!book || !decision.allowed) {
      // Uniform response for missing/unpublished books: do not confirm drafts.
      return {
        canRead: false,
        reason: book ? (decision.reason ?? null) : 'BOOK_NOT_AVAILABLE',
        currentVersion: null,
      };
    }

    const version = await this.findActiveVersion(book);
    if (!version) {
      return {
        canRead: false,
        reason: 'BOOK_NOT_AVAILABLE',
        currentVersion: null,
      };
    }
    return { canRead: true, reason: null, currentVersion: version.version_label };
  }

  private async loadBook(bookId: string): Promise<BookRow | null> {
    const result = await this.database.query<BookRow>(
      `SELECT id, status, current_version_id FROM app_database.books WHERE id = $1`,
      [bookId],
    );
    return result.rows[0] ?? null;
  }

  private async loadActiveVersion(book: BookRow): Promise<VersionRow> {
    const version = await this.findActiveVersion(book);
    if (!version) {
      throw new ApiException(
        ErrorCodes.Conflict,
        'No active publication version is available for this book.',
        HttpStatus.CONFLICT,
      );
    }
    return version;
  }

  private async findActiveVersion(book: BookRow): Promise<VersionRow | null> {
    if (!book.current_version_id) {
      return null;
    }
    const result = await this.database.query<VersionRow>(
      `
        SELECT id, version_label, format, status
        FROM app_database.book_versions
        WHERE id = $1 AND book_id = $2 AND status = 'ACTIVE'
      `,
      [book.current_version_id, book.id],
    );
    return result.rows[0] ?? null;
  }

  private async loadPrimaryEpubKey(versionId: string): Promise<string> {
    const result = await this.database.query<{ s3_key: string }>(
      `
        SELECT s3_key
        FROM app_database.book_files
        WHERE book_version_id = $1 AND role = 'EPUB' AND status = 'ACTIVE'
        ORDER BY is_primary DESC, created_at DESC
        LIMIT 1
      `,
      [versionId],
    );
    const key = result.rows[0]?.s3_key;
    if (!key) {
      throw new ApiException(
        ErrorCodes.Conflict,
        'The active version has no deliverable EPUB asset.',
        HttpStatus.CONFLICT,
      );
    }
    return key;
  }

  private async loadResumeLocator(
    userId: string,
    bookId: string,
  ): Promise<Record<string, unknown> | null> {
    const result = await this.database.query<{
      locator: Record<string, unknown>;
    }>(
      `
        SELECT locator
        FROM app_database.reading_progress
        WHERE user_id = $1 AND book_id = $2 AND locator_stale = false
      `,
      [userId, bookId],
    );
    return result.rows[0]?.locator ?? null;
  }

  private reasonToException(reason: BookAccessReason | undefined): ApiException {
    switch (reason) {
      case 'ACCOUNT_DISABLED':
        return new ApiException(
          ErrorCodes.AccountDisabled,
          'Account is not active.',
          HttpStatus.FORBIDDEN,
        );
      case 'LOGIN_REQUIRED':
        return new ApiException(
          ErrorCodes.LoginRequired,
          'Authentication is required to read this book.',
          HttpStatus.FORBIDDEN,
        );
      default:
        // BOOK_NOT_AVAILABLE / unknown: 404 to avoid leaking draft existence.
        return new ApiException(
          ErrorCodes.NotFound,
          'Book not found.',
          HttpStatus.NOT_FOUND,
        );
    }
  }
}
