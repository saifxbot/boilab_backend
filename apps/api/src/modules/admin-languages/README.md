# admin-languages

Reserved language taxonomy administration.

Implementation layout:

```text
admin-languages/
  dto/
  policies/
  mappers/
  admin-languages.controller.ts
  admin-languages.service.ts
  admin-languages.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
