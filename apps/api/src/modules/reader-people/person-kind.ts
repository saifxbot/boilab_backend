export const PERSON_KINDS = ['AUTHOR', 'TRANSLATOR'] as const;
export type PersonKind = (typeof PERSON_KINDS)[number];

/** kind -> physical table (fixed whitelist, never user input). */
export const PERSON_TABLE: Record<PersonKind, string> = {
  AUTHOR: 'authors',
  TRANSLATOR: 'translators',
};

export const PERSON_RESOURCE: Record<PersonKind, string> = {
  AUTHOR: 'Author',
  TRANSLATOR: 'Translator',
};
