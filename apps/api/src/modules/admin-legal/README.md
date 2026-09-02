# admin-legal

Reserved legal document/consent administration.

Implementation layout:

```text
admin-legal/
  dto/
  policies/
  mappers/
  admin-legal.controller.ts
  admin-legal.service.ts
  admin-legal.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
