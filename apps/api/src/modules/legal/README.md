# legal

Public Terms/Privacy read surface.

Implementation layout:

```text
legal/
  dto/
  policies/
  mappers/
  legal.controller.ts
  legal.service.ts
  legal.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
