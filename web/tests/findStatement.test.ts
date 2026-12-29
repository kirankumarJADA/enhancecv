import { expect, it } from 'vitest';
import { getSampleCv } from '../src/data/sampleCv';
import { findStatement } from '../src/lib/findStatement';

it('applies an edit only to a unique original statement', () => {
  const cv = getSampleCv();
  cv.projects = [
    { id: 'project', name: 'Demo', description: 'A test result', bullets: [] },
  ];
  findStatement(cv, 'A test result')?.('A revised result');
  expect(cv.projects[0].description).toBe('A revised result');
  expect(findStatement(cv, 'A test result')).toBeUndefined();
  cv.experience[0].bullets.push('A revised result');
  expect(findStatement(cv, 'A revised result')).toBeUndefined();
});
