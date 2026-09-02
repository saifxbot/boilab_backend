# collections

Reader-facing curated collections.

Implementation layout:

```text
collections/
  dto/
  policies/
  mappers/
  collections.controller.ts
  collections.service.ts
  collections.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
