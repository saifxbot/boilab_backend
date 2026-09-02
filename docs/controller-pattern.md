# Controller pattern example

Feature controllers should declare cross-cutting requirements instead of reimplementing them.

```ts
@MinimumRole('EDITOR')
@Idempotent()
@RequireIfMatch()
@RateLimit({ limit: 20, windowSeconds: 60, scope: 'user' })
@Patch(':bookId')
updateBook(...) { ... }
```

The intended execution chain is:

1. Cognito authentication / optional-auth mode
2. minimum staff role
3. route-specific rate limit
4. required Idempotency-Key / If-Match headers
5. DTO validation
6. application service / domain policy
7. transaction + audit/outbox
8. response envelope / cache policy / request logging

Do not trust `userId`, `role`, ownership or workflow state supplied by the client.
