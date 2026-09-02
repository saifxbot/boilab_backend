import { BookAccessPolicyService } from '@app/access-policy/book-access-policy.service';

describe('BookAccessPolicyService', () => {
  const service = new BookAccessPolicyService();
  it('allows an active authenticated user to read a published book', () => {
    expect(service.canReadBook({ authenticated: true, userStatus: 'ACTIVE', bookStatus: 'PUBLISHED' })).toEqual({ allowed: true });
  });
  it('requires login for guests', () => {
    expect(service.canReadBook({ authenticated: false, bookStatus: 'PUBLISHED' }).allowed).toBe(false);
  });
});
