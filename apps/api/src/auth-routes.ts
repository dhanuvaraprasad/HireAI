import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { UserModel, RefreshSessionModel, AuditModel, EmailTokenModel, ResumeModel, ApplicationModel, SavedJobModel, InterviewModel, RecruiterNoteModel, NotificationModel } from './models.js';
import { env } from './config/env.js';
import { allowRoles, hashToken, makeAccessToken, makeRefreshToken, requireAuth, requireSameOrigin, sendError, verifyRefreshToken, type AuthRequest, type AuthUser } from './security.js';
import { emailConfigured, sendAccountEmail } from './email.js';
import { removePrivateObject } from './storage.js';

export const authRouter = Router();
const registerSchema = z.object({ fullName: z.string().trim().min(2).max(120), email: z.string().trim().email().max(254), password: z.string().min(10).max(128), role: z.enum(['candidate', 'recruiter']) });
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(128) });
const profileSchema = z.object({ headline: z.string().max(160).optional(), location: z.string().max(120).optional(), skills: z.array(z.string().trim().min(1).max(60)).max(80).optional(), experienceLevel: z.string().max(80).optional(), preferredTitles: z.array(z.string().max(100)).max(20).optional(), preferredLocations: z.array(z.string().max(120)).max(20).optional(), links: z.record(z.string(), z.string().url().max(300)).optional(), companyName: z.string().max(140).optional(), companyWebsite: z.string().url().max(300).or(z.literal('')).optional(), companyDescription: z.string().max(4000).optional(), companyIndustry: z.string().max(120).optional(), designation: z.string().max(120).optional() });

