# admin-dashboard

Admin dashboard aggregate surface.

Implementation layout:

```text
admin-dashboard/
  dto/
  policies/
  mappers/
  admin-dashboard.controller.ts
  admin-dashboard.service.ts
  admin-dashboard.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
