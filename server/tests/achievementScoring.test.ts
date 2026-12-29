import { parseExperience } from '../src/engine/extraction/fields';
import { describe, expect, it } from 'vitest';
import { makeMasterCV } from './fixtures';
import { analyseATS } from '../src/engine/ats';
import { hasImpactMetric, runAdvancedAtsAudit } from '../src/engine/audit';

describe('achievement scoring', () => {
  it('counts project narratives once and skips hobbies and hidden sections', () => {
    const cv = makeMasterCV();
    cv.experience = [];
    cv.achievements = [];
    cv.projects = [
      {
        id: 'a',
        name: 'Ingestion',
        description: 'Processed 1,000 documents daily.',
        bullets: [],
      },
      {
        id: 'b',
        name: 'Release',
        description: 'Reduced release time by 30%.',
        bullets: ['Reduced release time by 30%'],
      },
      {
        id: 'c',
        name: 'Chat',
        description: 'Built a messaging app.',
        bullets: [],
      },
    ];
    cv.customSections = [
      {
        id: 'custom_hobbies',
        title: 'Interests',
        bullets: ['Running', 'Cooking'],
      },
    ];
    const result = analyseATS(cv);
    expect(result.audit?.stats).toMatchObject({
      totalBullets: 3,
      quantifiedBullets: 2,
      quantifiedPercentage: 67,
    });
    expect(
      result.audit?.dimensions.quantification.findings.some((f) =>
        f.location?.includes('Ingestion'),
      ),
    ).toBe(true);
    expect(result.metrics.quantifiedBulletRatio).toBeCloseTo(2 / 3);
    cv.hiddenSections = ['projects'];
    expect(runAdvancedAtsAudit(cv).stats.totalBullets).toBe(0);
  });
  it('accepts real month formats and flags impossible months', () => {
    const cv = makeMasterCV();
    cv.education = [];
    cv.experience = [
      {
        ...cv.experience[0],
        startDate: '01/2024',
        endDate: 'Sep 2025',
        current: false,
      },
    ];
    const flagged = () =>
      runAdvancedAtsAudit(cv).allFindings.some(
        (f) => f.id === 'ess-dates-inconsistent',
      );
    expect(flagged()).toBe(false);
    cv.experience[0].startDate = '13/2024';
    expect(flagged()).toBe(true);
  });
  it('does not reward version numbers and dates as outcomes', () => {
    expect(hasImpactMetric('Used Java 21+ and React 18 from 2022–2024')).toBe(
      false,
    );
    expect(hasImpactMetric('Handled 450 requests in 50 ms')).toBe(true);
  });
});

it('keeps date continuations and split words in PDF experience bullets', () => {
  const lines = [
    'Support Engineer',
    'Jan 2023 - Feb 2024',
    'Example Group',
    '• Earned a cloud credential (May',
    '2023).',
    '• Provided technical men-',
    'torship.',
  ].map((text) => ({ text, pageNumber: 1 }));
  const roles = parseExperience(
    [{ key: 'experience', title: 'Experience', lines }],
    [],
  );
  expect(roles[0].bullets).toEqual([
    'Earned a cloud credential (May 2023).',
    'Provided technical mentorship.',
  ]);
});
