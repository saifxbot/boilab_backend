# translators

Public translator reads.

Implementation layout:

```text
translators/
  dto/
  policies/
  mappers/
  translators.controller.ts
  translators.service.ts
  translators.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
