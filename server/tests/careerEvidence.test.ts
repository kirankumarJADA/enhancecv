import { describe, expect, it } from 'vitest';
import { makeMasterCV, JAVA_JD } from './fixtures';
import { runAdvancedAtsAudit, hasImpactMetric } from '../src/engine/audit';
import { computeJobMatch } from '../src/engine/match';
import { analyseJobDescription } from '../src/engine/jd';
import { generateDeterministicLinkedin } from '../src/ai/publicLinkedinAgent';
import { getDeterministicPrep } from '../src/ai/interviewAgent';

describe('Evidence and career tools', () => {
  it('distinguishes scale, change and training time', () => {
    expect(hasImpactMetric('Completed a 10 week internship')).toBe(false);
    const cv = makeMasterCV();
    cv.projects = [];
    cv.achievements = [];
    cv.customSections = [];
    cv.experience = [
      { ...cv.experience[0], bullets: ['Managed 40 accounts.'] },
    ];
    const scale = runAdvancedAtsAudit(cv).dimensions.quantification;
    cv.experience[0].bullets = ['Reduced delays by 40%.'];
    expect(
      runAdvancedAtsAudit(cv).dimensions.quantification.score,
    ).toBeGreaterThan(scale.score);
  });
  it('flags unqualified counts, training, repeated openings and missing context', () => {
    const cv = makeMasterCV();
    cv.summary = 'Portfolio of 6 cloud-native Java systems.';
    cv.achievements = [];
    cv.customSections = [];
    cv.experience = [
      {
        ...cv.experience[0],
        bullets: [
          'Completed an internship.',
          'Completed a course.',
          'Reduced latency by 40%.',
        ],
      },
    ];
    const ids = () => runAdvancedAtsAudit(cv).allFindings.map((f) => f.id);
    expect(ids()).toEqual(
      expect.arrayContaining([
        'rec-training',
        'rep-opener-completed',
        'rec-portfolio',
        'rec-figures',
      ]),
    );
    cv.summary += ' Selected examples below.';
    expect(ids()).not.toContain('rec-portfolio');
  });
  it('does not give free points for absent job criteria', () => {
    const job = analyseJobDescription(JAVA_JD);
    const cv = makeMasterCV();
    const result = computeJobMatch(cv, {
      ...job,
      title: '',
      requiredSkills: ['Selenium'],
      preferredSkills: [],
      keywords: [],
      educationRequirements: [],
      responsibilities: [],
    });
    expect(result.breakdown.map((b) => b.key)).toEqual([
      'requiredSkills',
      'experience',
      'projects',
    ]);
    expect(result.breakdown.reduce((s, b) => s + b.weight, 0)).toBe(100);
    expect(result.score).toBe(0);
  });
  it('does not invent experience, employers or skills for a new profile', () => {
    const data = generateDeterministicLinkedin({ targetRole: 'Nurse' });
    expect(data.scores.experienceScore).toBe(0);
    expect(data.improvedAbout.keyAccomplishments).toEqual([]);
    expect(data.recruiterKeywords).toEqual([]);
    expect(JSON.stringify(data)).not.toMatch(
      /engineering|Technology Systems|TypeScript/i,
    );
  });
  it('uses the requested role without inventing sample answers', () => {
    const cv = makeMasterCV();
    cv.experience = [];
    cv.skills.technical = [];
    cv.projects = [];
    const prep = getDeterministicPrep({
      master: cv,
      targetRole: 'School teacher',
    });
    expect(prep.questions[0].question).toContain('School teacher');
    expect(prep.questions.every((q) => !q.sample_truthful_answer)).toBe(true);
    expect(JSON.stringify(prep)).not.toMatch(
      /latency spikes|codebase|undefined/,
    );
  });
});

it('matches a bachelor requirement with a BSc in the right field', () => {
  const job = analyseJobDescription(JAVA_JD);
  job.educationRequirements = [
    "Bachelor's degree in Computer Science or related field",
  ];
  const cv = makeMasterCV();
  const education = () =>
    computeJobMatch(cv, job).items.find((item) => item.type === 'education');
  expect(education()?.status).toBe('matched');
  cv.education[0].field = 'Music';
  expect(education()?.status).toBe('partial');
});
