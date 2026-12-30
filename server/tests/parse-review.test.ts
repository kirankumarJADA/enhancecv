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
