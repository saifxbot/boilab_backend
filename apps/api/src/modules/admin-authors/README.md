# admin-authors

Author administration.

Implementation layout:

```text
admin-authors/
  dto/
  policies/
  mappers/
  admin-authors.controller.ts
  admin-authors.service.ts
  admin-authors.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
