# admin-books

Books, versions, validation, publishing workflow.

Implementation layout:

```text
admin-books/
  dto/
  policies/
  mappers/
  admin-books.controller.ts
  admin-books.service.ts
  admin-books.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
