# API v1.2 module map

| NestJS module | Responsibility |
|---|---|
| `bootstrap` | Application configuration and startup bootstrap contract. |
| `legal` | Public Terms/Privacy read surface. |
| `identity` | GET/PATCH /me, logout, account deletion/export/session surface. |
| `preferences` | Genre/theme/mood, reader and notification preferences. |
| `home` | Aggregated reader-facing Home endpoint. |
| `collections` | Reader-facing curated collections. |
| `catalog` | Books/catalog/detail/related/TOC/preview metadata. |
| `taxonomy` | Genres, themes and moods. |
| `authors` | Public author reads. |
| `translators` | Public translator reads. |
| `series` | Public series reads. |
| `languages` | Reserved explicit language taxonomy surface. |
| `publishers` | Reserved publisher/imprint public surface. |
| `search` | PostgreSQL FTS + pg_trgm search contract. |
| `reader-access` | Authenticated signed EPUB access and access status. |
| `library` | Library, progress and reading history. |
| `annotations` | Bookmarks, highlights and notes. |
| `feedback` | Reader translation/typo feedback surface. |
| `devices` | Device registration and push-token lifecycle. |
| `notifications` | Reader notification inbox/read-state surface. |
| `analytics-events` | Reserved P1 privacy-limited analytics ingestion. |
| `admin-dashboard` | Admin dashboard aggregate surface. |
| `admin-jobs` | Admin background-job status/retry surface. |
| `admin-books` | Books, versions, validation, publishing workflow. |
| `admin-uploads` | Presigned uploads/quarantine/asset attachment. |
| `admin-home` | Reserved Home curation management. |
| `admin-collections` | Collection administration. |
| `admin-taxonomy` | Genre/theme/mood administration. |
| `admin-authors` | Author administration. |
| `admin-translators` | Translator administration. |
| `admin-series` | Series administration. |
| `admin-languages` | Reserved language taxonomy administration. |
| `admin-publishers` | Reserved publisher/imprint administration. |
| `admin-feedback` | Editorial feedback workflow. |
| `admin-feedback-categories` | Reserved feedback-category administration. |
| `admin-users` | User administration. |
| `admin-staff` | Staff/RBAC/invitations and Super Admin safety rules. |
| `admin-audit` | Audit-log read surface. |
| `admin-analytics` | Admin analytics/report/export surface. |
| `admin-config` | App config and feature-flag administration. |
| `admin-legal` | Reserved legal document/consent administration. |
| `admin-notifications` | Campaign/test-send/delivery statistics surface. |
| `publishing-schedule` | Durable scheduled publish/unpublish control plane. |
| `operations` | Health, metrics and internal service operations. |
| `commerce` | Future-reserved plans/subscriptions/entitlements/payment webhooks. |
