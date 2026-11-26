import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const repositoryRoot = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const envFile = [resolve(process.cwd(), '.env'), resolve(repositoryRoot, '.env')].find((path) => existsSync(path));
if (envFile) loadDotenv({ path: envFile });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1).default('mongodb://localhost:27017/hireai'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32).default('hireai-local-development-secret-change-this'),
  REFRESH_COOKIE_NAME: z.string().default('hireai_refresh'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_RESUME_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  AI_PROVIDER: z.enum(['openai-compatible', 'disabled']).default('disabled'),
  AI_API_KEY: z.string().optional(),
  AI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
  AI_MODEL: z.string().default('gpt-4o-mini'),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.preprocess((value) => value === '' ? undefined : value, z.string().url().optional()),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.preprocess((value) => value === '' ? undefined : value, z.string().email().optional()),
  EMAIL_SECURE: z.enum(['true','false']).default('false'),
}).superRefine((values, context) => {
  if (values.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET === 'hireai-local-development-secret-change-this')) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_SECRET'], message: 'Set a unique JWT_SECRET of at least 32 characters in production.' });
  }
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  console.error('Invalid environment configuration:', result.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = result.data;
