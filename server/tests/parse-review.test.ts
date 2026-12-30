import { describe, expect, it } from 'vitest';
import { extractResumeFromText } from '../src/engine/extract';
import { runAdvancedAtsAudit } from '../src/engine/audit';

const source = [
  'Alex Smith', 'alex@example.org | +1 555 234 1234', 'SUMMARY',
  'Built 6 projects using $CI/CD,$ cloud ar-', 'chitecture and event-driven services. Saved $500.',
  'CERTIFICATIONS', 'AWS Certified Developer', 'INTERESTS', 'Photography',
].join('\n');

describe('Reviewing an import', () => {
  it('retains source text while repairing words and preserving currency and separate sections', () => {
    const {rawText, resume} = extractResumeFromText(source);
    expect(rawText).toContain('$CI/CD,$ cloud ar-\nchitecture');
    expect(resume.summary).toContain('CI/CD cloud architecture and event-driven services. Saved $500.');
    expect(resume.certifications.map(c => c.name)).toEqual(['AWS Certified Developer']);
    expect(resume.customSections?.find(c => c.title === 'Interests')?.bullets).toEqual(['Photography']);
  });
  it('raises a review flag for mismatched counts without changing the facts', () => {
    const {resume} = extractResumeFromText(source);
    const check = (summary: string) => runAdvancedAtsAudit({...resume, summary}).allFindings.some(f => f.id === 'rec-portfolio');
    expect(check('6 projects')).toBe(true);
    expect(check('0 projects')).toBe(false);
    expect(check('6 years of projects')).toBe(false);
    expect(check('6 projects including selected examples')).toBe(false);
  });
});

describe('ATS score calibration', () => {
  const weak = [
    'Responsible for reports.',
    'Reduced processing time by 30% through targeted query optimisation.',
    'Built dashboards for the customer support team to monitor requests.',
    'Helped with testing.',
  ];
  const assess = (bullets: string[]) => {
    const {resume} = extractResumeFromText([
      'Jordan Example', 'London, UK | +44 7700 900123 | jordan@example.com',
      'linkedin.com/in/jordan-example | github.com/jordan-example',
      'SUMMARY', 'Software engineer building reliable services and tools for product teams.',
      'EXPERIENCE', 'Software Engineer | 01/2022 - Present', 'Example Labs',
      ...bullets.map(text => '• ' + text),
      'EDUCATION', 'Bachelor of Science in Computer Science | 2017 - 2021', 'Example University',
      'SKILLS', 'Python, SQL, Git, Java, Docker',
      'CERTIFICATIONS', 'AWS Certified Developer', 'INTERESTS', 'Photography and hiking',
    ].join('\n'));
    return runAdvancedAtsAudit(resume);
  };
  it('keeps a polished layout with mostly thin bullets out of the top band', () => {
    const audit = assess(weak);
    expect(audit.stats).toMatchObject({quantifiedPercentage: 25, actionVerbPercentage: 50, avgBulletWordCount: 6});
    expect(audit.overallScore).toBe(70);
    expect(audit.overallScore).toBe(Math.round(Object.values(audit.dimensions)
      .reduce((sum, d) => sum + d.weight * d.score / 100, 0)));
  });
  it('keeps the strong reference CV at 99', () => {
    const strong = assess([
      'Developed reporting tools for 40 users across three departments to simplify monthly planning and improve budget visibility.',
      'Reduced processing time by 30% through targeted query optimisation and caching for the daily customer reporting pipeline.',
      'Built dashboards for the customer support team to monitor incoming requests and identify recurring service interruptions.',
      'Automated tests and cut release time by 25% across mobile and web teams each week.',
    ]);
    expect(strong.stats).toMatchObject({quantifiedPercentage: 75, actionVerbPercentage: 100, avgBulletWordCount: 16});
    expect(strong.overallScore).toBe(99);
  });
  it('rewards more evidence, stronger openings and depth', () => {
    const stronger = assess([
      'Developed reporting tools for 40 users across three departments.',
      weak[1], weak[2],
      'Automated regression checks for 30 services across multiple environments.',
    ]);
    expect(stronger.overallScore).toBeGreaterThanOrEqual(90);
    expect(stronger.dimensions.consistency.score).toBeGreaterThan(assess(weak).dimensions.consistency.score);
  });
  it('does not increase the quality score just by repeating a bullet', () => {
    const once = assess([weak[1]]);
    const repeated = assess(Array(4).fill(weak[1]));
    expect(repeated.dimensions.consistency.score).toEqual(once.dimensions.consistency.score);
    expect(repeated.overallScore).toBeLessThan(90);
    expect(once.dimensions.quantification.summary).toContain('1 of 1 statement ');
  });
});
