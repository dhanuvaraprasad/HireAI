export const MATCH_WEIGHTS = { requiredSkills: 0.4, preferredSkills: 0.15, experience: 0.2, qualifications: 0.1, projects: 0.15 } as const;
export const MATCH_MODEL_VERSION = 'hireai-match-v1';
const normalize = (value: string) => value.toLocaleLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').trim();

export interface MatchInput { requiredSkills: string[]; preferredSkills: string[]; experienceLevel: string; qualifications: string[]; description: string }
export interface CandidateEvidence { skills: string[]; experienceLevel?: string; headline?: string; location?: string; education?: unknown[]; experience?: unknown[]; projects?: unknown[]; summary?: string }

export function scoreJobMatch(job: MatchInput, candidate: CandidateEvidence) {
  const skillNames = [...new Set(candidate.skills.map(normalize).filter(Boolean))];
  const contains = (item: string) => skillNames.some((skill) => skill === normalize(item) || (skill.length >= 3 && normalize(item).includes(skill)) || (normalize(item).length >= 3 && skill.includes(normalize(item))));
  const requiredMatched = job.requiredSkills.filter(contains);
  const preferredMatched = job.preferredSkills.filter(contains);
  const ratio = (matched: string[], total: string[]) => total.length ? matched.length / total.length : 0;
  const level = normalize(candidate.experienceLevel ?? ''); const target = normalize(job.experienceLevel);
  const experienceScore = level && target ? (level === target || level.includes(target) || target.includes(level) ? 1 : 0.5) : 0;
  const educationText = JSON.stringify(candidate.education ?? []).toLowerCase();
  const qualificationScore = job.qualifications.length ? job.qualifications.filter((qualification) => educationText.includes(normalize(qualification))).length / job.qualifications.length : 0;
  const evidenceText = `${candidate.headline ?? ''} ${candidate.summary ?? ''} ${JSON.stringify(candidate.experience ?? [])} ${JSON.stringify(candidate.projects ?? [])}`.toLowerCase();
  const roleTerms = `${job.description} ${job.experienceLevel}`.toLowerCase().split(/[^a-z0-9+#.]+/).filter((word) => word.length > 3);
  const relevantTerms = [...new Set(roleTerms)].filter((term) => evidenceText.includes(term));
  const relevanceScore = roleTerms.length ? Math.min(1, relevantTerms.length / Math.min(12, new Set(roleTerms).size)) : 0;
  const components = { requiredSkills: ratio(requiredMatched, job.requiredSkills), preferredSkills: ratio(preferredMatched, job.preferredSkills), experience: experienceScore, qualifications: qualificationScore, projects: relevanceScore };
  const score = Math.round(Object.entries(MATCH_WEIGHTS).reduce((sum, [key, weight]) => sum + components[key as keyof typeof components] * weight * 100, 0));
  const explanationParts: string[] = [];
  if (requiredMatched.length) explanationParts.push(`The profile identifies ${requiredMatched.join(', ')}, matching ${requiredMatched.length} of ${job.requiredSkills.length} required skills.`);
  const missing = job.requiredSkills.filter((skill) => !contains(skill));
  if (missing.length) explanationParts.push(`Not identified in the supplied profile: ${missing.join(', ')}.`);
  if (preferredMatched.length) explanationParts.push(`Preferred skills identified: ${preferredMatched.join(', ')}.`);
  if (!requiredMatched.length && !preferredMatched.length) explanationParts.push('The profile does not yet list skills that match the role requirements.');
  return { score, modelVersion: MATCH_MODEL_VERSION, components, requiredMatched, requiredNotIdentified: missing, preferredMatched, explanation: explanationParts.join(' ') };
}
