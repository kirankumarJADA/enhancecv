import { it, expect } from 'vitest';
import { profileTips, splitProfile } from '../src/lib/linkedinReview';
it('extracts only the intended profile sections', () => {
  expect(
    splitProfile(
      'Headline\nMath Teacher\nAbout\nI teach.\nExperience\nSchool\nSkills\nAlgebra\nGeometry',
    ),
  ).toEqual({
    headline: 'Math Teacher',
    about: 'I teach.',
    skills: 'Algebra, Geometry',
  });
});
it('reviews a headline and summary without mislabelling unrelated sections', () => {
  expect(splitProfile('Math Teacher\nI teach.').about).toBe('I teach.');
  expect(splitProfile('About\nI teach.').headline).toBe('');
  expect(
    profileTips('Aspiring teacher', 'I teach 30 students', 'Math Teacher').join(
      ' ',
    ),
  ).toContain('math');
  expect(
    profileTips('Aspiring teacher', 'I teach 30 students', '').join(' '),
  ).toContain('Aspiring');
});
it('opens the text review with an empty field', () => {
  expect(splitProfile('')).toEqual({ headline: '', about: '', skills: '' });
});
