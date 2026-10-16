# Ebook Platform Backend Bootstrap — v0.1.1 Revised

Production-oriented **modular monolith + isolated worker** bootstrap aligned with **API Specification v1.2**.

## Implementation status (updated 2026-10-16)

API-first build against spec v1.2 (269 operations; MVP scope first). **The admin MVP backend is complete** (PRs #1–#21), and the **reader-side MVP is in progress** (PRs #23+). Every endpoint ships with unit + e2e tests.

**Test coverage:** 273 unit tests, 113 e2e tests (including a cross-module golden-path integration), lint + build green in CI. e2e runs against a real local PostgreSQL.

### ✅ Done — foundation

- **Database**: 83-table production schema, raw-SQL migrations, partitioning, partial-unique / NULLS-NOT-DISTINCT indexes, FTS + pg_trgm, 143 CHECK constraints, and the transactional "≥1 ACTIVE SUPER_ADMIN" invariant.
- **Storage**: S3 presigned uploads (quarantine prefix) + protected delivery via CloudFront signed URLs (S3 presigned-GET fallback).
- **Governance**: append-only audit log + transactional outbox for domain events.
- **Worker**: ClamAV + EPUBCheck asset-validation pipeline (fail-closed); idempotent first-super-admin bootstrap command.
- **Cross-cutting**: global guard chain (JWT → Roles → Permissions → RateLimit → Idempotency → IfMatch), `{data, meta}` response envelope, stable error codes, Idempotency-Key + ETag/If-Match, cache-policy interceptor, and auto-generated **OpenAPI/Swagger at `/docs`**.

### ✅ Done — endpoints

| Area | Endpoints |
|------|-----------|
| Public / bootstrap | `GET /app-config`, `GET /me`, `GET /languages` |
| Reader · catalog | `GET /books` (filters + signed covers), `GET /books/:id` (guest/auth), `GET /books/:id/preview`, `POST /books/:id/preview-access` |
| Reader · discovery | `GET /home` (sections + new/popular/genres + continue-reading), `GET /genres`, `GET /authors`, `GET /authors/:id`, `GET /translators`, `GET /translators/:id` |
| Admin · books pipeline | uploads (create/get/complete/abort), books CRUD, versions, validation-runs, assets, preview, publish/unpublish/archive, **preview-settings** |
| Admin · taxonomy | genres / themes / moods — CRUD + archive/restore |
| Admin · people | authors / translators — CRUD + archive/restore |
| Admin · merchandising | home-sections CRUD + ordered book list |
| Admin · languages | admin CRUD (case-insensitive code) |
| Admin · feedback | queue list/detail + accept/reject/resolve, categories |
| Admin · users | list/detail/suspend/unsuspend |
| Admin · audit | audit-logs list/detail |
| Admin · dashboard | overview aggregates (books/feedback/users/jobs) |

### 🔜 Not yet built (next phases)

- **Reader-side MVP — remaining** (~30 endpoints): search, `books/:id/access` (signed EPUB), `/me/preferences`, library, reading-progress, bookmarks, highlights, feedback submit + `/me/feedback`, `auth/logout`, account-deletion, `PATCH /me`. (Catalog, home and public taxonomy/people are done above.)
- **Admin P1 / Later** (modules stubbed, deferred): staff, collections, series, publishers, jobs, config, legal, notifications, analytics.
- **Frontends**: admin PWA (installable Next.js, cross-platform) and the Android reader — both build against this platform-independent API.

## What this revision fixes

- valid `package.json` and clean NestJS monorepo build configuration
- API/infrastructure notification module naming collision removed
- explicit Public / Optional Auth / Required Auth boundary
- Cognito access-token verifier scaffold using cached JWKS library behavior
- role hierarchy boundary and future MFA/step-up service
- 422 DTO validation, 409 vs 412/428 foundations, request IDs and stable error envelope
- Redis rate-limit guard boundary
- Idempotency-Key and If-Match enforcement decorators/guards
- audit service boundary
- centralized `canReadBook` access-policy boundary for future entitlements
- cache-control metadata/interceptor
- explicit modules for v1.1/v1.2 reserved languages, publishers, legal, Home curation, feedback categories and jobs
- isolated worker job layout for upload validation, notification dispatch and scheduled publishing
- worker runtime includes Java + ClamAV prerequisites; EPUBCheck binary remains pinned externally
- Docker healthchecks, `.dockerignore`, lint/format/typecheck/test configuration
- Terraform environment/module folder blueprint
- package-lock bootstrap policy so first install can generate the lock without breaking the template
- Prisma 7.10 PostgreSQL integration
- production database schema for API v1.2
- consolidated production baseline migration
- PostgreSQL partitioning, advanced uniqueness constraints and search extensions
- Prisma PostgreSQL driver adapter runtime integration

## Architecture

```text
Android / Admin PWA
        |
      HTTPS
        |
   API / Edge Layer
        |
   API app (NestJS)
    /      |       \
Postgres  Redis     S3
   |                 |
   |              CloudFront
   |
Queue / EventBridge
        |
  isolated Worker
   |      |       |
ClamAV EPUBCheck  FCM