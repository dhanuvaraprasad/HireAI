import { z } from 'zod';

export const accountRoleSchema = z.enum(['candidate', 'recruiter', 'admin']);
export type AccountRole = z.infer<typeof accountRoleSchema>;

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.literal('hireai-api'),
  timestamp: z.string().datetime(),
  dependencies: z.object({ mongodb: z.enum(['connected', 'disconnected']) }),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
