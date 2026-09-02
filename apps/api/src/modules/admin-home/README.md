# admin-home

Reserved Home curation management.

Implementation layout:

```text
admin-home/
  dto/
  policies/
  mappers/
  admin-home.controller.ts
  admin-home.service.ts
  admin-home.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
