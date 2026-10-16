# library

Reader library and cross-device reading progress (API spec v1.2 "Library & Progress").

| Method | Path | Phase | Notes |
|--------|------|-------|-------|
| `GET` | `/me/library` | MVP | Paginated library; `status`, `sort` (recent/opened/title). Items carry a book card + progress. |
| `GET` | `/me/library/summary` | MVP | Counts by status + recent items (preload). |
| `PUT` | `/me/library/:bookId` | MVP | Upsert status `SAVED\|READING\|FINISHED`. Stamps started/finished. Unpublished → `404`. |
| `DELETE` | `/me/library/:bookId` | MVP | Idempotent `204`; does not cascade into progress/annotations. |
| `GET` | `/me/reading-progress` | MVP | Continue-reading list; `status` = `in_progress\|completed`. |
| `GET` | `/me/reading-progress/:bookId` | MVP | Progress for one book (`404` when none). |
| `PUT` | `/me/reading-progress/:bookId` | MVP | Save `{locator, percentage, bookVersion, clientUpdatedAt}`. |

## Behavior

- `bookVersion` (version label) is resolved to a `book_versions` id; unknown → `422`.
- **Conflict policy:** an incoming `clientUpdatedAt` older than the stored one is
  ignored (stale update never regresses the position). `percentage` clamped 0–100;
  reaching 100 stamps `completed_at`.
- Saving progress also tracks library activity: it starts `READING` (never
  downgrades `FINISHED`) and stamps `last_opened_at`.
- Compact book cards (summary + signed cover + authors) are projected by the
  shared `BookCardService`.
