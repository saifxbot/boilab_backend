# notifications

Reader notification inbox/read-state surface.

Implementation layout:

```text
notifications/
  dto/
  policies/
  mappers/
  notifications.controller.ts
  notifications.service.ts
  notifications.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
