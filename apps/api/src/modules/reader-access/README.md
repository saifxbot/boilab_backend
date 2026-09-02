# reader-access

Authenticated signed EPUB access and access status.

Implementation layout:

```text
reader-access/
  dto/
  policies/
  mappers/
  reader-access.controller.ts
  reader-access.service.ts
  reader-access.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
