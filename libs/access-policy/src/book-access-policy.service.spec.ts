import { BookAccessPolicyService } from './book-access-policy.service';

describe('BookAccessPolicyService', () => {
  const policy = new BookAccessPolicyService();

  it('allows guest preview when a published book explicitly permits preview', () => {
    expect(policy.canReadBook({
      accessKind: 'PREVIEW',
      authenticated: false,
      bookStatus: 'PUBLISHED',
      previewAllowed: true,
    })).toEqual({ allowed: true });
  });

  it('rejects guest full-book access', () => {
    expect(policy.canReadBook({
      accessKind: 'FULL',
      authenticated: false,
      bookStatus: 'PUBLISHED',
    })).toEqual({ allowed: false, reason: 'LOGIN_REQUIRED' });
  });

  it('rejects preview when preview is disabled', () => {
    expect(policy.canReadBook({
      accessKind: 'PREVIEW',
      authenticated: false,
      bookStatus: 'PUBLISHED',
      previewAllowed: false,
    })).toEqual({ allowed: false, reason: 'PREVIEW_NOT_AVAILABLE' });
  });

  it('never exposes preview for an unpublished book', () => {
    expect(policy.canReadBook({
      accessKind: 'PREVIEW',
      authenticated: false,
      bookStatus: 'DRAFT',
      previewAllowed: true,
    })).toEqual({ allowed: false, reason: 'BOOK_NOT_AVAILABLE' });
  });

  it('allows full access for an active authenticated user to a published book', () => {
    expect(policy.canReadBook({
      accessKind: 'FULL',
      authenticated: true,
      userStatus: 'ACTIVE',
      bookStatus: 'PUBLISHED',
    })).toEqual({ allowed: true });
  });

  it('rejects full access for a disabled account', () => {
    expect(policy.canReadBook({
      accessKind: 'FULL',
      authenticated: true,
      userStatus: 'DISABLED',
      bookStatus: 'PUBLISHED',
    })).toEqual({ allowed: false, reason: 'ACCOUNT_DISABLED' });
  });
});
