# annotations

Bookmarks, highlights and notes.

Implementation layout:

```text
annotations/
  dto/
  policies/
  mappers/
  annotations.controller.ts
  annotations.service.ts
  annotations.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
