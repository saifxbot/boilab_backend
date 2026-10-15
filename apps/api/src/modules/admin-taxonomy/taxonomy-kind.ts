export const TAXONOMY_KINDS = ['GENRE', 'THEME', 'MOOD'] as const;
export type TaxonomyKind = (typeof TAXONOMY_KINDS)[number];

/**
 * Genres, themes and moods are structurally identical vocab tables. The service
 * is generic over the kind; this map is the ONLY place the physical table name
 * is resolved, and the values are a fixed whitelist (never user input), so they
 * are safe to interpolate into SQL.
 */
export const TAXONOMY_TABLE: Record<TaxonomyKind, string> = {
  GENRE: 'genres',
  THEME: 'themes',
  MOOD: 'moods',
};

export const TAXONOMY_RESOURCE: Record<TaxonomyKind, string> = {
  GENRE: 'genre',
  THEME: 'theme',
  MOOD: 'mood',
};
