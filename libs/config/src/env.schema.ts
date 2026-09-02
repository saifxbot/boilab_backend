import { z } from 'zod';

const booleanFromString = z.preprocess(
  (value) =>
    typeof value === 'string'
      ? value.toLowerCase() === 'true'
      : value,
  z.boolean(),
);

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  APP_NAME: z
    .string()
    .default('ebook-platform-api'),

  PORT: z
    .coerce
    .number()
    .int()
    .positive()
    .default(3000),

  API_PREFIX: z
    .string()
    .default('api/v1'),

  JSON_BODY_LIMIT: z
    .string()
    .default('256kb'),

  CORS_ORIGINS: z
    .string()
    .default(''),

  TRUST_PROXY: z
    .coerce
    .number()
    .int()
    .min(0)
    .default(1),

  SWAGGER_ENABLED: booleanFromString
    .default(true),

  SWAGGER_PATH: z
    .string()
    .default('docs'),

  // Required now
  DATABASE_URL: z
    .string()
    .min(1),

  AWS_REGION: z
    .string()
    .min(1),

  // Deferred infrastructure
  REDIS_URL: z
    .string()
    .optional()
    .default(''),

  REDIS_KEY_PREFIX: z
    .string()
    .default('ebook:'),

  S3_PRIVATE_BUCKET: z
    .string()
    .optional()
    .default(''),

  CLOUDFRONT_DOMAIN: z
    .string()
    .optional()
    .default(''),

  PRESIGNED_UPLOAD_TTL_SECONDS: z
    .coerce
    .number()
    .int()
    .positive()
    .max(3600)
    .default(900),

  SIGNED_CONTENT_TTL_SECONDS: z
    .coerce
    .number()
    .int()
    .positive()
    .max(3600)
    .default(300),

  JOB_QUEUE_URL: z
    .string()
    .optional()
    .default(''),

  PUBLISHING_SCHEDULE_GROUP: z
    .string()
    .optional()
    .default(''),

  COGNITO_REGION: z
    .string()
    .optional()
    .default(''),

  COGNITO_USER_POOL_ID: z
    .string()
    .optional()
    .default(''),

  COGNITO_CLIENT_ID: z
    .string()
    .optional()
    .default(''),

  FCM_PROJECT_ID: z
    .string()
    .optional()
    .default(''),

  LOG_LEVEL: z
    .string()
    .default('info'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(
  config: Record<string, unknown>,
) {
  return envSchema.parse(config);
}