export const JobTypes = {
  AssetValidation: 'ASSET_VALIDATION',
  NotificationDispatch: 'NOTIFICATION_DISPATCH',
  ScheduledPublish: 'SCHEDULED_PUBLISH',
  ScheduledUnpublish: 'SCHEDULED_UNPUBLISH',
  DataExport: 'DATA_EXPORT',
  AnalyticsIngest: 'ANALYTICS_INGEST',
  UploadCleanup: 'UPLOAD_CLEANUP',
} as const;
export type JobType = (typeof JobTypes)[keyof typeof JobTypes];
