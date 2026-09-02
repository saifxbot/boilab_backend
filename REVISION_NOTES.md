# v0.1 Revised — Review Findings

The original v0.1 was structurally useful but not implementation-safe as-is. This revision corrects the main bootstrap problems without starting database design.

## Fixed defects

1. `package.json` contained malformed script quoting.
2. `NotificationsModule` name collided between infrastructure and feature modules in `AppModule`.
3. Nest monorepo project-specific `tsconfig.app.json` files were missing.
4. Docker/CI assumed `package-lock.json` existed although the archive did not contain one.
5. `PreconditionRequiredException` was used even though a portable Nest built-in should not be assumed; 428 now uses `HttpException` explicitly.
6. Validation defaulted to 400 although the API contract defines 422 validation behavior.
7. Optional-auth endpoints had no proper guard mode.
8. Swagger was always enabled; it is now configuration-controlled.
9. Worker runtime did not contain ClamAV/Java prerequisites for the defined EPUB pipeline.
10. Health readiness did not inspect any dependency.

## Added missing architectural boundaries

- audit writes
- centralized reader access policy
- cache policy
- Redis-backed rate-limit policy
- idempotency header enforcement
- If-Match header enforcement
- step-up/MFA policy boundary
- worker job taxonomy
- reserved modules for addendum surfaces
- package/tooling quality files
- infrastructure layout placeholders

## Still intentionally NOT implemented

- PostgreSQL tables / ERD
- Prisma schema and migrations
- concrete repository implementations
- final S3/IAM/CloudFront signing implementation
- final queue consumers
- final FCM credential wiring
- final EPUBCheck binary pin
- Terraform resources
- business endpoint controllers/services

Those are later implementation tasks, not bootstrap assumptions.

## Final review additions

- Added explicit transactional outbox boundary.
- Added Super Admin last-active-account safety policy placeholder.
- Readiness now fails when Redis is unavailable.
- Removed obsolete grouped `admin-people` module after splitting authors/translators/series/languages/publishers.
- CI no longer assumes an npm lock file exists during the bootstrap handoff.
