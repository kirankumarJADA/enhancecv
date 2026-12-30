import { expect, it } from 'vitest';
import { countLabel } from '../src/lib/countLabel';

it('uses the singular only for a single audit item', () => {
  expect(countLabel(0, 'statement')).toBe('0 statements');
  expect(countLabel(1, 'statement')).toBe('1 statement');
  expect(countLabel(2, 'statement')).toBe('2 statements');
  expect(countLabel(1, 'strong opener')).toBe('1 strong opener');
});
