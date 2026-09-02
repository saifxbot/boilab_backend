# admin-publishers

Reserved publisher/imprint administration.

Implementation layout:

```text
admin-publishers/
  dto/
  policies/
  mappers/
  admin-publishers.controller.ts
  admin-publishers.service.ts
  admin-publishers.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
