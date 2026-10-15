export const PERSON_KINDS = ['AUTHOR', 'TRANSLATOR'] as const;
export type PersonKind = (typeof PERSON_KINDS)[number];

/**
 * Authors and translators are structurally identical "person" tables. The
 * service is generic over the kind; this is the ONLY place the physical table
 * name is resolved, from a fixed whitelist (never user input), so the values
 * are safe to interpolate into SQL.
 */
export const PERSON_TABLE: Record<PersonKind, string> = {
  AUTHOR: 'authors',
  TRANSLATOR: 'translators',
};

export const PERSON_RESOURCE: Record<PersonKind, string> = {
  AUTHOR: 'author',
  TRANSLATOR: 'translator',
};
