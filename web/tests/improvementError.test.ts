import { expect, it } from 'vitest';
import { improvementError } from '../src/lib/improvementError';

it('distinguishes provider failures from unusable completions sharing HTTP 502', () => {
  expect(improvementError({ status: 502, code: 'AI_MALFORMED' })).toContain('invalid CV');
  for (const code of ['AI_PROVIDER_ERROR', undefined]) {
    expect(improvementError({ status: 502, code })).toContain('unavailable');
  }
});

it('does not assume missing configuration from a generic outage', () => {
  expect(improvementError({ status: 503 })).toContain('unavailable');
  expect(improvementError({ status: 503, code: 'AI_NOT_CONFIGURED' })).toContain('not configured');
});
