import { Router } from 'express';
import { z } from 'zod';
import { ApplicationModel, AuditModel, InterviewModel, JobModel, NotificationModel, RecruiterNoteModel, ResumeModel, UserModel } from './models.js';
import { allowRoles, requireAuth, sendError, type AuthRequest } from './security.js';
import { scoreJobMatch } from './matching.js';
import { applicationStages, transitions } from './workflow.js';
import { readPrivateObject, signedPrivateUrl } from './storage.js';

export const applicationsRouter = Router();

async function createStatusNotice(candidateId: unknown, applicationId: unknown, stage: string) {
  await NotificationModel.create({ recipientId: candidateId, type: stage === 'Interview Scheduled' ? 'interview' : 'application_status', title: stage === 'Interview Scheduled' ? 'Interview scheduled' : 'Application update', message: `Your application has moved to ${stage}.`, relatedResource: `/candidate/applications/${String(applicationId)}` });
}
async function candidateEvidence(candidateId: string) {
  const user = await UserModel.findById(candidateId).lean(); const resume = await ResumeModel.findOne({ candidateId }).lean(); const parsed = (resume?.parsedData ?? {}) as Record<string, unknown>;
  return { user, resume, candidate: { skills: [...(user?.skills ?? []), ...((parsed.skills as Array<{ name?: string }> | undefined)?.map((skill) => skill.name ?? '') ?? [])], experienceLevel: user?.experienceLevel, headline: user?.headline, location: user?.location, education: parsed.education as unknown[] | undefined, experience: parsed.experience as unknown[] | undefined, projects: parsed.projects as unknown[] | undefined, summary: parsed.summary as string | undefined } };
}

applicationsRouter.post('/:jobId/applications', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try {
    const body = z.object({ resumeId: z.string().optional(), coverLetter: z.string().max(10000).default(''), answers: z.array(z.string().max(2000)).max(20).default([]) }).safeParse(request.body);
    if (!body.success) { sendError(response, 400, 'VALIDATION_ERROR', body.error.issues[0]?.message ?? 'Check your application.'); return; }
    const job = await JobModel.findOne({ _id: request.params.jobId, status: 'published', $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: new Date() } }] }).lean();
    if (!job) { sendError(response, 404, 'JOB_CLOSED', 'This job is no longer accepting applications.'); return; }
    const { user, resume, candidate } = await candidateEvidence(request.user!.id);
    if (!user?.headline || !user.skills?.length) { sendError(response, 400, 'PROFILE_INCOMPLETE', 'Add a professional headline and at least one skill before applying.'); return; }
    const resumeId = body.data.resumeId ?? (resume ? String(resume._id) : undefined);
    if (!resumeId || !resume || String(resume._id) !== resumeId) { sendError(response, 400, 'RESUME_REQUIRED', 'Upload a resume and select it to apply.'); return; }
    const match = scoreJobMatch(job, candidate);
    const application = await ApplicationModel.create({ candidateId: request.user!.id, jobId: job._id, resumeId, coverLetter: body.data.coverLetter, answers: body.data.answers, matchScore: match.score, scoreBreakdown: { ...match.components, requiredMatched: match.requiredMatched, requiredNotIdentified: match.requiredNotIdentified, preferredMatched: match.preferredMatched, modelVersion: match.modelVersion }, matchExplanation: match.explanation, statusHistory: [{ previousStatus: '', newStatus: 'Applied', actorId: request.user!.id, explanation: 'Application submitted' }] });
    await NotificationModel.create({ recipientId: request.user!.id, type: 'application_submitted', title: 'Application submitted', message: `Your application for ${job.title} at ${job.companyName} was submitted.`, relatedResource: `/candidate/applications/${String(application._id)}` });
    await AuditModel.create({ actorId: request.user!.id, action: 'application.submitted', resourceType: 'application', resourceId: String(application._id) });
    response.status(201).json({ data: application });
  } catch (error) { if (error && typeof error === 'object' && 'code' in error && error.code === 11000) { sendError(response, 409, 'DUPLICATE_APPLICATION', 'You have already applied to this job.'); return; } next(error); }
});

