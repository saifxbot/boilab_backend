# Ebook Platform Backend Bootstrap — v0.1.1 Revised

Production-oriented **modular monolith + isolated worker** bootstrap aligned with API Specification v1.2.

## What this revision fixes

- valid `package.json` and clean Nest monorepo build configuration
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

## Architecture

```text
Android / Admin PWA
        | HTTPS
CloudFront / WAF / Shield Standard
        |
      API app (NestJS)
     /    |     \
Postgres Redis   S3
        |
     Queue/EventBridge
        |
   isolated Worker
   | ClamAV | EPUBCheck | FCM
```

## Important database rule

The database module exists, but **no business schema is invented**. Prisma remains intentionally uninitialized until ERD/database design is approved.

## Local bootstrap

```bash
cp .env.example .env
docker compose up -d postgres redis
npm install
# commit the generated package-lock.json before team implementation branches diverge
npm run typecheck
npm run start:dev
```

## API contract

- REST + JSON
- base prefix `/api/v1`
- Swagger/OpenAPI from NestJS DTOs
- Cognito JWT verification
- RBAC
- private S3 / short-lived content access
- Redis is non-authoritative
- async long-running work belongs in worker
- stable request IDs/error contracts


## v0.1.1 security/access patch

- Guest preview branch added to centralized book access policy.
- Redis sliding-window rate limiting replaces fixed windows.
- PostgreSQL `SELECT 1` is part of readiness without introducing any schema.
- Granular permission guard scaffold added alongside minimum-role access classes.

See `PATCH_NOTES_v0.1.1.md`.
