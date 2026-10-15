export const HOME_SECTION_TYPES = [
  'FEATURED',
  'EDITORS_PICK',
  'COLLECTION',
  'CUSTOM',
] as const;
export type HomeSectionType = (typeof HOME_SECTION_TYPES)[number];

export const HOME_SECTION_STATUSES = [
  'ACTIVE',
  'INACTIVE',
  'ARCHIVED',
] as const;
export type HomeSectionStatus = (typeof HOME_SECTION_STATUSES)[number];

export const HOME_SECTION_VISIBILITIES = ['PUBLIC', 'AUTHENTICATED'] as const;
export type HomeSectionVisibility =
  (typeof HOME_SECTION_VISIBILITIES)[number];
