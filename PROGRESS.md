# Database Schema v1 Progress

Branch: `feat/database-schema-v1`

## Goal

Implement, validate, and freeze the Boilab PostgreSQL database schema for API Specification v1.2 using Prisma 7.10.0 and PostgreSQL 17.

## Scope

- [x] Configure Prisma 7
- [x] Add PostgreSQL datasource configuration
- [x] Implement 83 Prisma models
- [x] Implement 4 native PostgreSQL enums
- [x] Add production baseline migration
- [x] Add 15 partial unique indexes
- [x] Add `UNIQUE NULLS NOT DISTINCT` constraints
- [x] Add `DEFERRABLE INITIALLY DEFERRED` ordering constraints
- [x] Add monthly partitioning for audit and analytics tables
- [x] Add `pg_trgm`
- [x] Add `pgcrypto`
- [x] Validate Prisma Client runtime with `@prisma/adapter-pg`
- [x] Validate fresh zero-to-production migration replay
- [x] Consolidate tested migration history into one production baseline
- [x] Realign local scratch database with the consolidated baseline

## Database Implementation

### Stack

- PostgreSQL 17
- Prisma 7.10.0
- `@prisma/client` 7.10.0
- `@prisma/adapter-pg` 7.10.0
- `pg` 8.23.0
- Node.js 24.19.0
- TypeScript 5.9.3

### Namespace

- Database: `boilab`
- PostgreSQL application schema: `app_database`
- Canonical Prisma schema: `prisma/schema.prisma`
- Prisma configuration: `prisma.config.ts`
- Generated client output: `generated/prisma`

### Production Baseline

Current production migration:

`20260905133000_initial_production_schema`

The production baseline is intentionally a single initial migration because the earlier S-01/S-02/S-03/S-05 migrations were scratch-only validation history and were never applied to a shared or production database.

## Schema Inventory

Verified physical/logical inventory:

- [x] 83 logical tables
- [x] 83 primary keys
- [x] 142 foreign keys
- [x] 4 native PostgreSQL enums
- [x] 15 partial unique indexes
- [x] 2 `UNIQUE NULLS NOT DISTINCT` constraints
- [x] 2 `DEFERRABLE INITIALLY DEFERRED` unique constraints
- [x] 2 partitioned parent tables
- [x] 6 initial monthly child partitions
- [x] 0 DEFAULT partitions
- [x] `pg_trgm` installed in `app_database`
- [x] `pgcrypto` installed in `app_database`

## Advanced Constraints

### NULLS NOT DISTINCT

Validated:

- `book_toc(book_version_id, href, fragment)`
- `feedback_metrics(metric_date, book_id)`

`feedback_metrics(metric_date, book_id)` uses PostgreSQL `UNIQUE NULLS NOT DISTINCT` so only one global `book_id = NULL` bucket can exist for a metric date.

Approved nullable service pattern:

- read with `findFirst({ metricDate, bookId: null })`
- do not rely on Prisma compound `findUnique()` with a nullable key
- do not rely on Prisma compound `upsert()` with a nullable key
- use reviewed raw SQL `ON CONFLICT ON CONSTRAINT` for atomic global-bucket upserts

### DEFERRABLE Ordering

Validated:

- `collection_books(collection_id, display_order)`
- `home_section_books(home_section_id, display_order)`

Both use `DEFERRABLE INITIALLY DEFERRED` uniqueness so transactional reordering can be completed safely.

## Partitioning

Partitioned tables:

- `audit_logs` by `created_at`
- `analytics_events` by `received_at`

Partition strategy:

- monthly RANGE partitions
- no DEFAULT partition
- fail closed when a required partition is missing
- maintain a 3-month forward partition horizon
- create future partitions through scheduled operational jobs
- alert before partition coverage expires

Validated initial child partitions:

- September 2026
- October 2026
- November 2026

for both partitioned parents.

## Prisma Runtime

Validated with Prisma 7.10.0 + `@prisma/adapter-pg`:

- [x] PostgreSQL connection
- [x] explicit `app_database` schema access
- [x] generated Prisma Client model query
- [x] normal CRUD
- [x] interactive transactions
- [x] transaction rollback
- [x] partitioned `AuditLog` create/read/delete
- [x] partitioned `AnalyticsEvent` create/read/delete
- [x] composite primary-key lookup
- [x] composite primary-key delete
- [x] physical partition routing
- [x] nullable NND service path
- [x] PostgreSQL `P2002` duplicate handling
- [x] raw NND `ON CONFLICT ON CONSTRAINT` upsert

## Validation Suite

### S-01 — Partial Unique Index Ownership

- [x] Prisma preview OFF validation
- [x] physical 15/15 partial unique indexes verified
- [x] no-change drift verified
- [x] real-change probe verified
- [x] partial index damage absent
- [x] Prisma partialIndexes preview introspection tested separately
- [x] canonical decision: preview OFF + raw SQL ownership

Status: **PASS**

### S-02 — NND + DEFERRABLE Constraints

- [x] `book_toc` NND behavior
- [x] `feedback_metrics` NND behavior
- [x] collection ordering deferred uniqueness
- [x] home-section ordering deferred uniqueness
- [x] no-change drift
- [x] real-change drift probe

Status: **PASS**

### S-03 — Partitioning

- [x] convert audit/analytics tables to partitioned parents
- [x] create six initial monthly partitions
- [x] verify physical partition metadata
- [x] verify boundary routing
- [x] verify transactional cleanup
- [x] no-change drift
- [x] real-change drift probe

Status: **PASS**

### S-04 — Book / BookVersion Circular FK

