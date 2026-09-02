# admin-taxonomy

Genre/theme/mood administration.

Implementation layout:

```text
admin-taxonomy/
  dto/
  policies/
  mappers/
  admin-taxonomy.controller.ts
  admin-taxonomy.service.ts
  admin-taxonomy.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
