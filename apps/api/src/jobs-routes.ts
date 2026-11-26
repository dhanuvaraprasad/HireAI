import { Router } from 'express';
import { z } from 'zod';
import { ApplicationModel, AuditModel, JobModel, NotificationModel, SavedJobModel, UserModel } from './models.js';
import { requireAuth, allowRoles, sendError, type AuthRequest } from './security.js';

export const jobsRouter = Router();
const jobInput = z.object({
  title: z.string().trim().min(3).max(160), description: z.string().trim().min(40).max(30000), responsibilities: z.array(z.string().max(500)).max(30).default([]), qualifications: z.array(z.string().max(500)).max(30).default([]),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(60).default([]), preferredSkills: z.array(z.string().trim().min(1).max(60)).max(60).default([]), experienceLevel: z.string().max(80).default('Any'),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Internship']).default('Full-time'), location: z.string().trim().min(2).max(120), workMode: z.enum(['Remote', 'Hybrid', 'On-site']).default('Remote'),
  salaryMin: z.number().nonnegative().optional(), salaryMax: z.number().nonnegative().optional(), currency: z.string().length(3).default('USD'), benefits: z.array(z.string().max(200)).max(30).default([]), deadline: z.string().datetime().optional(), vacancies: z.number().int().min(1).max(100).default(1), screeningQuestions: z.array(z.string().max(500)).max(20).default([]), status: z.enum(['draft', 'published']).default('draft'),
});
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

jobsRouter.get('/', async (request, response, next) => {
  try {
    const page = Math.max(1, Number(request.query.page) || 1); const limit = Math.min(50, Math.max(1, Number(request.query.limit) || 12));
    const q = String(request.query.q ?? '').trim().slice(0, 120); const location = String(request.query.location ?? '').trim().slice(0, 120);
    const filter: Record<string, unknown> = { status: 'published', $or: [{ deadline: { $exists: false } }, { deadline: null }, { deadline: { $gte: new Date() } }] };
    if (q) filter.$text = { $search: q };
    if (location) filter.location = new RegExp(`^${escape(location)}`, 'i');
    for (const key of ['workMode', 'employmentType', 'experienceLevel']) if (request.query[key]) filter[key] = String(request.query[key]);
    if (request.query.skill) filter.requiredSkills = new RegExp(escape(String(request.query.skill).slice(0, 60)), 'i');
    if (request.query.salaryMin) filter.salaryMax = { $gte: Number(request.query.salaryMin) };
    if (request.query.salaryMax) filter.salaryMin = { $lte: Number(request.query.salaryMax) };
    const datePosted = Number(request.query.datePosted);
    if ([1,7,30].includes(datePosted)) filter.publishedAt = { $gte: new Date(Date.now() - datePosted * 86400000) };
    const sort = request.query.sort === 'salary' ? { salaryMin: 1 as const } : { publishedAt: -1 as const };
    const [items, total] = await Promise.all([JobModel.find(filter).sort(sort).skip((page-1)*limit).limit(limit).lean(), JobModel.countDocuments(filter)]);
    response.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total/limit) } });
  } catch (error) { next(error); }
});

jobsRouter.get('/recommended', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try {
    const user = await UserModel.findById(request.user!.id).lean();
    const query: Record<string, unknown> = { status: 'published' };
    if (user?.skills?.length) query.$or = [{ requiredSkills: { $in: user.skills } }, { preferredSkills: { $in: user.skills } }];
    const jobs = await JobModel.find(query).sort({ publishedAt: -1 }).limit(12).lean();
    response.json({ data: jobs });
  } catch (error) { next(error); }
});

jobsRouter.get('/:jobId', async (request, response, next) => {
  try { const job = await JobModel.findOne({ _id: request.params.jobId, status: 'published' }).populate('recruiterId', 'fullName designation companyName'); if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'This job listing is unavailable.'); return; } response.json({ data: job }); } catch (error) { next(error); }
});

