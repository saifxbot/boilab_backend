# library

Library, progress and reading history.

Implementation layout:

```text
library/
  dto/
  policies/
  mappers/
  library.controller.ts
  library.service.ts
  library.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
