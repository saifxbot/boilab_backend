import type { DatabaseService } from '@app/database/database.service';
import { AdminFeedbackCategoriesService } from './admin-feedback-categories.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const ROW = {
  id: 'c1',
  code: 'TYPO',
  label: 'Typo',
  description: null,
  display_order: 0,
  is_active: true,
};

function makeHarness() {
  const captured: string[] = [];
  const query = jest.fn(
    (sql: string): Promise<QueryResultLike> => {
      captured.push(sql);
      return Promise.resolve({ rows: [ROW], rowCount: 1 });
    },
  );
  const database = { query } as unknown as DatabaseService;
  return {
    service: new AdminFeedbackCategoriesService(database),
    captured,
  };
}

describe('AdminFeedbackCategoriesService', () => {
  it('lists only active categories by default', async () => {
    const { service, captured } = makeHarness();
    const result = await service.list(false);
    expect(result.data[0]).toMatchObject({ code: 'TYPO', isActive: true });
    expect(captured[0]).toContain('is_active = true');
  });

  it('includes archived when requested', async () => {
    const { service, captured } = makeHarness();
    await service.list(true);
    expect(captured[0]).not.toContain('is_active = true');
  });
});
