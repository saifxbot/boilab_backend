# operations

Health, metrics and internal service operations.

Implementation layout:

```text
operations/
  dto/
  policies/
  mappers/
  operations.controller.ts
  operations.service.ts
  operations.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
