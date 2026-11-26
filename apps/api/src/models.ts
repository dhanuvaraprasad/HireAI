import mongoose, { Schema } from 'mongoose';

const options = { timestamps: true, versionKey: false } as const;
const UserSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['candidate', 'recruiter', 'admin'], required: true, default: 'candidate' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
  emailVerifiedAt: Date,
  headline: { type: String, maxlength: 160, default: '' },
  location: { type: String, maxlength: 120, default: '' },
  skills: { type: [String], default: [] },
  experienceLevel: { type: String, default: '' },
  preferredTitles: { type: [String], default: [] },
  preferredLocations: { type: [String], default: [] },
  links: { type: Map, of: String, default: {} },
  companyName: { type: String, default: '' },
  companyWebsite: { type: String, default: '' },
  companyDescription: { type: String, default: '' },
  companyIndustry: { type: String, default: '' },
  designation: { type: String, default: '' },
}, options);
UserSchema.index({ role: 1, status: 1 });

const JobSchema = new Schema({
  recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  companyName: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true },
  responsibilities: { type: [String], default: [] },
  qualifications: { type: [String], default: [] },
  requiredSkills: { type: [String], default: [] },
  preferredSkills: { type: [String], default: [] },
  experienceLevel: { type: String, default: 'Any' },
  employmentType: { type: String, enum: ['Full-time', 'Part-time', 'Contract', 'Internship'], default: 'Full-time' },
  location: { type: String, required: true },
  workMode: { type: String, enum: ['Remote', 'Hybrid', 'On-site'], default: 'Remote' },
  salaryMin: Number,
  salaryMax: Number,
  currency: { type: String, default: 'USD' },
  benefits: { type: [String], default: [] },
  deadline: Date,
  vacancies: { type: Number, default: 1, min: 1 },
  screeningQuestions: { type: [String], default: [] },
  status: { type: String, enum: ['draft', 'published', 'paused', 'closed'], default: 'draft', index: true },
  publishedAt: Date,
}, options);
JobSchema.index({ status: 1, publishedAt: -1 });
JobSchema.index({ status: 1, location: 1, workMode: 1, employmentType: 1, publishedAt: -1 });
JobSchema.index({ title: 'text', companyName: 'text', description: 'text', location: 'text', requiredSkills: 'text' });

const ResumeSchema = new Schema({
  candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  originalName: { type: String, required: true },
  storageKey: { type: String, required: true },
  mimeType: { type: String, default: 'application/pdf' },
  byteSize: { type: Number, required: true },
  status: { type: String, enum: ['uploaded', 'queued', 'processing', 'completed', 'failed'], default: 'uploaded' },
  extractedText: { type: String, select: false },
  parsedData: { type: Schema.Types.Mixed, default: {} },
  analysisVersion: { type: String, default: 'resume-v1' },
  errorMessage: String,
}, options);

const ApplicationSchema = new Schema({
  candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
  resumeId: { type: Schema.Types.ObjectId, ref: 'Resume' },
  coverLetter: { type: String, maxlength: 10000, default: '' },
  answers: { type: [String], default: [] },
  currentStage: { type: String, enum: ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Offer Extended', 'Hired', 'Rejected', 'Withdrawn'], default: 'Applied', index: true },
  matchScore: { type: Number, min: 0, max: 100 },
  scoreBreakdown: { type: Schema.Types.Mixed, default: {} },
  matchExplanation: { type: String, default: '' },
  statusHistory: { type: [{ previousStatus: String, newStatus: String, timestamp: { type: Date, default: Date.now }, actorId: Schema.Types.ObjectId, explanation: String }], default: [] },
  appliedAt: { type: Date, default: Date.now, index: true },
}, options);
ApplicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });
ApplicationSchema.index({ jobId: 1, currentStage: 1, appliedAt: -1 });

const SavedJobSchema = new Schema({ candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true }, jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true } }, options);
SavedJobSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

const InterviewSchema = new Schema({
  applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
  candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startAt: { type: Date, required: true }, endAt: { type: Date, required: true }, timezone: { type: String, required: true },
  interviewType: { type: String, enum: ['Video', 'Phone', 'On-site'], default: 'Video' }, interviewer: String, meetingUrl: String, location: String, instructions: String,
  status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled' },
}, options);

const NotificationSchema = new Schema({
  recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, type: { type: String, required: true },
  title: { type: String, required: true }, message: { type: String, required: true }, relatedResource: { type: String, default: '' },
  readAt: Date,
}, options);
NotificationSchema.index({ recipientId: 1, createdAt: -1 });

const RecruiterNoteSchema = new Schema({ applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, index: true }, recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true }, note: { type: String, required: true, maxlength: 10000 } }, options);
const RefreshSessionSchema = new Schema({ userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, tokenHash: { type: String, required: true, select: false }, expiresAt: { type: Date, required: true }, revokedAt: Date, replacedBy: Schema.Types.ObjectId }, options);
RefreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const AuditSchema = new Schema({ actorId: { type: Schema.Types.ObjectId, ref: 'User', index: true }, action: { type: String, required: true }, resourceType: { type: String, required: true }, resourceId: String, metadata: Schema.Types.Mixed }, { ...options, timestamps: { createdAt: 'timestamp', updatedAt: false } });
const EmailTokenSchema = new Schema({ userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, tokenHash: { type: String, required: true, unique: true, select: false }, type: { type: String, enum: ['verify-email','reset-password'], required: true }, expiresAt: { type: Date, required: true }, usedAt: Date }, options);
EmailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

function model(name: string, schema: Schema): any {
  return (mongoose.models[name] as mongoose.Model<any> | undefined) ?? mongoose.model(name, schema);
}

export const UserModel = model('User', UserSchema);
export const JobModel = model('Job', JobSchema);
export const ResumeModel = model('Resume', ResumeSchema);
export const ApplicationModel = model('Application', ApplicationSchema);
export const SavedJobModel = model('SavedJob', SavedJobSchema);
export const InterviewModel = model('Interview', InterviewSchema);
export const NotificationModel = model('Notification', NotificationSchema);
export const RecruiterNoteModel = model('RecruiterNote', RecruiterNoteSchema);
export const RefreshSessionModel = model('RefreshTokenSession', RefreshSessionSchema);
export const AuditModel = model('AuditLog', AuditSchema);
export const EmailTokenModel = model('EmailToken', EmailTokenSchema);