function safeUser(user: { _id: unknown; fullName: string; email: string; role: string; status: string; headline?: string; location?: string; skills?: string[]; experienceLevel?: string; preferredTitles?: string[]; preferredLocations?: string[]; links?: unknown; companyName?: string; companyWebsite?: string; companyDescription?: string; companyIndustry?: string; designation?: string }) {
  return { id: String(user._id), fullName: user.fullName, email: user.email, role: user.role, status: user.status, headline: user.headline ?? '', location: user.location ?? '', skills: user.skills ?? [], experienceLevel: user.experienceLevel ?? '', preferredTitles: user.preferredTitles ?? [], preferredLocations: user.preferredLocations ?? [], links: user.links ?? {}, companyName: user.companyName ?? '', companyWebsite: user.companyWebsite ?? '', companyDescription: user.companyDescription ?? '', companyIndustry: user.companyIndustry ?? '', designation: user.designation ?? '' };
}
function authUser(user: { _id: unknown; fullName: string; email: string; role: string }): AuthUser { return { id: String(user._id), fullName: user.fullName, email: user.email, role: user.role as AuthUser['role'] }; }
function setRefreshCookie(response: import('express').Response, token: string): void {
  response.cookie(env.REFRESH_COOKIE_NAME, token, { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1/auth', maxAge: 14 * 24 * 60 * 60 * 1000 });
}
async function issueSession(user: Parameters<typeof authUser>[0], response: import('express').Response): Promise<string> {
  const identity = authUser(user);
  const session = await RefreshSessionModel.create({ userId: identity.id, tokenHash: 'pending', expiresAt: new Date(Date.now() + 14 * 86400000) });
  const refresh = makeRefreshToken(identity, String(session._id));
  session.tokenHash = hashToken(refresh);
  await session.save();
  setRefreshCookie(response, refresh);
  return makeAccessToken(identity);
}

authRouter.post('/register', async (request, response, next) => {
  try {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) { sendError(response, 400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Check the form fields.'); return; }
    const { fullName, email, password, role } = parsed.data;
    const existing = await UserModel.exists({ email: email.toLowerCase() });
    if (existing) { sendError(response, 409, 'EMAIL_IN_USE', 'An account with this email already exists.'); return; }
    const user = await UserModel.create({ fullName, email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role });
    const accessToken = await issueSession(user, response);
    const verificationToken = randomBytes(32).toString('base64url');
    await EmailTokenModel.create({ userId: user._id, tokenHash: hashToken(verificationToken), type: 'verify-email', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
    let emailVerificationSent = false;
    if (emailConfigured()) { try { await sendAccountEmail(user.email, 'Verify your HireAI email', `Verify your email by submitting this token in the HireAI verification screen:\n\n${verificationToken}`); emailVerificationSent = true; } catch (error) { console.error(JSON.stringify({ level:'error', event:'email.delivery_failed', purpose:'verify-email', message:error instanceof Error?error.message:'unknown error' })); } }
    await AuditModel.create({ actorId: user._id, action: 'user.registered', resourceType: 'user', resourceId: String(user._id), metadata: { role } });
    response.status(201).json({ data: { user: safeUser(user), accessToken, emailVerificationRequired: true, emailVerificationSent, ...(env.NODE_ENV === 'development' && !emailVerificationSent ? { verificationToken } : {}) } });
  } catch (error) { next(error); }
});

authRouter.post('/login', async (request, response, next) => {
  try {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) { sendError(response, 400, 'VALIDATION_ERROR', 'Enter a valid email and password.'); return; }
    const user = await UserModel.findOne({ email: parsed.data.email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) { sendError(response, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'); return; }
    if (user.status !== 'active') { sendError(response, 403, 'ACCOUNT_SUSPENDED', 'This account is currently suspended.'); return; }
    if (env.NODE_ENV === 'production' && !user.emailVerifiedAt) { sendError(response, 403, 'EMAIL_NOT_VERIFIED', 'Verify your email before signing in.'); return; }
    const accessToken = await issueSession(user, response);
    await AuditModel.create({ actorId: user._id, action: 'user.login', resourceType: 'user', resourceId: String(user._id) });
    response.json({ data: { user: safeUser(user), accessToken } });
  } catch (error) { next(error); }
});

authRouter.post('/refresh', requireSameOrigin, async (request, response, next) => {
  try {
    const token = request.cookies?.[env.REFRESH_COOKIE_NAME] as string | undefined;
    if (!token) { sendError(response, 401, 'SESSION_MISSING', 'Sign in to continue.'); return; }
    let claims: ReturnType<typeof verifyRefreshToken>;
    try { claims = verifyRefreshToken(token); } catch { response.clearCookie(env.REFRESH_COOKIE_NAME, { path: '/api/v1/auth' }); sendError(response, 401, 'SESSION_INVALID', 'Sign in to continue.'); return; }
    if (claims.kind !== 'refresh') { sendError(response, 401, 'SESSION_INVALID', 'Sign in to continue.'); return; }
    const session = await RefreshSessionModel.findById(claims.sid).select('+tokenHash');
    if (!session || String(session.userId) !== claims.sub || session.expiresAt < new Date()) { sendError(response, 401, 'SESSION_INVALID', 'Sign in to continue.'); return; }
    if (session.revokedAt || session.tokenHash !== hashToken(token)) {
      await RefreshSessionModel.updateMany({ userId: session.userId }, { $set: { revokedAt: new Date() } });
      response.clearCookie(env.REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
      sendError(response, 401, 'SESSION_REUSE_DETECTED', 'For your security, all sessions were signed out. Please sign in again.'); return;
    }
    const user = await UserModel.findById(session.userId);
    if (!user || user.status !== 'active') { sendError(response, 401, 'ACCOUNT_UNAVAILABLE', 'This account is not available.'); return; }
    const replacement = await RefreshSessionModel.create({ userId: user._id, tokenHash: 'pending', expiresAt: new Date(Date.now() + 14 * 86400000) });
    const newToken = makeRefreshToken(authUser(user), String(replacement._id));
    replacement.tokenHash = hashToken(newToken); await replacement.save();
    session.revokedAt = new Date(); session.replacedBy = replacement._id; await session.save();
    setRefreshCookie(response, newToken);
    response.json({ data: { user: safeUser(user), accessToken: makeAccessToken(authUser(user)) } });
  } catch (error) { next(error); }
});

authRouter.post('/logout', requireSameOrigin, async (request, response, next) => {
  try {
    const token = request.cookies?.[env.REFRESH_COOKIE_NAME] as string | undefined;
    if (token) { try { const claims = verifyRefreshToken(token); await RefreshSessionModel.findByIdAndUpdate(claims.sid, { revokedAt: new Date() }); } catch { /* expired cookies are still cleared */ } }
    response.clearCookie(env.REFRESH_COOKIE_NAME, { path: '/api/v1/auth' }); response.status(204).end();
  } catch (error) { next(error); }
});
authRouter.post('/logout-all', requireAuth, async (request: AuthRequest, response, next) => {
  try { await RefreshSessionModel.updateMany({ userId: request.user!.id, revokedAt: null }, { revokedAt: new Date() }); response.clearCookie(env.REFRESH_COOKIE_NAME, { path: '/api/v1/auth' }); response.status(204).end(); } catch (error) { next(error); }
});
authRouter.get('/me', requireAuth, async (request: AuthRequest, response, next) => {
  try { const user = await UserModel.findById(request.user!.id); if (!user) { sendError(response, 404, 'USER_NOT_FOUND', 'Account not found.'); return; } response.json({ data: safeUser(user) }); } catch (error) { next(error); }
});
authRouter.patch('/me', requireAuth, async (request: AuthRequest, response, next) => {
  try {
    const parsed = profileSchema.safeParse(request.body);
    if (!parsed.success) { sendError(response, 400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Check the profile fields.'); return; }
    const allowed = request.user!.role === 'candidate' ? ['headline', 'location', 'skills', 'experienceLevel', 'preferredTitles', 'preferredLocations', 'links'] : request.user!.role === 'recruiter' ? ['location', 'links', 'companyName', 'companyWebsite', 'companyDescription', 'companyIndustry', 'designation'] : [];
    const updates = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => allowed.includes(key)));
    const user = await UserModel.findByIdAndUpdate(request.user!.id, { $set: updates }, { new: true, runValidators: true });
    if (!user) { sendError(response, 404, 'USER_NOT_FOUND', 'Account not found.'); return; }
    response.json({ data: safeUser(user) });
  } catch (error) { next(error); }
});

authRouter.delete('/me', requireAuth, allowRoles('candidate'), async (request: AuthRequest, response, next) => {
  try {
    const parsed=z.object({password:z.string().min(1).max(128)}).safeParse(request.body);
    if(!parsed.success){sendError(response,400,'CONFIRMATION_REQUIRED','Enter your password to delete this account.');return;}
    const user=await UserModel.findById(request.user!.id).select('+passwordHash');
    if(!user||!(await bcrypt.compare(parsed.data.password,user.passwordHash))){sendError(response,401,'INVALID_CREDENTIALS','Password is incorrect.');return;}
    const resume=await ResumeModel.findOne({candidateId:user._id});
    const apps=await ApplicationModel.find({candidateId:user._id}).select('_id');const appIds=apps.map((item: any)=>item._id);
    await Promise.all([InterviewModel.deleteMany({$or:[{candidateId:user._id},{applicationId:{$in:appIds}}]}),RecruiterNoteModel.deleteMany({applicationId:{$in:appIds}}),ApplicationModel.deleteMany({candidateId:user._id}),SavedJobModel.deleteMany({candidateId:user._id}),NotificationModel.deleteMany({recipientId:user._id}),RefreshSessionModel.deleteMany({userId:user._id}),EmailTokenModel.deleteMany({userId:user._id})]);
    if(resume)await removePrivateObject(resume.storageKey);await ResumeModel.deleteOne({candidateId:user._id});
    await AuditModel.create({actorId:user._id,action:'user.account_deleted',resourceType:'user',resourceId:String(user._id)});
    await UserModel.deleteOne({_id:user._id});response.clearCookie(env.REFRESH_COOKIE_NAME,{path:'/api/v1/auth'});response.status(204).end();
  }catch(error){next(error);}
});

const resetRequestSchema = z.object({ email: z.string().email() });
authRouter.post('/forgot-password', async (request, response, next) => {
  try {
    const parsed = resetRequestSchema.safeParse(request.body);
    if (!parsed.success) { sendError(response, 400, 'VALIDATION_ERROR', 'Enter a valid email.'); return; }
    const user = await UserModel.findOne({ email: parsed.data.email.toLowerCase() });
    let resetToken: string | undefined;
    if (user) {
      resetToken = randomBytes(32).toString('base64url');
      await EmailTokenModel.create({ userId: user._id, tokenHash: hashToken(resetToken), type: 'reset-password', expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
      if (emailConfigured()) { try { await sendAccountEmail(user.email, 'Reset your HireAI password', `Use this one-time token to reset your password. It expires in one hour:\n\n${resetToken}`); } catch (error) { console.error(JSON.stringify({ level:'error', event:'email.delivery_failed', purpose:'reset-password', message:error instanceof Error?error.message:'unknown error' })); } }
    }
    response.json({ data: { message: 'If an account exists for that address, password reset instructions will be sent.', ...(env.NODE_ENV === 'development' && !emailConfigured() && resetToken ? { resetToken } : {}) } });
  } catch (error) { next(error); }
});
authRouter.post('/verify-email', async (request, response, next) => {
  try { const parsed=z.object({token:z.string().min(20).max(200)}).safeParse(request.body);if(!parsed.success){sendError(response,400,'VALIDATION_ERROR','Enter the verification token.');return;}const token=await EmailTokenModel.findOne({tokenHash:hashToken(parsed.data.token),type:'verify-email',usedAt:null,expiresAt:{$gt:new Date()}});if(!token){sendError(response,400,'TOKEN_INVALID','Verification token is invalid or expired.');return;}await UserModel.findByIdAndUpdate(token.userId,{emailVerifiedAt:new Date()});token.usedAt=new Date();await token.save();response.json({data:{verified:true}}); } catch(error){next(error);}
});
authRouter.post('/reset-password', async (request, response, next) => {
  try { const parsed=z.object({token:z.string().min(20).max(200),password:z.string().min(10).max(128)}).safeParse(request.body);if(!parsed.success){sendError(response,400,'VALIDATION_ERROR',parsed.error.issues[0]?.message??'Check the reset form.');return;}const token=await EmailTokenModel.findOne({tokenHash:hashToken(parsed.data.token),type:'reset-password',usedAt:null,expiresAt:{$gt:new Date()}});if(!token){sendError(response,400,'TOKEN_INVALID','Password reset token is invalid or expired.');return;}await UserModel.findByIdAndUpdate(token.userId,{passwordHash:await bcrypt.hash(parsed.data.password,12)});token.usedAt=new Date();await token.save();await RefreshSessionModel.updateMany({userId:token.userId,revokedAt:null},{revokedAt:new Date()});response.json({data:{passwordReset:true}}); } catch(error){next(error);}
});

authRouter.get('/admin-check', requireAuth, allowRoles('admin'), (_request, response) => response.json({ data: { allowed: true } }));
