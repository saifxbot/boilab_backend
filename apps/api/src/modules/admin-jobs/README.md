# admin-jobs

Admin background-job status/retry surface.

Implementation layout:

```text
admin-jobs/
  dto/
  policies/
  mappers/
  admin-jobs.controller.ts
  admin-jobs.service.ts
  admin-jobs.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
