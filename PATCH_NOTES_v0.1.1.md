# v0.1.1 patch notes

## Blocking fix

### Guest preview access

Fixed `BookAccessPolicyService.canReadBook()` so it no longer rejects every unauthenticated request.
Access now has explicit `FULL` and `PREVIEW` modes:

- guest + published + previewAllowed => allowed preview
- guest + FULL => LOGIN_REQUIRED
- unpublished book => blocked for both
- full access still requires ACTIVE authenticated user

Unit tests cover the policy matrix.

## Security hardening

### Sliding-window rate limiting

Replaced fixed-window Redis counters with an atomic sorted-set/Lua sliding window. This prevents boundary bursts and is suitable for feedback and future event-ingestion protection.

### RBAC evolution scaffold

Kept minimum-role hierarchy for v1.2 access classes, but added `@Permissions(...)` and `PermissionsGuard` so granular RBAC can be introduced without redesigning the auth layer.

### Production readiness

Readiness now checks both Redis and PostgreSQL. PostgreSQL uses a schema-independent `SELECT 1`, so no ERD/business-table decision is required. A production process will not report ready when the database is unreachable.

## Still intentionally deferred

- Prisma schema and migrations
- business repositories/tables
- durable idempotency records
- transactional outbox persistence
- final staff permission model and permission resolution
