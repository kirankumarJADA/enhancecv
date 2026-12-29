export function improvementError(error: unknown): string {
  const { code, status } = (error ?? {}) as { code?: string; status?: number };
  if (code === 'AI_MALFORMED') return 'The AI returned an incomplete or invalid CV.';
  if (code === 'AI_NOT_CONFIGURED') return 'AI editing is not configured on the server.';
  if (code === 'AI_TIMEOUT' || status === 504) return 'AI editing took too long.';
  if (code === 'CONCURRENCY_LIMIT' || status === 429) return 'AI editing is busy. Wait a moment before retrying.';
  if (code === 'AI_PROVIDER_ERROR' || status === 502 || status === 503) return 'The AI service is unavailable right now.';
  return 'AI editing could not finish.';
}
