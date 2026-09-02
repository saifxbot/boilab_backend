# series

Public series reads.

Implementation layout:

```text
series/
  dto/
  policies/
  mappers/
  series.controller.ts
  series.service.ts
  series.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
