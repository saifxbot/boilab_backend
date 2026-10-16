# annotations

Reader annotations (API spec v1.2 "Annotations"). **Bookmarks** and
**highlights** are MVP; **notes** are P1 (not yet wired).

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/me/books/:bookId/bookmarks` | Paginated, owner-scoped, non-deleted. |
| `POST` | `/me/books/:bookId/bookmarks` | `{locator, label?}`. Duplicate locator returns the existing bookmark. |
| `PATCH` | `/me/bookmarks/:bookmarkId` | `{label?}`; `If-Match` → `412` on stale revision. |
| `DELETE` | `/me/bookmarks/:bookmarkId` | Idempotent `204` (soft tombstone). |
| `GET` | `/me/books/:bookId/highlights` | Paginated, owner-scoped, non-deleted. |
| `POST` | `/me/books/:bookId/highlights` | `{locator, selectedText, style?}`. |
| `PATCH` | `/me/highlights/:highlightId` | `{style?, selectedText?}`; `If-Match` → `412`. |
| `DELETE` | `/me/highlights/:highlightId` | Idempotent `204` (soft tombstone). |

## Behavior

- Each annotation is bound to the book's **ACTIVE** publication version
  (unpublished → `404`, no active version → `409`).
- A SHA-256 hash of the **canonical** locator powers the partial-unique
  duplicate-prevention index `(user_id, book_version_id, locator_hash)
  WHERE deleted_at IS NULL`.
- Deletes are **soft tombstones** (`deleted_at`) so offline multi-device
  clients can observe deletions; `revision` drives optimistic concurrency.
- Selected text is sensitive reader data — never logged or sent in analytics/push.
