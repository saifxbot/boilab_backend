# taxonomy

Genres, themes and moods.

Implementation layout:

```text
taxonomy/
  dto/
  policies/
  mappers/
  taxonomy.controller.ts
  taxonomy.service.ts
  taxonomy.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
