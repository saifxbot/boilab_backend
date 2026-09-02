# search

PostgreSQL FTS + pg_trgm search contract.

Implementation layout:

```text
search/
  dto/
  policies/
  mappers/
  search.controller.ts
  search.service.ts
  search.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
