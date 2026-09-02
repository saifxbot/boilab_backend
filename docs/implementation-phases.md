# Backend implementation order

## Phase 0 — Foundation
Current bootstrap: modules, config, auth/RBAC, validation, error envelope, request IDs, Swagger, security boundaries, Docker, worker boundary.

## Phase 0.5 — Database design
ERD -> PostgreSQL design -> indexes/constraints -> Prisma schema -> baseline migration. This is intentionally next, not part of this archive.

## Phase 1 — Pre-Home
app-config, `/me`, preferences, logout/account deletion skeleton.

## Phase 2 — Discovery
home, books, genres/authors/translators, preview and PostgreSQL FTS/pg_trgm search.

## Phase 3 — Reader
signed EPUB access, library/progress, bookmarks/highlights, feedback.

## Phase 4 — Admin core
books, uploads, asset validation, versions, publish/unpublish/archive, core taxonomy/people, audit.

## Phase 5 — Editorial/P1
feedback review, RBAC/staff workflows, collections, selected addendum modules, optional push.

## Phase 6 — Hardening
WAF tuning, alarms, load tests, concurrency tests, backup/restore drills, privacy and operational exercises.
