# Ebook Platform Backend Bootstrap — v0.1.1 Revised

Production-oriented **modular monolith + isolated worker** bootstrap aligned with **API Specification v1.2**.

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