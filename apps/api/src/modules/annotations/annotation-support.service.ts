import { HttpStatus, Injectable } from '@nestjs/common';
import { ErrorCodes } from '@app/api-contract/error-codes';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';

/**
 * Shared helpers for annotation modules: binding a new annotation to the book's
 * active publication version, and translating an optional If-Match header into
 * an optimistic-concurrency check.
 */
@Injectable()
export class AnnotationSupportService {
  constructor(private readonly database: DatabaseService) {}

  /** Resolves the ACTIVE version id of a PUBLISHED book, or throws 404/409. */
  async resolveActiveVersionId(bookId: string): Promise<string> {
    const published = await this.database.query(
      `SELECT 1 FROM app_database.books WHERE id = $1 AND status = 'PUBLISHED'`,
      [bookId],
    );
    if (published.rowCount === 0) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Book not found.',
        HttpStatus.NOT_FOUND,
      );
    }
    const version = await this.database.query<{ id: string }>(
      `
        SELECT bv.id
        FROM app_database.books b
        JOIN app_database.book_versions bv ON bv.id = b.current_version_id
        WHERE b.id = $1 AND bv.status = 'ACTIVE'
      `,
      [bookId],
    );
    const id = version.rows[0]?.id;
    if (!id) {
      throw new ApiException(
        ErrorCodes.Conflict,
        'No active publication version is available for this book.',
        HttpStatus.CONFLICT,
      );
    }
    return id;
  }

  /** Throws 412 when an If-Match header is present and does not match. */
  assertRevision(ifMatch: string | undefined, currentRevision: number): void {
    if (ifMatch === undefined) {
      return;
    }
    const expected = ifMatch.replace(/^(W\/)?"(.*)"$/, '$2').trim();
    if (expected !== String(currentRevision)) {
      throw new ApiException(
        ErrorCodes.StaleResourceVersion,
        'The annotation has changed since the last read.',
        HttpStatus.PRECONDITION_FAILED,
      );
    }
  }

  notFound(): ApiException {
    return new ApiException(
      ErrorCodes.NotFound,
      'Annotation not found.',
      HttpStatus.NOT_FOUND,
    );
  }
}
