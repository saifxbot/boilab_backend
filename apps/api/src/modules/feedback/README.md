# feedback

Reader translation/typo feedback surface.

Implementation layout:

```text
feedback/
  dto/
  policies/
  mappers/
  feedback.controller.ts
  feedback.service.ts
  feedback.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
