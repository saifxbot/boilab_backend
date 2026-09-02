# authors

Public author reads.

Implementation layout:

```text
authors/
  dto/
  policies/
  mappers/
  authors.controller.ts
  authors.service.ts
  authors.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
