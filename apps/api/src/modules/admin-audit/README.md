# admin-audit

Audit-log read surface.

Implementation layout:

```text
admin-audit/
  dto/
  policies/
  mappers/
  admin-audit.controller.ts
  admin-audit.service.ts
  admin-audit.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
