# feedback

Reader translation/content feedback (API spec v1.2 "Feedback & Corrections").

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| `GET` | `/feedback/categories` | Public | Active controlled issue categories (cacheable). |
| `POST` | `/feedback` | User | Submit. Requires `Idempotency-Key`. Appends status history. |
| `GET` | `/me/feedback` | User | List own submissions; `status` filter + pagination. |
| `GET` | `/me/feedback/:feedbackId` | User | Own submission + status history. |

## Behavior

- Submit resolves `bookVersion` (label) → `book_versions` id and `issueType`
  (code) → an **active** `feedback_categories` row; unknown/inactive → `422`.
  Unpublished/missing book → `404`.
- Insert and the initial `feedback_status_history` row (`→ SUBMITTED`, actor
  `USER`) happen in one transaction.
- Admin moderation of the queue lives in the separate `admin-feedback` module.