- [x] baseline migration ordering verified
- [x] fresh zero database replay
- [x] FK catalog verification
- [x] create Book with null current version
- [x] create BookVersion
- [x] update Book current version
- [x] invalid references rejected
- [x] delete restrictions verified

Status: **PASS**

### S-05 — PostgreSQL Extensions + Shadow Replay

- [x] `pg_trgm`
- [x] `pgcrypto`
- [x] extension schema = `app_database`
- [x] `similarity()` runtime
- [x] `digest()` runtime
- [x] fresh zero migration replay
- [x] actual Prisma shadow replay
- [x] empty shadow migration result

Status: **PASS**

### S-06 — Missing Partition Strategy

- [x] missing month insert rejected
- [x] fail-closed behavior verified
- [x] future partition pre-create verified
- [x] new month routing verified
- [x] transactional DDL rollback verified
- [x] no DEFAULT partition decision frozen

Status: **PASS**

### S-07 — Prisma Runtime Integration

- [x] package/runtime preflight
- [x] `PrismaPg` connection
- [x] normal CRUD
- [x] interactive transaction
- [x] partitioned model runtime
- [x] composite PK runtime
- [x] nullable NND runtime path
- [x] cleanup verification

Status: **PASS**

### S-08 — Zero-to-Production Reproducibility

- [x] fresh empty PostgreSQL database
- [x] full migration replay
- [x] complete catalog audit
- [x] 83 tables
- [x] 83 PKs
- [x] 142 FKs
- [x] 15 partial unique indexes
- [x] 2 NND constraints
- [x] 2 DEFERRABLE constraints
- [x] 2 partitioned parents
- [x] 6 child partitions
- [x] 0 DEFAULT partitions
- [x] 2 extensions
- [x] 4 enums
- [x] empty Prisma migration diff
- [x] Prisma runtime smoke
- [x] partition runtime smoke
- [x] nullable NND runtime smoke
- [x] disposable database cleanup

Status: **PASS**

## Production Baseline Consolidation

The four scratch validation migrations were consolidated into:

`20260905133000_initial_production_schema`

Validation performed after consolidation:

- [x] source/destination SHA256 matched
- [x] fresh `boilab_f02_zero` database created
- [x] one production migration detected
- [x] production baseline deployed from zero
- [x] 83 tables verified
- [x] 83 PK / 142 FK verified
- [x] 15 partial / 2 NND / 2 deferrable verified
- [x] 2 partition parents / 6 children verified
- [x] 4 enums verified
- [x] `pg_trgm` + `pgcrypto` verified
- [x] Prisma diff returned an empty migration
- [x] runtime CRUD verified
- [x] partitioned create verified
- [x] rollback verified
- [x] local `boilab_scratch` recreated and aligned to the single baseline
- [x] local migration history now contains exactly one finished migration

Status: **PASS**

## Safety Rules

- Never use `prisma db push` for this project.
- Never run scratch migration experiments against shared RDS or production.
- Always verify `DATABASE_URL` before migration commands.
- Do not edit an already-shared/applied migration.
- Future schema changes must use new migrations.
- Generated Prisma Client is not committed.
- Scratch backups and temporary probe files are not committed.

## Known Follow-up Items

These are documented follow-ups and are not blockers for this database freeze.

### D-01

Consider enforcing same-book ownership for `books.current_version_id` through a future Blueprint revision and composite FK design.

### D-02

Review additional foreign-key indexes as a dedicated performance migration based on production query plans.

### D-03

Revisit selected future design questions already documented in the schema contract, including selected key/provider/install-scope decisions.

## Files Added / Updated

Expected commit set for this branch:

- `.gitignore`
- `package.json`
- `package-lock.json`
- `prisma.config.ts`
- `prisma/schema.prisma`
- `prisma/migrations/migration_lock.toml`
- `prisma/migrations/20260905133000_initial_production_schema/migration.sql`
- `PROGRESS.md`

Generated/scratch files excluded from Git:

- `generated/prisma/`
- `prisma/scratch-backups/`
- `prisma/*.bak`
- temporary runtime probe files

## Final Branch Status

**Database schema implementation is complete and commit-ready.**

Freeze statement:

> Validated and frozen against Prisma 7.10.0 + PostgreSQL 17 under the documented migration, integrity, partitioning, advanced-constraint, shadow-replay and runtime test suite, with no known schema/migration blockers.

## Next Steps

- [x] Add `PROGRESS.md` to the branch
- [x] Review staged diff
- [x] Run final format / validate / generate / migration status
- [x] Commit branch
- [x] Push branch
- [ ] Open pull request
- [ ] Run CI
- [ ] Merge after CI/review passes

## Database hardening validation - 2026-09-05

- [x] PostgreSQL FTS + pg_trgm hardening added to production baseline migration
- [x] Bengali FTS runtime validated for authors and books
- [x] 7 GIN search indexes validated
- [x] 143 Blueprint-aligned CHECK constraints validated from fresh migration replay
- [x] Invalid range, workflow, cross-column and deletion-state values rejected at runtime
- [x] ACTIVE SUPER_ADMIN transactional invariant implemented
- [x] 8 SUPER_ADMIN guard triggers and 2 guard functions validated
- [x] Last ACTIVE SUPER_ADMIN revocation/disable/deletion prevented
- [x] Concurrent SUPER_ADMIN revocation race tested; one transaction rejected and one ACTIVE SUPER_ADMIN preserved
- [x] Fresh-zero production migration replay passed
- [x] Prisma validate/generate/status passed
- [x] Lint passed
- [x] Build passed
- [x] Jest: 2/2 suites, 12/12 tests passed
