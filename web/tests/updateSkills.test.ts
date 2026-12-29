import { expect, it } from 'vitest';
import { updateSkills } from '../src/lib/updateSkills';

it('keeps named groups in sync with additions and removals', () => {
  const skills = {
    technical: ['Java', 'Rust'],
    soft: ['Communication'],
    categories: [{ category: 'Languages', items: ['Java', 'Rust'] }],
  };
  updateSkills(skills, 'technical', ['Java', 'AWS']);
  updateSkills(skills, 'soft', ['Leadership']);
  expect(skills.categories).toEqual([
    { category: 'Languages', items: ['Java'] },
    { category: 'Additional skills', items: ['AWS'] },
    { category: 'Soft skills', items: ['Leadership'] },
  ]);
});
