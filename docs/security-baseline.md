# Security Baseline

- CloudFront/WAF/Shield Standard at the public edge.
- Cognito access-token signature, issuer, client ID, token use and expiry verification.
- Public, optional-auth and required-auth route modes.
- Reviewer -> Editor -> Admin -> Super Admin minimum-role enforcement.
- High-impact Super Admin actions require a server-verified step-up/MFA policy.
- Always retain at least one ACTIVE SUPER_ADMIN; enforce transactionally after DB design.
- DTO whitelist and unknown-field rejection.
- 422 request validation.
- body-size limits; binary uploads use presigned S3 URLs instead of API proxying.
- WAF limits plus Redis-backed app-level route/user/IP counters.
- private S3 and short-lived protected EPUB delivery.
- quarantine -> ClamAV -> EPUBCheck before publishable state.
- Idempotency-Key on critical writes; durable records later persist in PostgreSQL.
- If-Match/ETag for protected admin edits: stale representation = 412; business conflict = 409.
- append-only audit trail for privileged actions.
- no bearer token, signed URL, secrets or full selected book text in logs.
- push payloads contain identifiers/deep links, never protected EPUB URLs.
