# admin-analytics

Admin analytics/report/export surface.

Implementation layout:

```text
admin-analytics/
  dto/
  policies/
  mappers/
  admin-analytics.controller.ts
  admin-analytics.service.ts
  admin-analytics.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
