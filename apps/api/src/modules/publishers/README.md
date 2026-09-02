# publishers

Reserved publisher/imprint public surface.

Implementation layout:

```text
publishers/
  dto/
  policies/
  mappers/
  publishers.controller.ts
  publishers.service.ts
  publishers.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
