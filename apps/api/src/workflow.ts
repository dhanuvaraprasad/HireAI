export const applicationStages = ['Applied','Under Review','Shortlisted','Interview Scheduled','Offer Extended','Hired','Rejected','Withdrawn'] as const;
export const transitions: Record<string, readonly string[]> = {
  Applied: ['Under Review','Rejected','Withdrawn'], 'Under Review': ['Shortlisted','Rejected','Withdrawn'], Shortlisted: ['Interview Scheduled','Rejected'], 'Interview Scheduled': ['Shortlisted','Offer Extended','Rejected'], 'Offer Extended': ['Hired','Rejected'], Hired: [], Rejected: [], Withdrawn: [],
};
export const isValidStageTransition = (from:string,to:string):boolean => transitions[from]?.includes(to) ?? false;
