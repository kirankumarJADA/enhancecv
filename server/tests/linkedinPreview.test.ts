import { it, expect, afterEach, vi } from 'vitest';
import request from 'supertest';
import { buildApp } from '../src/app';
import { __setWebSearchProviderForTests } from '../src/lib/webSearch';
import { profileSlug, publicProfile } from '../src/lib/linkedinPreview';

afterEach(() => {
  __setWebSearchProviderForTests(null);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it('accepts only profile paths and discards tracking parameters', () => {
  expect(profileSlug('uk.linkedin.com/in/Jamie-Example/?trk=x')).toBe(
    'jamie-example',
  );
  for (const invalid of [
    'https://linkedin.com.example.com/in/abc',
    'linkedin.com/company/acme',
    'linkedin.com/in/test/other',
    'linkedin.com/in/a%2Fb',
    'linkedin.com/in/a%22b',
    'https://linkedin.com@invalid.example/in/test',
  ]) {
    expect(profileSlug(invalid)).toBeNull();
  }
});
it('requires consent, accepts only an exact indexed result and strips markup', async () => {
  vi.stubEnv('BRAVE_SEARCH_API_KEY', '');
  const search = vi.fn(async () => [
    {
      title: 'Wrong person',
      url: 'https://linkedin.com/in/jamie-other/',
      snippet: 'unrelated',
    },
    {
      title: 'Jamie Example - Math Teacher | LinkedIn',
      url: 'https://www.linkedin.com/in/jamie-example/',
      snippet: 'Teaches <b>math</b>.',
    },
  ]);
  __setWebSearchProviderForTests({ id: 'test', search });
  const app = await buildApp();
  const endpoint = '/api/public/linkedin/preview';
  const profileUrl = 'linkedin.com/in/jamie-example?trk=private';
  await request(app).post(endpoint).send({ profileUrl }).expect(400);
  expect(search).not.toHaveBeenCalled();
  const res = await request(app)
    .post(endpoint)
    .send({ profileUrl, ownProfile: true })
    .expect(200);
  expect(res.body.preview).toMatchObject({
    headline: 'Math Teacher',
    snippet: 'Teaches math.',
  });
  expect(JSON.stringify(search.mock.calls)).not.toContain('private');
  await request(app)
    .post(endpoint)
    .send({ profileUrl: 'linkedin.com/in/no-match', ownProfile: true })
    .expect(404);
});
it('uses a fixed provider endpoint with an API key and returns no unrelated results', async () => {
  vi.stubEnv('BRAVE_SEARCH_API_KEY', 'test-key');
  const fetcher = vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          web: {
            results: [
              {
                title: 'Different',
                url: 'https://linkedin.com/in/jamie-other',
                description: 'Wrong',
              },
            ],
          },
        }),
      ),
  );
  vi.stubGlobal('fetch', fetcher);
  expect(await publicProfile('jamie')).toBeNull();
  expect(fetcher).toHaveBeenCalledWith(
    expect.objectContaining({ hostname: 'api.search.brave.com' }),
    expect.objectContaining({
      headers: expect.objectContaining({ 'X-Subscription-Token': 'test-key' }),
    }),
  );
});
it('returns a clear unavailable state when no search provider is configured', async () => {
  vi.stubEnv('BRAVE_SEARCH_API_KEY', '');
  vi.stubEnv('RESEARCH_SEARCH_API_URL', '');
  const app = await buildApp();
  await request(app)
    .post('/api/public/linkedin/preview')
    .send({ ownProfile: true, profileUrl: 'linkedin.com/in/jamie-example' })
    .expect(503);
});
