# Database boundary

Business database design is intentionally deferred.

Already present:

- schema-independent PostgreSQL connectivity pool for readiness (`SELECT 1`)

Added only after ERD approval:

- Prisma client lifecycle
- transaction boundary
- repositories/data-access adapters
- migrations
- search-specific PostgreSQL queries/index access

The readiness probe does **not** define or assume any business tables.
