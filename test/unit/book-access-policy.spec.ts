import { BookAccessPolicyService } from '@app/access-policy/book-access-policy.service';

describe('BookAccessPolicyService', () => {
  const service = new BookAccessPolicyService();

  it('allows full access for an active authenticated user to a published book', () => {
    expect(
      service.canReadBook({
        accessKind: 'FULL',
        authenticated: true,
        userStatus: 'ACTIVE',
        bookStatus: 'PUBLISHED',
      }),
    ).toEqual({ allowed: true });
  });

  it('requires login for full access when user is unauthenticated', () => {
    expect(
      service.canReadBook({
        accessKind: 'FULL',
        authenticated: false,
        bookStatus: 'PUBLISHED',
      }),
    ).toEqual({
      allowed: false,
      reason: 'LOGIN_REQUIRED',
    });
  });

  it('rejects full access for a non-active user', () => {
    expect(
      service.canReadBook({
        accessKind: 'FULL',
        authenticated: true,
        userStatus: 'SUSPENDED',
        bookStatus: 'PUBLISHED',
      }),
    ).toEqual({
      allowed: false,
      reason: 'ACCOUNT_DISABLED',
    });
  });

  it('rejects access when the book is not published', () => {
    expect(
      service.canReadBook({
        accessKind: 'FULL',
        authenticated: true,
        userStatus: 'ACTIVE',
        bookStatus: 'DRAFT',
      }),
    ).toEqual({
      allowed: false,
      reason: 'BOOK_NOT_AVAILABLE',
    });
  });

  it('allows guest preview when preview is enabled', () => {
    expect(
      service.canReadBook({
        accessKind: 'PREVIEW',
        authenticated: false,
        bookStatus: 'PUBLISHED',
        previewAllowed: true,
      }),
    ).toEqual({ allowed: true });
  });

  it('rejects preview when preview is not enabled', () => {
    expect(
      service.canReadBook({
        accessKind: 'PREVIEW',
        authenticated: false,
        bookStatus: 'PUBLISHED',
        previewAllowed: false,
      }),
    ).toEqual({
      allowed: false,
      reason: 'PREVIEW_NOT_AVAILABLE',
    });
  });
});