import 'express-async-errors';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { databaseStatus } from './config/database.js';
import { env } from './config/env.js';
import { authRouter } from './auth-routes.js';
import { jobsRouter, savedJobsRouter } from './jobs-routes.js';
import { applicationsRouter, recruiterRouter, interviewsRouter, notificationsRouter } from './hiring-routes.js';
import { candidateRouter, aiRouter } from './profile-routes.js';
import { adminRouter, analyticsRouter } from './analytics-routes.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true, methods: ['GET','POST','PATCH','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization'] }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60_000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use('/api/v1/auth/login', rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use('/api/v1/auth/forgot-password', rateLimit({ windowMs: 60 * 60_000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use('/api/v1/auth/reset-password', rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use('/api/v1/auth/verify-email', rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/v1/health', (_request, response) => {
  const mongodb = databaseStatus();
  response.status(mongodb === 'connected' ? 200 : 503).json({ status: mongodb === 'connected' ? 'ok' : 'degraded', service: 'hireai-api', timestamp: new Date().toISOString(), dependencies: { mongodb } });
});

app.get('/api/v1/openapi.json', (_request, response) => response.json({
  openapi: '3.1.0', info: { title: 'HireAI API', version: '1.0.0' }, servers: [{ url: '/api/v1' }],
  paths: {
    '/health': { get: { summary: 'API and database readiness' } },
    '/auth/register': { post: { summary: 'Register candidate or recruiter' } }, '/auth/login': { post: { summary: 'Log in' } }, '/auth/refresh': { post: { summary: 'Rotate refresh session' } }, '/auth/logout': { post: { summary: 'Revoke current session' } },
    '/jobs': { get: { summary: 'Search published jobs' }, post: { summary: 'Create recruiter job draft' } }, '/jobs/{jobId}': { get: { summary: 'Read job details' }, patch: { summary: 'Edit owned job' } },
    '/jobs/{jobId}/applications': { post: { summary: 'Apply to job' } }, '/applications/me': { get: { summary: 'List own applications' } }, '/recruiter/jobs/{jobId}/applications': { get: { summary: 'Review applicants for owned job' } },
    '/interviews': { get: { summary: 'List interviews' }, post: { summary: 'Schedule interview' } }, '/notifications': { get: { summary: 'List notifications' } }, '/recruiter/analytics/overview': { get: { summary: 'Recruiter metrics from persisted records' } },
  },
}));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/jobs', jobsRouter);
app.use('/api/v1/jobs', applicationsRouter);
app.use('/api/v1/saved-jobs', savedJobsRouter);
app.use('/api/v1/candidates/me', candidateRouter);
app.use('/api/v1/applications', applicationsRouter);
app.use('/api/v1/recruiter', recruiterRouter);
app.use('/api/v1/interviews', interviewsRouter);
app.use('/api/v1/notifications', notificationsRouter);
app.use('/api/v1/recruiter/analytics', analyticsRouter);
app.use('/api/v1/ai', aiRouter);
app.use('/api/v1/admin', adminRouter);

app.use((_request, response) => response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }));
app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  const err = error as { name?: string; code?: number | string; message?: string; status?: number; errors?: unknown };
  if (err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') { response.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: `Resume files must be ${Math.round(env.MAX_RESUME_BYTES / 1024 / 1024)} MB or smaller.` } }); return; }
  if (err.name === 'ValidationError' || err.name === 'CastError') { response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'The submitted data is invalid.' } }); return; }
  if (err.code === 11000) { response.status(409).json({ error: { code: 'CONFLICT', message: 'A record with those details already exists.' } }); return; }
  console.error(JSON.stringify({ level: 'error', event: 'request.failed', name: err.name ?? 'Error', message: err.message ?? 'Unexpected failure' }));
  response.status(err.status && err.status >= 400 && err.status < 500 ? err.status : 500).json({ error: { code: 'INTERNAL_ERROR', message: env.NODE_ENV === 'production' ? 'An unexpected error occurred.' : err.message ?? 'An unexpected error occurred.' } });
});
