# admin-collections

Collection administration.

Implementation layout:

```text
admin-collections/
  dto/
  policies/
  mappers/
  admin-collections.controller.ts
  admin-collections.service.ts
  admin-collections.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
