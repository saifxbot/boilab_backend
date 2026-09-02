# admin-notifications

Campaign/test-send/delivery statistics surface.

Implementation layout:

```text
admin-notifications/
  dto/
  policies/
  mappers/
  admin-notifications.controller.ts
  admin-notifications.service.ts
  admin-notifications.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
