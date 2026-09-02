# admin-config

App config and feature-flag administration.

Implementation layout:

```text
admin-config/
  dto/
  policies/
  mappers/
  admin-config.controller.ts
  admin-config.service.ts
  admin-config.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