applicationsRouter.get('/me', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try { const rows = await ApplicationModel.find({ candidateId: request.user!.id }).populate('jobId').sort({ appliedAt: -1 }).lean(); response.json({ data: rows }); } catch (error) { next(error); }
});
applicationsRouter.get('/:applicationId', requireAuth, async (request: AuthRequest, response, next) => {
  try {
    const app = await ApplicationModel.findById(request.params.applicationId).populate('jobId').populate('candidateId', 'fullName headline location skills experienceLevel').populate('resumeId', 'originalName status parsedData').lean();
    if (!app) { sendError(response, 404, 'APPLICATION_NOT_FOUND', 'Application not found.'); return; }
    const allowed = request.user!.role === 'candidate'
      ? Boolean(app.candidateId && String(app.candidateId._id) === request.user!.id)
      : request.user!.role === 'admin' || Boolean(app.jobId && await JobModel.exists({ _id: (app.jobId as unknown as { _id: string })._id, recruiterId: request.user!.id }));
    if (!allowed) { sendError(response, 403, 'FORBIDDEN', 'You cannot access this application.'); return; }
    if (request.user!.role === 'candidate') { const { candidateId: _candidate, ...publicApp } = app; response.json({ data: publicApp }); return; }
    const notes = await RecruiterNoteModel.find({ applicationId: app._id }).populate('recruiterId', 'fullName').sort({ createdAt: -1 }).lean();
    response.json({ data: { ...app, notes } });
  } catch (error) { next(error); }
});

applicationsRouter.post('/:applicationId/withdraw', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try {
    const app = await ApplicationModel.findOne({ _id: request.params.applicationId, candidateId: request.user!.id });
    if (!app) { sendError(response, 404, 'APPLICATION_NOT_FOUND', 'Application not found.'); return; }
    if (!transitions[app.currentStage]?.includes('Withdrawn')) { sendError(response, 409, 'INVALID_TRANSITION', `An application at ${app.currentStage} cannot be withdrawn.`); return; }
    const previous = app.currentStage; app.currentStage = 'Withdrawn'; app.statusHistory.push({ previousStatus: previous, newStatus: 'Withdrawn', actorId: request.user!.id, explanation: 'Candidate withdrew application', timestamp: new Date() }); await app.save(); response.json({ data: app });
  } catch (error) { next(error); }
});

export const recruiterRouter = Router();

recruiterRouter.get('/jobs', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const jobs = await JobModel.find({ recruiterId: request.user!.id }).sort({ createdAt: -1 }).lean();
    response.json({ data: jobs });
  } catch (error) {
    next(error);
  }
});

recruiterRouter.get('/jobs/:jobId', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const job = await JobModel.findOne({ _id: request.params.jobId, recruiterId: request.user!.id }).lean();
    if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; }
    response.json({ data: job });
  } catch (error) {
    next(error);
  }
});

