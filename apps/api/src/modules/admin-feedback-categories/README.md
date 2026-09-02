# admin-feedback-categories

Reserved feedback-category administration.

Implementation layout:

```text
admin-feedback-categories/
  dto/
  policies/
  mappers/
  admin-feedback-categories.controller.ts
  admin-feedback-categories.service.ts
  admin-feedback-categories.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
