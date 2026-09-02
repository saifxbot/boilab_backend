# admin-feedback

Editorial feedback workflow.

Implementation layout:

```text
admin-feedback/
  dto/
  policies/
  mappers/
  admin-feedback.controller.ts
  admin-feedback.service.ts
  admin-feedback.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
