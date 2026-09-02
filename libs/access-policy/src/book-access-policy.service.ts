import { Injectable } from '@nestjs/common';

export type BookAccessKind = 'FULL' | 'PREVIEW';

export interface BookAccessInput {
  accessKind: BookAccessKind;
  authenticated: boolean;
  userStatus?: 'ACTIVE' | 'SUSPENDED' | 'DISABLED' | 'DELETED';
  bookStatus: 'PUBLISHED' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'UNPUBLISHED' | 'ARCHIVED';
  previewAllowed?: boolean;
}

export type BookAccessReason =
  | 'LOGIN_REQUIRED'
  | 'ACCOUNT_DISABLED'
  | 'BOOK_NOT_AVAILABLE'
  | 'PREVIEW_NOT_AVAILABLE';

export interface BookAccessDecision {
  allowed: boolean;
  reason?: BookAccessReason;
}

@Injectable()
export class BookAccessPolicyService {
  /**
   * Central content-access policy.
   *
   * FULL:
   *   - published book
   *   - authenticated user
   *   - ACTIVE internal account
   *
   * PREVIEW:
   *   - published book
   *   - preview explicitly enabled for that book/version
   *   - authentication is NOT required
   *
   * This keeps guest preview separate from authenticated full-book access.
   */
  canReadBook(input: BookAccessInput): BookAccessDecision {
    if (input.bookStatus !== 'PUBLISHED') {
      return { allowed: false, reason: 'BOOK_NOT_AVAILABLE' };
    }

    if (input.accessKind === 'PREVIEW') {
      if (!input.previewAllowed) {
        return { allowed: false, reason: 'PREVIEW_NOT_AVAILABLE' };
      }
      return { allowed: true };
    }

    if (!input.authenticated) {
      return { allowed: false, reason: 'LOGIN_REQUIRED' };
    }

    if (input.userStatus !== 'ACTIVE') {
      return { allowed: false, reason: 'ACCOUNT_DISABLED' };
    }

    return { allowed: true };
  }
}
