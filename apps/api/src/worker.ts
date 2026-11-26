import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { ResumeModel, UserModel, NotificationModel } from './models.js';
import { readPrivateObject } from './storage.js';
import { aiConfigured, parseResumeWithAI } from './ai-provider.js';

const knownSkills = ['JavaScript','TypeScript','React','Node.js','Express','MongoDB','PostgreSQL','Python','Java','C++','C#','Go','Rust','AWS','Azure','Docker','Kubernetes','Redis','GraphQL','REST','HTML','CSS','Tailwind','Figma','SQL','Git','Linux','Machine Learning','TensorFlow','PyTorch','Excel','Power BI','Tableau','Agile','Scrum'];

await connectDatabase(env.MONGODB_URI);
const connection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  family: 4,
  tls: env.REDIS_URL.startsWith('rediss://') ? {} : undefined,
});
const worker = new Worker('resume-analysis', async (job) => {
  const resume = await ResumeModel.findById(job.data.resumeId);
  if (!resume) return;
  resume.status = 'processing'; await resume.save();
  try {
    const bytes = await readPrivateObject(resume.storageKey);
    const document = await getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber); const content = await page.getTextContent();
      pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
    }
    const text = pages.join('\n').replace(/\s+/g, ' ').trim();
    if (text.length < 80) throw new Error('No readable text was found. This may be a scanned PDF; OCR is not enabled.');
    resume.extractedText = text.slice(0, 100000);
    if (aiConfigured()) {
      resume.parsedData = await parseResumeWithAI(text);
    } else {
      const skills = knownSkills.filter((skill) => new RegExp(`(^|[^a-z0-9+#])${skill.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}($|[^a-z0-9+#])`, 'i').test(text)).map((name) => ({ name, category: 'Detected in text', evidence: 'Mentioned in extracted resume text.' }));
      resume.parsedData = { summary: '', skills, experience: [], education: [], projects: [], certifications: [] };
    }
    resume.status = 'completed'; resume.errorMessage = undefined; await resume.save();
    const user = await UserModel.findById(resume.candidateId);
    if (user) await NotificationModel.create({ recipientId: user._id, type: 'resume_analysis', title: 'Resume analysis complete', message: 'Your resume text was extracted and is ready for review.', relatedResource: '/candidate/resume' });
  } catch (error) {
    resume.status = 'failed'; resume.errorMessage = error instanceof Error ? error.message : 'Resume processing failed.'; await resume.save();
  }
}, { connection, concurrency: 2 });

worker.on('completed', (job) => console.info(`Resume task ${job.id} completed`));
worker.on('failed', (job, error) => console.error(`Resume task ${job?.id} failed`, error.message));
console.info('HireAI resume worker is ready');
async function shutdown() { await worker.close(); await connection.quit(); process.exit(0); }
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
