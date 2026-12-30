import { resolveSearchProvider, type WebSearchResult } from './webSearch';

export function profileSlug(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  const input = value.trim();
  if (
    !/^(?:https?:\/\/)?(?:www\.|[a-z]{2}\.)?linkedin\.com\/in\/[^/?#]+\/?(?:[?#].*)?$/i.test(
      input,
    )
  )
    return null;
  try {
    const url = new URL(/^https?:/i.test(input) ? input : 'https://' + input);
    const slug = decodeURIComponent(url.pathname.split('/')[2]).normalize(
      'NFC',
    );
    return /^[\p{L}\p{N}_-]{2,150}$/u.test(slug) ? slug.toLowerCase() : null;
  } catch {
    return null;
  }
}

export function profileLookupAvailable() {
  return Boolean(
    process.env.BRAVE_SEARCH_API_KEY || resolveSearchProvider().id !== 'none',
  );
}

async function search(query: string): Promise<WebSearchResult[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return resolveSearchProvider().search(query, 8);
  const endpoint = new URL('https://api.search.brave.com/res/v1/web/search');
  endpoint.search = new URLSearchParams({
    q: query,
    count: '8',
    text_decorations: 'false',
  }).toString();
  const response = await fetch(endpoint, {
    headers: { 'X-Subscription-Token': key, Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Search unavailable');
  const data = (await response.json()) as {
    web?: {
      results?: Array<{ title: string; url: string; description: string }>;
    };
  };
  return (data.web?.results ?? []).map((item) => ({
    ...item,
    snippet: item.description,
  }));
}

function plain(value: string, limit: number) {
  return String(value || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
}

// Never fetch the supplied URL. Only return the exact profile from the index.
export async function publicProfile(slug: string) {
  const results = await search('site:linkedin.com/in/ "' + slug + '"');
  const result = results.find((item) => profileSlug(item.url) === slug);
  if (!result) return null;
  const title = plain(result.title, 300).replace(
    /\s*[|–-]\s*LinkedIn\s*$/i,
    '',
  );
  const snippet = plain(result.snippet, 800);
  const headline = title.replace(/^.+?\s+[-–—|]\s+/, '');
  const candidate = headline === title ? '' : headline;
  if (!candidate && !snippet) return null;
  return {
    url: 'https://www.linkedin.com/in/' + encodeURIComponent(slug) + '/',
    title,
    headline: candidate.slice(0, 220),
    snippet,
  };
}
