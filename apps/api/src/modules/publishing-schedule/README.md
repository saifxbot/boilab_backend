# publishing-schedule

Durable scheduled publish/unpublish control plane.

Implementation layout:

```text
publishing-schedule/
  dto/
  policies/
  mappers/
  publishing-schedule.controller.ts
  publishing-schedule.service.ts
  publishing-schedule.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