recruiterRouter.get('/candidates', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const jobIds = await JobModel.find({ recruiterId: request.user!.id }).distinct('_id');
    const page = Math.max(1, Number(request.query.page) || 1); const limit = Math.min(50, Math.max(1, Number(request.query.limit) || 25));
    const filter: Record<string, unknown> = { jobId: { $in: jobIds } };
    if (request.query.q) { const term = String(request.query.q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const candidates = await UserModel.find({ role: 'candidate', fullName: new RegExp(term, 'i') }).distinct('_id'); filter.candidateId = { $in: candidates }; }
    const [data,total] = await Promise.all([ApplicationModel.find(filter).populate('candidateId','fullName headline location skills experienceLevel').populate('jobId','title companyName status').sort({appliedAt:-1}).skip((page-1)*limit).limit(limit).lean(),ApplicationModel.countDocuments(filter)]);
    response.json({data,pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
  } catch(error){next(error);}
});
recruiterRouter.get('/applications/:applicationId/resume', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const application = await ApplicationModel.findById(request.params.applicationId).select('jobId candidateId resumeId');
    if (!application || !(await JobModel.exists({ _id: application.jobId, recruiterId: request.user!.id }))) { sendError(response, 404, 'RESUME_NOT_FOUND', 'Resume is not available to this recruiter.'); return; }
    const resume = await ResumeModel.findOne({ _id: application.resumeId, candidateId: application.candidateId });
    if (!resume) { sendError(response, 404, 'RESUME_NOT_FOUND', 'No resume is attached to this application.'); return; }
    const url = await signedPrivateUrl(resume.storageKey);
    if (url) { response.json({ data: { url, expiresInSeconds: 60 } }); return; }
    const bytes = await readPrivateObject(resume.storageKey);
    response.setHeader('Content-Type', 'application/pdf'); response.setHeader('Content-Disposition', `attachment; filename="${resume.originalName.replace(/["\r\n]/g, '_')}"`); response.send(bytes);
  } catch (error) { next(error); }
});
recruiterRouter.get('/jobs/:jobId/applications', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const job = await JobModel.exists({ _id: request.params.jobId, recruiterId: request.user!.id }); if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', 'Job listing not found.'); return; }
    const page = Math.max(1, Number(request.query.page)||1); const limit = Math.min(50, Math.max(1, Number(request.query.limit)||25)); const filter: Record<string, unknown> = { jobId: request.params.jobId };
    if (request.query.stage && applicationStages.includes(String(request.query.stage) as typeof applicationStages[number])) filter.currentStage = String(request.query.stage);
    if (request.query.q) { const userIds = await UserModel.find({ fullName: new RegExp(String(request.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).distinct('_id'); filter.candidateId = { $in: userIds }; }
    const sort = request.query.sort === 'match' ? { matchScore: -1 as const } : { appliedAt: -1 as const };
    const [data,total] = await Promise.all([ApplicationModel.find(filter).populate('candidateId','fullName headline location skills experienceLevel').populate('resumeId','originalName status').sort(sort).skip((page-1)*limit).limit(limit).lean(), ApplicationModel.countDocuments(filter)]);
    response.json({ data, pagination:{page,limit,total,pages:Math.ceil(total/limit)} });
  } catch (error) { next(error); }
});

recruiterRouter.patch('/applications/:applicationId/stage', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try {
    const parsed = z.object({ stage: z.enum(applicationStages), explanation: z.string().max(500).optional() }).safeParse(request.body); if (!parsed.success) { sendError(response,400,'VALIDATION_ERROR','Choose a valid application stage.'); return; }
    const app = await ApplicationModel.findById(request.params.applicationId); if (!app) { sendError(response,404,'APPLICATION_NOT_FOUND','Application not found.'); return; }
    if (!(await JobModel.exists({ _id: app.jobId, recruiterId: request.user!.id }))) { sendError(response,403,'FORBIDDEN','You cannot change this application.'); return; }
    if (!transitions[app.currentStage]?.includes(parsed.data.stage)) { sendError(response,409,'INVALID_TRANSITION',`Cannot move an application from ${app.currentStage} to ${parsed.data.stage}.`); return; }
    const previous = app.currentStage; app.currentStage = parsed.data.stage; app.statusHistory.push({ previousStatus: previous, newStatus: parsed.data.stage, actorId: request.user!.id, explanation: parsed.data.explanation, timestamp: new Date() }); await app.save();
    await createStatusNotice(app.candidateId, app._id, parsed.data.stage); await AuditModel.create({ actorId: request.user!.id, action: 'application.stage_changed', resourceType: 'application', resourceId: String(app._id), metadata:{previous, next:parsed.data.stage} }); response.json({data:app});
  } catch (error) { next(error); }
});

recruiterRouter.post('/applications/:applicationId/notes', requireAuth, allowRoles('recruiter'), async (request: AuthRequest, response, next) => {
  try { const parsed = z.object({note:z.string().trim().min(1).max(10000)}).safeParse(request.body); if(!parsed.success){sendError(response,400,'VALIDATION_ERROR','Enter a note.');return;} const app=await ApplicationModel.findById(request.params.applicationId); if(!app){sendError(response,404,'APPLICATION_NOT_FOUND','Application not found.');return;} if(!(await JobModel.exists({_id:app.jobId,recruiterId:request.user!.id}))){sendError(response,403,'FORBIDDEN','You cannot add notes to this application.');return;} const note=await RecruiterNoteModel.create({applicationId:app._id,recruiterId:request.user!.id,note:parsed.data.note}); response.status(201).json({data:note}); } catch(error){next(error);}
});

