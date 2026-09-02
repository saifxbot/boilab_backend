# admin-series

Series administration.

Implementation layout:

```text
admin-series/
  dto/
  policies/
  mappers/
  admin-series.controller.ts
  admin-series.service.ts
  admin-series.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
