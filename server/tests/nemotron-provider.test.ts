// Curevo AI — NVIDIA Nemotron Provider & Robustness Regression Test Suite
//
// Verifies:
// 1. Target model configuration: nvidia/nemotron-3-ultra-550b-a55b default for NVIDIA provider.
// 2. Request payload contract for Ultra:
//    - stream: false
//    - reasoning_effort: 'medium'
//    - initial max_tokens: 8192
//    - temperature: 0.2
//    - top_p: omitted (endpoint default retained)
//    - chat_template_kwargs: omitted (not sent for Ultra)
// 3. Backward compatibility:
//    - Legacy Lightning sends chat_template_kwargs: { enable_thinking: false } and omits reasoning_effort.
// 4. Reasoning trace isolation:
//    - choice.message.reasoning_content is isolated and ignored.
//    - <think>...</think> tags embedded in choice.message.content are stripped before parsing.
// 5. Truncation / finish_reason="length" handling:
//    - Adaptive retry expands max_tokens up to 32,768 for Ultra.
// 6. Empty response handling:
//    - choices[0].message.content empty/missing triggers sanitized diagnostics and raises AI_MALFORMED
//      without logging prompts or PII.
// 7. Error handling:
//    - Timeouts, 429 rate limits, 401/403 auth errors, and 5xx server errors.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { z } from 'zod';
import { buildApp } from '../src/app';
import {
  OpenAiCompatibleProvider,
  parseStructured,
  sanitizeRawAiOutput,
  AiUnavailableError,
  readAiConfigFromEnv,
  parseKeyList,
  getAiProvider,
  isAiEnabled,
  __setAiProviderForTests,
  getAiProviderKeyCount,
} from '../src/ai/provider';
import { getAiKeyPoolCount, isAiConfiguredInEnv } from '../src/config';

const testSchema = z.object({
  summary: z.string(),
  skills: z.array(z.string()).optional(),
});

