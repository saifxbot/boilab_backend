# Rate-limit policy

Application-level rate limiting now uses an atomic Redis **sliding-window log** rather than a fixed window.

Why:

- removes the ~2x burst opportunity at fixed-window boundaries
- better fit for security-sensitive `/feedback` and future `/events` ingestion
- returns `Retry-After` and rate-limit headers when blocked

WAF remains the coarse IP/network abuse layer. NestJS/Redis provides route/user/IP-aware application limits.

The implementation fails closed with `503` on routes that explicitly declare a rate-limit policy if Redis is unavailable; readiness also treats Redis as critical.