jobsRouter.post('/', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const parsed = jobInput.safeParse(request.body); if (!parsed.success) { sendError(response, 400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Check the job details.'); return; }
    const recruiter = await UserModel.findById(request.user!.id);
    if (!recruiter?.companyName) { sendError(response, 400, 'COMPANY_REQUIRED', 'Complete your company profile before creating a job.'); return; }
    const data = parsed.data; if (data.salaryMin !== undefined && data.salaryMax !== undefined && data.salaryMin > data.salaryMax) { sendError(response, 400, 'INVALID_SALARY_RANGE', 'Minimum salary must not exceed maximum salary.'); return; }
    if (data.status === 'published' && data.requiredSkills.length === 0) { sendError(response, 400, 'REQUIRED_SKILLS_REQUIRED', 'Add at least one required skill before publishing.'); return; }
    const job = await JobModel.create({ ...data, recruiterId: recruiter._id, companyName: recruiter.companyName, deadline: data.deadline ? new Date(data.deadline) : undefined, publishedAt: data.status === 'published' ? new Date() : undefined });
    await AuditModel.create({ actorId: recruiter._id, action: 'job.created', resourceType: 'job', resourceId: String(job._id) });
    response.status(201).json({ data: job });
  } catch (error) { next(error); }
});

jobsRouter.patch('/:jobId', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const parsed = jobInput.partial().safeParse(request.body); if (!parsed.success) { sendError(response, 400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Check the job details.'); return; }
    const job = await JobModel.findOne({ _id: request.params.jobId, recruiterId: request.user!.id }); if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; }
    if (parsed.data.salaryMin !== undefined && (parsed.data.salaryMax ?? job.salaryMax) !== undefined && parsed.data.salaryMin > (parsed.data.salaryMax ?? job.salaryMax)!) { sendError(response, 400, 'INVALID_SALARY_RANGE', 'Minimum salary must not exceed maximum salary.'); return; }
    job.set({ ...parsed.data, deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : job.deadline }); await job.save();
    await AuditModel.create({ actorId: request.user!.id, action: 'job.updated', resourceType: 'job', resourceId: String(job._id) }); response.json({ data: job });
  } catch (error) { next(error); }
});

jobsRouter.post('/:jobId/publish', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const job = await JobModel.findOne({ _id: request.params.jobId, recruiterId: request.user!.id }); if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; }
    if (!job.description || job.description.length < 40 || !job.requiredSkills.length) { sendError(response, 400, 'JOB_INCOMPLETE', 'Add a full description and required skills before publishing.'); return; }
    job.status = 'published'; job.publishedAt = new Date(); await job.save();
    await AuditModel.create({ actorId: request.user!.id, action: 'job.published', resourceType: 'job', resourceId: String(job._id) }); response.json({ data: job });
  } catch (error) { next(error); }
});

jobsRouter.post('/:jobId/close', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try { const job = await JobModel.findOneAndUpdate({ _id: request.params.jobId, recruiterId: request.user!.id }, { status: 'closed' }, { new: true }); if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; } response.json({ data: job }); } catch (error) { next(error); }
});

jobsRouter.post('/:jobId/pause', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try { const job = await JobModel.findOneAndUpdate({ _id: request.params.jobId, recruiterId: request.user!.id }, { status: 'paused' }, { new: true }); if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; } response.json({ data: job }); } catch (error) { next(error); }
});

jobsRouter.post('/:jobId/duplicate', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try { const source = await JobModel.findOne({ _id: request.params.jobId, recruiterId: request.user!.id }).lean(); if (!source) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; } const { _id: _sourceId, createdAt: _created, updatedAt: _updated, ...copy } = source; const duplicate = await JobModel.create({ ...copy, title: `${copy.title} (copy)`, status: 'draft', publishedAt: undefined }); response.status(201).json({ data: duplicate }); } catch (error) { next(error); }
});

export const savedJobsRouter = Router();
savedJobsRouter.get('/', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try { const rows = await SavedJobModel.find({ candidateId: request.user!.id }).populate({ path: 'jobId', match: { status: { $in: ['published', 'paused'] } } }).sort({ createdAt: -1 }); response.json({ data: rows.filter((row: any) => row.jobId) }); } catch (error) { next(error); }
});
savedJobsRouter.post('/:jobId', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try { if (!(await JobModel.exists({ _id: request.params.jobId, status: 'published' }))) { sendError(response, 404, 'JOB_NOT_FOUND', 'This job listing is unavailable.'); return; } const row = await SavedJobModel.findOneAndUpdate({ candidateId: request.user!.id, jobId: request.params.jobId }, { $setOnInsert: { candidateId: request.user!.id, jobId: request.params.jobId } }, { upsert: true, new: true }); response.status(201).json({ data: row }); } catch (error) { next(error); }
});
savedJobsRouter.delete('/:jobId', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response) => { await SavedJobModel.deleteOne({ candidateId: request.user!.id, jobId: request.params.jobId }); response.status(204).end(); });
