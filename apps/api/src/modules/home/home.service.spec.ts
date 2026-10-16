import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import type { StorageService } from '@app/storage/storage.service';
import { HomeService } from './home.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };
type QueryFn = (text: string, values?: unknown[]) => Promise<QueryResultLike>;

const AUTH = { sub: 's', groups: [], tokenUse: 'access', claims: { iss: 'i' } } as AuthUser;

const SUMMARY = {
  id: 'b1',
  slug: 'the-book',
  title: 'The Book',
  subtitle: null,
  reading_language_id: 'l1',
  published_at: new Date('2026-01-01T00:00:00Z'),
  cover_s3_key: 'covers/b1.jpg',
  authors: [{ id: 'a1', name: 'A', slug: 'a' }],
};

function makeHarness(user: { userId: string } | null) {
  const query = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/home_sections s/.test(sql)) {
        return Promise.resolve({
          rows: [
            {
              ...SUMMARY,
              section_key: 'featured',
              section_title: 'Featured',
              section_type: 'FEATURED',
            },
          ],
          rowCount: 1,
        });
      }
      if (/reading_progress rp/.test(sql)) {
        return Promise.resolve({
          rows: [{ ...SUMMARY, percentage: '55.00', last_read_at: new Date() }],
          rowCount: 1,
        });
      }
      if (/FROM app_database\.genres/.test(sql)) {
        return Promise.resolve({
          rows: [{ id: 'g1', slug: 'horror', name: 'Horror' }],
          rowCount: 1,
        });
      }
      // newReleases + popular both over books
      return Promise.resolve({ rows: [SUMMARY], rowCount: 1 });
    },
  );
  const storage = {
    createProtectedContentUrl: jest
      .fn()
      .mockResolvedValue({ url: 'https://signed/x', expiresAt: 'z', delivery: 's3' }),
  } as unknown as StorageService;
  const userContext = {
    resolveOptional: jest.fn().mockResolvedValue(user),
  } as unknown as UserContextService;
  const database = { query } as unknown as DatabaseService;
  return { service: new HomeService(database, storage, userContext) };
}

describe('HomeService', () => {
  it('builds the guest home feed without continue-reading', async () => {
    const { service } = makeHarness(null);
    const home = await service.getHome(undefined, '*');
    expect(home.sections[0]).toMatchObject({ key: 'featured', type: 'FEATURED' });
    expect(home.sections[0].books[0].coverUrl).toBe('https://signed/x');
    expect(home.newReleases).toHaveLength(1);
    expect(home.popular).toHaveLength(1);
    expect(home.genres[0]).toEqual({ id: 'g1', slug: 'horror', name: 'Horror' });
    expect(home.continueReading).toBeNull();
  });

  it('adds continue-reading for an authenticated reader', async () => {
    const { service } = makeHarness({ userId: 'u1' });
    const home = await service.getHome(AUTH, '*');
    expect(home.continueReading).not.toBeNull();
    expect(home.continueReading?.[0]).toMatchObject({ progressPercentage: 55 });
    expect(home.continueReading?.[0].book.id).toBe('b1');
  });
});
