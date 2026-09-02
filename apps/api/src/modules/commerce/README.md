# commerce

Future-reserved plans/subscriptions/entitlements/payment webhooks.

Implementation layout:

```text
commerce/
  dto/
  policies/
  mappers/
  commerce.controller.ts
  commerce.service.ts
  commerce.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
