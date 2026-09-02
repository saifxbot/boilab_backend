# catalog

Books/catalog/detail/related/TOC/preview metadata.

Implementation layout:

```text
catalog/
  dto/
  policies/
  mappers/
  catalog.controller.ts
  catalog.service.ts
  catalog.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
