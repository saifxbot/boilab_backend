# reader-access

Authenticated reader access to protected EPUB content.

| Method | Path | Phase | Notes |
|--------|------|-------|-------|
| `POST` | `/books/:bookId/access` | MVP | Short-lived signed EPUB URL for the book's **ACTIVE** version. Returns `{bookId, bookVersion, format, url, expiresAt, resumeLocator}`. |
| `GET` | `/books/:bookId/access-status` | P1 | Cheap preflight: `{canRead, reason, currentVersion}`. |

## Behavior

- Requires an authenticated **ACTIVE** user (resolved from the Cognito identity).
- Access is decided by the central `canReadBook` policy (publication state today;
  entitlements later) — never trusts client-supplied owner ids.
- EPUB comes from `book_files` where `role='EPUB'`, `status='ACTIVE'` for the
  active `book_versions` row, preferring `is_primary`. Signed via CloudFront
  (S3 presigned-GET fallback); a permanent S3 URL is never issued.
- `resumeLocator` is the last **non-stale** `reading_progress` locator for the user.
- Unpublished/missing books return `404` (no draft leakage); `access-status`
  returns a uniform `canRead:false` instead of confirming existence.
- `409` when the book has no active version or no deliverable EPUB asset.