export const interviewsRouter = Router();
const interviewInput = z.object({ applicationId:z.string(), startAt:z.string().datetime(), endAt:z.string().datetime(), timezone:z.string().min(1).max(80), interviewType:z.enum(['Video','Phone','On-site']), interviewer:z.string().max(120).optional(), meetingUrl:z.string().url().max(1000).optional(), location:z.string().max(300).optional(), instructions:z.string().max(3000).optional() });
interviewsRouter.post('/', requireAuth, allowRoles('recruiter'), async(request:AuthRequest,response,next)=>{
 try{const parsed=interviewInput.safeParse(request.body);if(!parsed.success){sendError(response,400,'VALIDATION_ERROR',parsed.error.issues[0]?.message??'Check interview details.');return;}const startAt=new Date(parsed.data.startAt),endAt=new Date(parsed.data.endAt);if(startAt<=new Date()||endAt<=startAt){sendError(response,400,'INVALID_TIME_RANGE','Interview must start in the future and end after it starts.');return;}const application=await ApplicationModel.findById(parsed.data.applicationId);if(!application){sendError(response,404,'APPLICATION_NOT_FOUND','Application not found.');return;}if(!(await JobModel.exists({_id:application.jobId,recruiterId:request.user!.id}))){sendError(response,403,'FORBIDDEN','You cannot schedule an interview for this application.');return;}const existing=await InterviewModel.exists({applicationId:application._id,status:'scheduled',startAt:{$lt:endAt},endAt:{$gt:startAt}});if(existing){sendError(response,409,'DUPLICATE_INTERVIEW','An interview already overlaps this time.');return;}const interview=await InterviewModel.create({...parsed.data,startAt,endAt,candidateId:application.candidateId,recruiterId:request.user!.id});if(transitions[application.currentStage]?.includes('Interview Scheduled')){const previous=application.currentStage;application.currentStage='Interview Scheduled';application.statusHistory.push({previousStatus:previous,newStatus:'Interview Scheduled',actorId:request.user!.id,explanation:'Interview scheduled',timestamp:new Date()});await application.save();}await createStatusNotice(application.candidateId,application._id,'Interview Scheduled');response.status(201).json({data:interview});}catch(error){next(error);}
});
interviewsRouter.get('/',requireAuth,async(request:AuthRequest,response,next)=>{try{const filter=request.user!.role==='candidate'?{candidateId:request.user!.id}:request.user!.role==='recruiter'?{recruiterId:request.user!.id}:{};const rows=await InterviewModel.find(filter).populate('applicationId').sort({startAt:1}).limit(100).lean();response.json({data:rows});}catch(error){next(error);}});
interviewsRouter.patch('/:interviewId',requireAuth,allowRoles('recruiter'),async(request:AuthRequest,response,next)=>{try{const parsed=z.object({startAt:z.string().datetime(),endAt:z.string().datetime(),timezone:z.string().max(80),interviewType:z.enum(['Video','Phone','On-site']).optional(),meetingUrl:z.string().url().optional(),location:z.string().max(300).optional(),instructions:z.string().max(3000).optional()}).safeParse(request.body);if(!parsed.success){sendError(response,400,'VALIDATION_ERROR','Check the interview details.');return;}const interview=await InterviewModel.findOne({_id:request.params.interviewId,recruiterId:request.user!.id,status:'scheduled'});if(!interview){sendError(response,404,'INTERVIEW_NOT_FOUND','Interview not found.');return;}if(new Date(parsed.data.startAt)<=new Date()||new Date(parsed.data.endAt)<=new Date(parsed.data.startAt)){sendError(response,400,'INVALID_TIME_RANGE','Interview times are invalid.');return;}interview.set({...parsed.data,startAt:new Date(parsed.data.startAt),endAt:new Date(parsed.data.endAt)});await interview.save();await NotificationModel.create({recipientId:interview.candidateId,type:'interview',title:'Interview rescheduled',message:`Your interview has been rescheduled to ${new Date(interview.startAt).toLocaleString()}.`,relatedResource:'/candidate/interviews'});response.json({data:interview});}catch(error){next(error);}});
interviewsRouter.post('/:interviewId/cancel',requireAuth,allowRoles('recruiter'),async(request:AuthRequest,response,next)=>{try{const interview=await InterviewModel.findOneAndUpdate({_id:request.params.interviewId,recruiterId:request.user!.id,status:'scheduled'},{status:'cancelled'},{new:true});if(!interview){sendError(response,404,'INTERVIEW_NOT_FOUND','Interview not found.');return;}await NotificationModel.create({recipientId:interview.candidateId,type:'interview',title:'Interview cancelled',message:'Your scheduled interview was cancelled by the recruiter.',relatedResource:'/candidate/interviews'});response.json({data:interview});}catch(error){next(error);}});

export const notificationsRouter = Router();
notificationsRouter.get('/',requireAuth,async(request:AuthRequest,response,next)=>{try{const rows=await NotificationModel.find({recipientId:request.user!.id}).sort({createdAt:-1}).limit(100).lean();response.json({data:rows,unreadCount:rows.filter((row:any)=>!row.readAt).length});}catch(error){next(error);}});
notificationsRouter.patch('/:notificationId/read',requireAuth,async(request:AuthRequest,response,next)=>{try{const row=await NotificationModel.findOneAndUpdate({_id:request.params.notificationId,recipientId:request.user!.id},{$set:{readAt:new Date()}},{new:true});if(!row){sendError(response,404,'NOTIFICATION_NOT_FOUND','Notification not found.');return;}response.json({data:row});}catch(error){next(error);}});
notificationsRouter.post('/read-all',requireAuth,async(request:AuthRequest,response,next)=>{try{await NotificationModel.updateMany({recipientId:request.user!.id,readAt:null},{$set:{readAt:new Date()}});response.json({data:{updated:true}});}catch(error){next(error);}});
