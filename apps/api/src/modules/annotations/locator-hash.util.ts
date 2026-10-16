import { createHash } from 'node:crypto';

/**
 * Deterministic JSON stringify with recursively sorted object keys, so two
 * logically-equal locators always serialize identically.
 */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      sorted[key] = canonicalize(obj[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * SHA-256 (hex) of the canonical locator JSON. Used for the partial-unique
 * duplicate-prevention index on bookmarks/highlights.
 */
export function locatorHash(locator: Record<string, unknown>): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(locator)))
    .digest('hex');
}
