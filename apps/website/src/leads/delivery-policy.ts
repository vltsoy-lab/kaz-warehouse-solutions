export const maxAttempts = 8;

export function retryDelay(attempt: number, retryAfterSeconds = 0) {
  const backoff = Math.min(7_200, 60 * 2 ** (attempt - 1));
  return Math.max(backoff, Math.min(86_400, retryAfterSeconds));
}
