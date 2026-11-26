import { describe,expect,it } from 'vitest';
import { scoreJobMatch } from './matching.js';
import { isValidStageTransition } from './workflow.js';

describe('explainable job scoring',()=>{
 it('matches only evidence present on the candidate profile',()=>{
  const result=scoreJobMatch({requiredSkills:['React','Docker'],preferredSkills:['Figma'],experienceLevel:'Senior',qualifications:[],description:'Build accessible web experiences.'},{skills:['React'],experienceLevel:'Senior',headline:'Product engineer'});
  expect(result.requiredMatched).toEqual(['React']);expect(result.requiredNotIdentified).toEqual(['Docker']);expect(result.score).toBeGreaterThan(0);expect(result.score).toBeLessThanOrEqual(100);expect(result.explanation).toContain('Not identified');expect(result.modelVersion).toBe('hireai-match-v1');
 });
 it('returns zero when no candidate evidence exists',()=>{
  const result=scoreJobMatch({requiredSkills:['React'],preferredSkills:[],experienceLevel:'Senior',qualifications:[],description:'Build web experiences.'},{skills:[]});expect(result.score).toBe(0);expect(result.requiredNotIdentified).toEqual(['React']);
 });
});
describe('application status transitions',()=>{
 it('allows only explicit workflow transitions',()=>{expect(isValidStageTransition('Applied','Under Review')).toBe(true);expect(isValidStageTransition('Applied','Hired')).toBe(false);expect(isValidStageTransition('Hired','Rejected')).toBe(false);expect(isValidStageTransition('Under Review','Withdrawn')).toBe(true);});
});
