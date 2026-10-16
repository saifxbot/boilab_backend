# search

Public search (API spec v1.2 "Search", MVP).

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/search?q&type&page&limit` | `type` = `all` (default) / `books` / `authors` / `translators`. |

## Behavior

- **PostgreSQL FTS** (`search_vector` tsvector, `'simple'` config, maintained by
  DB trigger) OR'd with **pg_trgm** typo-tolerant matching on
  `search_text_normalized`. Ranking is server-owned (`ts_rank` + `similarity`);
  clients never pass raw SQL rank/order.
- Only `PUBLISHED` books and `is_active`/non-archived authors/translators surface.
- `q` is 2–100 chars (trimmed); shorter → `422`.
- A single-type search is paginated (`page` block set). `type=all` returns a
  capped set of each category with `page: null`.
- Suggestions (`/search/suggestions`) and search history are P1/Later.