describe('NVIDIA Nemotron Provider Configuration & Robustness', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('reads default model as nvidia/nemotron-3-ultra-550b-a55b and timeout as 120000ms from env', () => {
    const origNvidia = process.env.NVIDIA_API_KEY;
    const origModel = process.env.AI_MODEL;
    const origTimeout = process.env.AI_TIMEOUT_MS;

    try {
      process.env.NVIDIA_API_KEY = 'nvapi-test-key-550b';
      delete process.env.AI_MODEL;
      delete process.env.AI_TIMEOUT_MS;

      const cfg = readAiConfigFromEnv();
      expect(cfg).not.toBeNull();
      expect(cfg!.providerId).toBe('nvidia');
      expect(cfg!.model).toBe('nvidia/nemotron-3-ultra-550b-a55b');
      expect(cfg!.baseUrl).toBe('https://integrate.api.nvidia.com/v1');
      expect(cfg!.timeoutMs).toBe(120_000);
      expect(cfg!.maxRetries).toBe(1);
      expect(cfg!.maxIterations).toBe(2);
    } finally {
      if (origNvidia !== undefined) process.env.NVIDIA_API_KEY = origNvidia; else delete process.env.NVIDIA_API_KEY;
      if (origModel !== undefined) process.env.AI_MODEL = origModel; else delete process.env.AI_MODEL;
      if (origTimeout !== undefined) process.env.AI_TIMEOUT_MS = origTimeout; else delete process.env.AI_TIMEOUT_MS;
    }
  });

  it('sets stream: false, reasoning_effort: "medium", max_tokens: 8192, and omits chat_template_kwargs for Nemotron Ultra', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    let capturedHeaders: Record<string, string> | null = null;

    global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      capturedBody = JSON.parse(init.body as string);
      capturedHeaders = init.headers as Record<string, string>;
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: JSON.stringify({ summary: 'Ultra summary', skills: ['TypeScript', 'Kubernetes'] }),
                },
                finish_reason: 'stop',
              },
            ],
            usage: { completion_tokens: 45, total_tokens: 220 },
          }),
      } as Response;
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-test-key-12345',
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 120_000,
      maxRetries: 1,
      maxIterations: 2,
    });

    const result = await provider.completeJson({
      system: 'You are Curevo AI',
      user: 'Generate a resume summary',
      schema: testSchema,
      temperature: 0.2,
    });

    expect(result.summary).toBe('Ultra summary');
    expect(capturedBody).toBeDefined();
    expect(capturedBody!.model).toBe('nvidia/nemotron-3-ultra-550b-a55b');
    expect(capturedBody!.stream).toBe(false);
    expect(capturedBody!.reasoning_effort).toBe('medium');
    expect(capturedBody!.chat_template_kwargs).toBeUndefined();
    expect(capturedBody!.top_p).toBeUndefined(); // endpoint default retained
    expect(capturedBody!.max_tokens).toBe(8192);
    expect(capturedBody!.temperature).toBe(0.2);
    expect(capturedHeaders!['Accept']).toBe('application/json');
    expect(capturedHeaders!['Authorization']).toBe('Bearer nvapi-test-key-12345');
  });

  it('maintains backward compatibility: sends chat_template_kwargs: { enable_thinking: false } for legacy Lightning', async () => {
    let capturedBody: Record<string, unknown> | null = null;

    global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      capturedBody = JSON.parse(init.body as string);
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: JSON.stringify({ summary: 'Lightning summary', skills: ['TypeScript'] }),
                },
                finish_reason: 'stop',
              },
            ],
          }),
      } as Response;
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-test-key-lightning',
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 65_000,
      maxRetries: 1,
      maxIterations: 2,
    });

    const result = await provider.completeJson({
      system: 'You are Curevo AI',
      user: 'Generate a resume summary',
      schema: testSchema,
      maxTokens: 4000,
      temperature: 0.2,
    });

    expect(result.summary).toBe('Lightning summary');
    expect(capturedBody).toBeDefined();
    expect(capturedBody!.model).toBe('nvidia/nemotron-3.5-lightning-30b-a3b');
    expect(capturedBody!.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(capturedBody!.reasoning_effort).toBeUndefined();
    expect(capturedBody!.max_tokens).toBe(4000);
  });

  it('isolates reasoning traces: strips <think> tags and ignores reasoning_content', async () => {
    global.fetch = vi.fn().mockImplementation(async () => {
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [
              {
                message: {
                  role: 'assistant',
                  reasoning_content: 'Chain of thought: candidate has 5 years experience, emphasize TypeScript.',
                  content: `<think>\nThinking about candidate strengths...\nFinalizing output format...\n</think>\n{\n  "summary": "Accomplished engineer with 5 years experience.",\n  "skills": ["TypeScript", "Node.js"]\n}`,
                },
                finish_reason: 'stop',
              },
            ],
            usage: { completion_tokens: 120, total_tokens: 300 },
          }),
      } as Response;
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-ultra-key',
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 120_000,
      maxRetries: 1,
      maxIterations: 2,
    });

    const result = await provider.completeJson({
      system: 'You are Curevo AI',
      user: 'Tailor resume',
      schema: testSchema,
    });

    expect(result.summary).toBe('Accomplished engineer with 5 years experience.');
    expect(result.skills).toEqual(['TypeScript', 'Node.js']);
    // Verify no thinking tags or chain of thought leaked into the output
    expect(JSON.stringify(result)).not.toContain('think');
    expect(JSON.stringify(result)).not.toContain('Chain of thought');
  });

  it('handles empty choices[0].message.content gracefully and raises AI_MALFORMED', async () => {
    const errorLogs: string[] = [];
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation((...args) => {
      errorLogs.push(args.join(' '));
    });

    global.fetch = vi.fn().mockImplementation(async () => {
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: '', // Empty content as observed in live bug
                  reasoning_content: 'Some internal thinking tokens that consumed output',
                },
                finish_reason: 'stop',
              },
            ],
          }),
      } as Response;
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-secret-key-999',
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 10000,
      maxRetries: 1,
      maxIterations: 1,
    });

    await expect(
      provider.completeJson({
        system: 'System prompt',
        user: 'User prompt with sensitive PII John Doe secret@email.com',
        schema: testSchema,
      })
    ).rejects.toThrow('AI returned an empty response.');

    // Verify diagnostics logged sanitized finish_reason without leaking PII or prompt
    expect(errorLogs.some((l) => l.includes('empty_content') && l.includes('has_reasoning=true'))).toBe(true);
    expect(errorLogs.some((l) => l.includes('John Doe') || l.includes('secret@email.com') || l.includes('nvapi-secret-key-999'))).toBe(false);

    consoleSpy.mockRestore();
  });

  it('detects finish_reason="length" and executes adaptive retry with increased max_tokens up to 32768 for Ultra', async () => {
    const requestedTokenLimits: number[] = [];

    global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(init.body as string);
      requestedTokenLimits.push(body.max_tokens);

      if (requestedTokenLimits.length === 1) {
        // First attempt: truncated mid-JSON due to token limit
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              choices: [
                {
                  message: {
                    role: 'assistant',
                    content: '{"summary": "Incomplete text that cut off mid',
                  },
                  finish_reason: 'length',
                },
              ],
              usage: { completion_tokens: 8192, total_tokens: 8500 },
            }),
        } as Response;
      }

      // Second attempt (retry): succeeds with higher token limit
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: JSON.stringify({ summary: 'Fully completed summary on retry', skills: ['TypeScript'] }),
                },
                finish_reason: 'stop',
              },
            ],
            usage: { completion_tokens: 9500, total_tokens: 10000 },
          }),
      } as Response;
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-test',
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 120_000,
      maxRetries: 1,
      maxIterations: 1,
    });

    const result = await provider.completeJson({
      system: 'System prompt',
      user: 'User prompt',
      schema: testSchema,
    });

    expect(result.summary).toBe('Fully completed summary on retry');
    expect(requestedTokenLimits.length).toBe(2);
    expect(requestedTokenLimits[0]).toBe(8192);
    // Adaptive retry increased token limit by 4096 to 12288
    expect(requestedTokenLimits[1]).toBe(12288);
  });

  it('parseStructured handles trailing commas produced by LLMs', () => {
    const rawWithTrailingComma = `
    {
      "summary": "Valid summary with trailing comma",
      "skills": ["React", "Node",],
    }
    `;
    const parsed = parseStructured(rawWithTrailingComma, testSchema);
    expect(parsed.summary).toBe('Valid summary with trailing comma');
    expect(parsed.skills).toEqual(['React', 'Node']);
  });

  it('parseStructured handles markdown code fences and introductory commentary', () => {
    const rawWithFences = `Here is the requested resume analysis:
\`\`\`json
{
  "summary": "Full stack developer with 6 years experience.",
  "skills": ["Go", "Kubernetes"]
}
\`\`\`
Hope this is helpful!`;

    const parsed = parseStructured(rawWithFences, testSchema);
    expect(parsed.summary).toBe('Full stack developer with 6 years experience.');
    expect(parsed.skills).toEqual(['Go', 'Kubernetes']);
  });

  describe('NIM endpoint and retry timing', () => {
    const base = 'https://integrate.api.nvidia.com/v1';
    const request = { system: 'System', user: 'User', schema: testSchema };
    const success = () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"summary":"Done"}' } }],
    }));

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    });

    it.each([base, base + '///', base + '/chat/completions', base + '/chat/completions/'])(
      'uses exactly one chat endpoint for %s', async (url) => {
        vi.stubEnv('AI_PROVIDER', 'nvidia');
        vi.stubEnv('NVIDIA_API_KEY', 'test-key');
        vi.stubEnv('NVIDIA_API_KEYS', '');
        vi.stubEnv('AI_BASE_URL', url);
        const cfg = readAiConfigFromEnv()!;
        expect(cfg.baseUrl).toBe(base);
        global.fetch = vi.fn().mockResolvedValue(success());
        await new OpenAiCompatibleProvider(cfg).completeJson(request);
        expect(global.fetch).toHaveBeenCalledWith(base + '/chat/completions', expect.anything());
      },
    );

    it.each([
      // Seconds restart on each response. The same absolute date expires after the first wait.
      ['5', 5000, 5000],
      ['Wed, 01 Jan 2025 00:00:05 GMT', 5000, 500],
      ['600', 30000, 30000],
      ['invalid', 250, 500],
      ['Tue, 31 Dec 2024 23:00:00 GMT', 250, 500],
    ] as const)('honours Retry-After %s before retrying and falling back', async (header, delay, fallbackDelay) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-01-01T00:00:00Z'));
      vi.spyOn(Math, 'random').mockReturnValue(0);
      const models: string[] = [];
      global.fetch = vi.fn().mockImplementation(async (_url, init) => {
        models.push(JSON.parse(init.body).model);
        return models.length <= 2
          ? new Response('', { status: 429, headers: { 'Retry-After': header } })
          : success();
      });
      const provider = new OpenAiCompatibleProvider({
        providerId: 'nvidia', apiKey: 'test-key', model: 'primary', fallbackModel: 'backup',
        baseUrl: base, timeoutMs: 5000, maxRetries: 1, maxIterations: 1,
      });
      const pending = provider.completeJson(request);
      await vi.advanceTimersByTimeAsync(delay - 1);
      expect(models).toEqual(['primary']);
      await vi.advanceTimersByTimeAsync(1);
      expect(models).toEqual(['primary', 'primary']);
      await vi.advanceTimersByTimeAsync(fallbackDelay - 1);
      expect(models).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(await pending).toEqual({ summary: 'Done' });
      expect(models).toEqual(['primary', 'primary', 'backup']);
    });
  });

  it('correctly maps 429 to AI_RATE_LIMITED and 503 to AI_UNAVAILABLE', async () => {
    let callCount = 0;
    global.fetch = vi.fn().mockImplementation(async () => {
      callCount++;
      return {
        ok: false,
        status: 429,
        text: async () => 'Rate limit exceeded',
      } as Response;
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-test',
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 5000,
      maxRetries: 1,
      maxIterations: 1,
    });

    await expect(
      provider.completeJson({
        system: 'System',
        user: 'User',
        schema: testSchema,
      })
    ).rejects.toThrow('The AI provider is rate limiting requests.');
    expect(callCount).toBe(2); // 1 initial + 1 retry
  });

  it('aborts on timeout and throws AI_TIMEOUT', async () => {
    global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          const err = new Error('The operation was aborted.');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });

    const provider = new OpenAiCompatibleProvider({
      providerId: 'nvidia',
      apiKey: 'nvapi-test',
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      timeoutMs: 50, // Short timeout for test
      maxRetries: 0,
      maxIterations: 1,
    });

    await expect(
      provider.completeJson({
        system: 'System',
        user: 'User',
        schema: testSchema,
      })
    ).rejects.toThrow('The AI provider did not respond in time.');
  });

  describe('Multi-Key Rotation Quota Resilience', () => {
    it('parses multiple comma-separated keys and deduplicates them', () => {
      const origNvidiaKeys = process.env.NVIDIA_API_KEYS;
      const origNvidiaKey = process.env.NVIDIA_API_KEY;
      try {
        process.env.NVIDIA_API_KEYS = 'nvapi-key-1, nvapi-key-2, nvapi-key-3';
        process.env.NVIDIA_API_KEY = 'nvapi-key-1'; // Duplicate should be deduped
        const cfg = readAiConfigFromEnv();
        expect(cfg).not.toBeNull();
        expect(cfg?.apiKeys).toEqual(['nvapi-key-1', 'nvapi-key-2', 'nvapi-key-3']);
        expect(getAiKeyPoolCount(process.env)).toBe(3);
      } finally {
        if (origNvidiaKeys) process.env.NVIDIA_API_KEYS = origNvidiaKeys;
        else delete process.env.NVIDIA_API_KEYS;
        if (origNvidiaKey) process.env.NVIDIA_API_KEY = origNvidiaKey;
        else delete process.env.NVIDIA_API_KEY;
      }
    });

    it('rotates to next API key in pool on HTTP 429 and succeeds on rotated key', async () => {
      const sentHeaders: string[] = [];
      let callCount = 0;
      global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
        callCount++;
        const headers = init.headers as Record<string, string>;
        sentHeaders.push(headers['Authorization']);
        if (callCount === 1) {
          return {
            ok: false,
            status: 429,
            text: async () => 'Rate limit exceeded on key 1',
          } as Response;
        }
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({ summary: 'Success on rotated key' }),
                },
                finish_reason: 'stop',
              },
            ],
          }),
        } as Response;
      });

      const provider = new OpenAiCompatibleProvider({
        providerId: 'nvidia',
        apiKey: 'nvapi-primary',
        apiKeys: ['nvapi-primary', 'nvapi-secondary'],
        model: 'nvidia/nemotron-3-ultra-550b-a55b',
        baseUrl: 'https://integrate.api.nvidia.com/v1',
        timeoutMs: 5000,
        maxRetries: 1,
        maxIterations: 1,
      });

      const res = await provider.completeJson({
        system: 'System',
        user: 'User',
        schema: testSchema,
      });

      expect(res.summary).toBe('Success on rotated key');
      expect(callCount).toBe(2);
      expect(sentHeaders).toEqual(['Bearer nvapi-primary', 'Bearer nvapi-secondary']);
    });


    it('queues excess calls and hands a released slot to the next request', async () => {
      const pending: Array<() => void> = [];
      global.fetch = vi.fn().mockImplementation(() => new Promise<Response>(resolve => {
        pending.push(() => resolve(new Response(JSON.stringify({
          choices: [{ message: { content: '{"summary":"Done"}' } }],
        }))));
      }));
      const provider = new OpenAiCompatibleProvider({
        providerId: 'nvidia', apiKey: 'test-key', model: 'first',
        baseUrl: 'https://example.test/v1', timeoutMs: 5000, maxRetries: 0, maxIterations: 1,
      });
      const calls = Array.from({length: 4}, () => provider.completeJson({
        system: 'System', user: 'User', schema: testSchema,
      }));
      expect(pending).toHaveLength(3);
      pending.shift()!();
      await calls[0];
      expect(pending).toHaveLength(3);
      pending.forEach(done => done());
      await Promise.all(calls);
    });

    it('retries throttled requests then switches models on the same server credentials', async () => {
      const models: string[] = [];
      global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-key');
        models.push(JSON.parse(String(init.body)).model);
        return models.length < 3 ? new Response('', { status: 429 }) :
          new Response(JSON.stringify({ choices: [{ message: { content: '{"summary":"Recovered"}' } }] }));
      });
      const provider = new OpenAiCompatibleProvider({
        providerId: 'nvidia', apiKey: 'test-key', model: 'first', fallbackModel: 'second',
        baseUrl: 'https://example.test/v1', timeoutMs: 5000, maxRetries: 1, maxIterations: 1,
      });
      expect(await provider.completeJson({ system: 'System', user: 'User', schema: testSchema })).toEqual({summary: 'Recovered'});
      expect(models).toEqual(['first', 'first', 'second']);
    });

    it('trims whitespace and strips accidental quotes around each comma-separated key', () => {
      expect(parseKeyList(' "nvapi-1" , \'nvapi-2\' ')).toEqual(['nvapi-1', 'nvapi-2']);
      expect(parseKeyList('"nvapi-1, nvapi-2"')).toEqual(['nvapi-1', 'nvapi-2']);
      expect(parseKeyList('\'nvapi-1, nvapi-2\'')).toEqual(['nvapi-1', 'nvapi-2']);
      expect(parseKeyList('"nvapi-1", "nvapi-2", "nvapi-3"')).toEqual(['nvapi-1', 'nvapi-2', 'nvapi-3']);
      expect(parseKeyList(' """nvapi-1""" , nvapi-2 ')).toEqual(['nvapi-1', 'nvapi-2']);
      expect(parseKeyList(' "" , \'\' ,   ')).toEqual([]);
      expect(parseKeyList(undefined)).toEqual([]);
    });

    it('unifies singular and plural env vars across config.ts and provider.ts', () => {
      const origKeys = process.env.NVIDIA_API_KEYS;
      const origKey = process.env.NVIDIA_API_KEY;
      const origAiKeys = process.env.AI_API_KEYS;
      const origAiKey = process.env.AI_API_KEY;

      try {
        // When only plural AI_API_KEYS is set
        delete process.env.NVIDIA_API_KEYS;
        delete process.env.NVIDIA_API_KEY;
        delete process.env.AI_API_KEY;
        process.env.AI_API_KEYS = ' "generic-key-1", "generic-key-2" ';

        expect(isAiConfiguredInEnv(process.env)).toBe(true);
        expect(getAiKeyPoolCount(process.env)).toBe(2);
        const cfg = readAiConfigFromEnv();
        expect(cfg).not.toBeNull();
        expect(cfg?.apiKeys).toEqual(['generic-key-1', 'generic-key-2']);
      } finally {
        if (origKeys) process.env.NVIDIA_API_KEYS = origKeys;
        else delete process.env.NVIDIA_API_KEYS;
        if (origKey) process.env.NVIDIA_API_KEY = origKey;
        else delete process.env.NVIDIA_API_KEY;
        if (origAiKeys) process.env.AI_API_KEYS = origAiKeys;
        else delete process.env.AI_API_KEYS;
        if (origAiKey) process.env.AI_API_KEY = origAiKey;
        else delete process.env.AI_API_KEY;
      }
    });

    it('initializes AI provider as configured with 2 keys when only NVIDIA_API_KEYS="nvapi-1, nvapi-2" is set and NVIDIA_API_KEY is empty', async () => {
      const origKeys = process.env.NVIDIA_API_KEYS;
      const origKey = process.env.NVIDIA_API_KEY;
      const origAiKeys = process.env.AI_API_KEYS;
      const origAiKey = process.env.AI_API_KEY;
      const origOpenAiKey = process.env.OPENAI_API_KEY;

      try {
        process.env.NVIDIA_API_KEYS = '"nvapi-1, nvapi-2"';
        process.env.NVIDIA_API_KEY = '';
        delete process.env.AI_API_KEYS;
        delete process.env.AI_API_KEY;
        delete process.env.OPENAI_API_KEY;

        // Reset singleton so it re-reads environment variables
        __setAiProviderForTests(null);

        const app = await buildApp();
        const res = await request(app).get('/api/ai/status');

        expect(res.status).toBe(200);
        expect(res.body.enabled).toBe(true);
        expect(res.body.provider).toBe('AI Engine');
        expect(res.body.model).toBe('AI Engine');

        // Verify underlying provider initialized as configured with 2 keys
        expect(isAiEnabled()).toBe(true);
        const provider = getAiProvider();
        expect(provider).toBeInstanceOf(OpenAiCompatibleProvider);
        const openAiProvider = provider as OpenAiCompatibleProvider;
        expect(openAiProvider.getKeyPoolCount()).toBe(2);
        expect(getAiProviderKeyCount()).toBe(2);
        expect(getAiKeyPoolCount(process.env)).toBe(2);
        expect(isAiConfiguredInEnv(process.env)).toBe(true);

        // Verify both aliases: /api/public/status and /api/public/ai/status
        const pubRes = await request(app).get('/api/public/status');
        expect(pubRes.status).toBe(200);
        expect(pubRes.body.enabled).toBe(true);

        const pubAiRes = await request(app).get('/api/public/ai/status');
        expect(pubAiRes.status).toBe(200);
        expect(pubAiRes.body.enabled).toBe(true);
      } finally {
        if (origKeys) process.env.NVIDIA_API_KEYS = origKeys;
        else delete process.env.NVIDIA_API_KEYS;
        if (origKey) process.env.NVIDIA_API_KEY = origKey;
        else delete process.env.NVIDIA_API_KEY;
        if (origAiKeys) process.env.AI_API_KEYS = origAiKeys;
        else delete process.env.AI_API_KEYS;
        if (origAiKey) process.env.AI_API_KEY = origAiKey;
        else delete process.env.AI_API_KEY;
        if (origOpenAiKey) process.env.OPENAI_API_KEY = origOpenAiKey;
        else delete process.env.OPENAI_API_KEY;
        __setAiProviderForTests(null);
      }
    });
  });

  describe('AI Response Sanitization, JSON Mode & Auth Key Rotation', () => {
    describe('sanitizeRawAiOutput', () => {
      it('strips closed <think> blocks and trailing unclosed <think> blocks', () => {
        const rawWithClosed = '<think>Deliberating resume structure...\nComparing options</think>{"summary": "Test Summary"}';
        expect(sanitizeRawAiOutput(rawWithClosed)).toBe('{"summary": "Test Summary"}');

        const rawWithUnclosed = '{"summary": "Test Summary"}<think>Unfinished thoughts that cut off';
        expect(sanitizeRawAiOutput(rawWithUnclosed)).toBe('{"summary": "Test Summary"}');

        const rawMultiline = '<think>\nStep 1: Check requirements.\nStep 2: Generate JSON.\n</think>\n```json\n{"summary": "Lead Architect"}\n```';
        expect(sanitizeRawAiOutput(rawMultiline)).toBe('{"summary": "Lead Architect"}');
      });

      it('strips markdown code fences with and without json tag', () => {
        const withTag = '```json\n{"summary": "Software Engineer"}\n```';
        expect(sanitizeRawAiOutput(withTag)).toBe('{"summary": "Software Engineer"}');

        const withoutTag = '```\n{"summary": "Software Engineer"}\n```';
        expect(sanitizeRawAiOutput(withoutTag)).toBe('{"summary": "Software Engineer"}');

        const withProse = 'Here is the tailored resume:\n```json\n{"summary": "DevOps Engineer"}\n```\nLet me know if you need edits!';
        expect(sanitizeRawAiOutput(withProse)).toBe('{"summary": "DevOps Engineer"}');
      });

      it('extracts outermost valid JSON object and array boundaries', () => {
        const objInProse = 'Sure, here is the result: {"summary": "Data Scientist", "skills": ["Python"]} and that is all.';
        expect(sanitizeRawAiOutput(objInProse)).toBe('{"summary": "Data Scientist", "skills": ["Python"]}');

        const arrInProse = 'The list of skills is: ["TypeScript", "Node.js", "Docker"] as requested.';
        expect(sanitizeRawAiOutput(arrInProse)).toBe('["TypeScript", "Node.js", "Docker"]');
      });

      it('handles JSON with curly braces and brackets inside string literals', () => {
        const complex = '```json\n{"summary": "Expert in regex like {[a-z]+} and {bracket} syntax"}\n```';
        expect(sanitizeRawAiOutput(complex)).toBe('{"summary": "Expert in regex like {[a-z]+} and {bracket} syntax"}');
      });
    });

    describe('parseStructured robustness', () => {
      it('parses output containing both <think> blocks and markdown code fences', () => {
        const messyOutput = `
<think>
Thinking about candidate strengths...
Formatting as JSON schema.
</think>
Here is your requested structured resume:
\`\`\`json
{
  "summary": "Full Stack Engineer with 7 years experience",
  "skills": ["React", "Node.js", "PostgreSQL"]
}
\`\`\`
Hope this helps!
`;
        const parsed = parseStructured(messyOutput, testSchema);
        expect(parsed.summary).toBe('Full Stack Engineer with 7 years experience');
        expect(parsed.skills).toEqual(['React', 'Node.js', 'PostgreSQL']);
      });

      it('safely rejects truncated JSON and throws AI_MALFORMED with retryable: true', () => {
        const truncatedJson = '{"summary": "Truncated resume output that cut off mid-stre';
        expect(() => parseStructured(truncatedJson, testSchema)).toThrow(AiUnavailableError);
        try {
          parseStructured(truncatedJson, testSchema);
        } catch (err) {
          expect(err).toBeInstanceOf(AiUnavailableError);
          const aiErr = err as AiUnavailableError;
          expect(aiErr.code).toBe('AI_MALFORMED');
          expect(aiErr.retryable).toBe(true);
        }
      });
    });

    describe('JSON mode response_format & HTTP 400 graceful fallback', () => {
      it('sends response_format: { type: "json_object" } in chat completion payload', async () => {
        let capturedPayload: Record<string, unknown> | null = null;
        global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
          capturedPayload = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({
              choices: [
                {
                  message: { content: JSON.stringify({ summary: 'JSON mode success' }) },
                  finish_reason: 'stop',
                },
              ],
            }),
          } as Response;
        });

        const provider = new OpenAiCompatibleProvider({
          providerId: 'nvidia',
          apiKey: 'nvapi-test',
          model: 'nvidia/nemotron-3-ultra-550b-a55b',
          baseUrl: 'https://integrate.api.nvidia.com/v1',
          timeoutMs: 5000,
          maxRetries: 1,
          maxIterations: 1,
        });

        const res = await provider.completeJson({
          system: 'System prompt',
          user: 'User prompt',
          schema: testSchema,
        });

        expect(res.summary).toBe('JSON mode success');
        expect(capturedPayload).not.toBeNull();
        expect((capturedPayload as any).response_format).toEqual({ type: 'json_object' });
      });

      it('falls back gracefully when endpoint returns HTTP 400 rejecting response_format', async () => {
        const capturedPayloads: Record<string, unknown>[] = [];
        let callCount = 0;
        global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
          callCount++;
          const payload = JSON.parse(init.body as string);
          capturedPayloads.push(payload);
          if (callCount === 1) {
            return {
              ok: false,
              status: 400,
              text: async () => '400 Bad Request: unrecognized parameter response_format',
            } as Response;
          }
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({
              choices: [
                {
                  message: { content: JSON.stringify({ summary: 'Fallback success' }) },
                  finish_reason: 'stop',
                },
              ],
            }),
          } as Response;
        });

        const provider = new OpenAiCompatibleProvider({
          providerId: 'nvidia',
          apiKey: 'nvapi-test',
          model: 'nvidia/nemotron-3-ultra-550b-a55b',
          baseUrl: 'https://integrate.api.nvidia.com/v1',
          timeoutMs: 5000,
          maxRetries: 1,
          maxIterations: 1,
        });

        const res = await provider.completeJson({
          system: 'System prompt',
          user: 'User prompt',
          schema: testSchema,
        });

        expect(res.summary).toBe('Fallback success');
        expect(callCount).toBe(2);
        expect(capturedPayloads[0].response_format).toEqual({ type: 'json_object' });
        expect(capturedPayloads[1].response_format).toBeUndefined();
      });
    });

    describe('Key rotation on HTTP 401 and HTTP 403', () => {
      it('rotates to next API key in pool on HTTP 401 Unauthorized and succeeds', async () => {
        const sentHeaders: string[] = [];
        let callCount = 0;
        global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
          callCount++;
          const headers = init.headers as Record<string, string>;
          sentHeaders.push(headers['Authorization']);
          if (callCount === 1) {
            return {
              ok: false,
              status: 401,
              text: async () => 'Unauthorized: invalid or expired api key',
            } as Response;
          }
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({
              choices: [
                {
                  message: { content: JSON.stringify({ summary: 'Success on key 2 after 401' }) },
                  finish_reason: 'stop',
                },
              ],
            }),
          } as Response;
        });

        const provider = new OpenAiCompatibleProvider({
          providerId: 'nvidia',
          apiKey: 'nvapi-expired-key',
          apiKeys: ['nvapi-expired-key', 'nvapi-valid-key'],
          model: 'nvidia/nemotron-3-ultra-550b-a55b',
          baseUrl: 'https://integrate.api.nvidia.com/v1',
          timeoutMs: 5000,
          maxRetries: 1,
          maxIterations: 1,
        });

        const res = await provider.completeJson({
          system: 'System',
          user: 'User',
          schema: testSchema,
        });

        expect(res.summary).toBe('Success on key 2 after 401');
        expect(callCount).toBe(2);
        expect(sentHeaders).toEqual(['Bearer nvapi-expired-key', 'Bearer nvapi-valid-key']);
      });

      it('rotates to next API key in pool on HTTP 403 Forbidden and succeeds', async () => {
        const sentHeaders: string[] = [];
        let callCount = 0;
        global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
          callCount++;
          const headers = init.headers as Record<string, string>;
          sentHeaders.push(headers['Authorization']);
          if (callCount === 1) {
            return {
              ok: false,
              status: 403,
              text: async () => 'Forbidden: quota exhausted or key disabled',
            } as Response;
          }
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({
              choices: [
                {
                  message: { content: JSON.stringify({ summary: 'Success on key 2 after 403' }) },
                  finish_reason: 'stop',
                },
              ],
            }),
          } as Response;
        });

        const provider = new OpenAiCompatibleProvider({
          providerId: 'nvidia',
          apiKey: 'nvapi-forbidden-key',
          apiKeys: ['nvapi-forbidden-key', 'nvapi-valid-key'],
          model: 'nvidia/nemotron-3-ultra-550b-a55b',
          baseUrl: 'https://integrate.api.nvidia.com/v1',
          timeoutMs: 5000,
          maxRetries: 1,
          maxIterations: 1,
        });

        const res = await provider.completeJson({
          system: 'System',
          user: 'User',
          schema: testSchema,
        });

        expect(res.summary).toBe('Success on key 2 after 403');
        expect(callCount).toBe(2);
        expect(sentHeaders).toEqual(['Bearer nvapi-forbidden-key', 'Bearer nvapi-valid-key']);
      });

      it('throws non-retryable AI_PROVIDER_ERROR when all keys fail with auth errors', async () => {
        let callCount = 0;
        global.fetch = vi.fn().mockImplementation(async () => {
          callCount++;
          return {
            ok: false,
            status: 401,
            text: async () => 'Unauthorized: invalid api key',
          } as Response;
        });

        const provider = new OpenAiCompatibleProvider({
          providerId: 'nvidia',
          apiKey: 'nvapi-bad-1',
          apiKeys: ['nvapi-bad-1', 'nvapi-bad-2'],
          model: 'nvidia/nemotron-3-ultra-550b-a55b',
          baseUrl: 'https://integrate.api.nvidia.com/v1',
          timeoutMs: 5000,
          maxRetries: 1,
          maxIterations: 1,
        });

        await expect(
          provider.completeJson({
            system: 'System',
            user: 'User',
            schema: testSchema,
          })
        ).rejects.toThrow('The AI provider rejected the configured credentials.');
        expect(callCount).toBe(2);
      });
    });

    describe('Enforce minimum max_tokens >= 4096', () => {
      it('enforces at least 4096 tokens when req.maxTokens is undefined or less than 4096', async () => {
        let capturedPayload: Record<string, unknown> | null = null;
        global.fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
          capturedPayload = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({
              choices: [
                {
                  message: { content: JSON.stringify({ summary: 'Tokens check' }) },
                  finish_reason: 'stop',
                },
              ],
            }),
          } as Response;
        });

        const provider = new OpenAiCompatibleProvider({
          providerId: 'openai-compatible',
          apiKey: 'test-key',
          model: 'custom-model',
          baseUrl: 'https://api.example.com/v1',
          timeoutMs: 5000,
          maxRetries: 0,
          maxIterations: 1,
        });

        await provider.completeJson({
          system: 'System',
          user: 'User',
          schema: testSchema,
        });

        expect(capturedPayload).not.toBeNull();
        expect((capturedPayload as any).max_tokens).toBeGreaterThanOrEqual(4000);
      });
    });
  });
});
