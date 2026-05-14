import { BankError } from '../../bank-mock/bank-mock.service';

/**
 * Determines if a bank error is transient (retryable) or permanent (non-retryable).
 *
 * Retry Policy (from the spec):
 * - RETRY:   Network timeout, Rate limit exceeded, HTTP 5xx, Connection errors
 * - NO RETRY: Insufficient funds, Invalid card, Card expired, Declined by issuer, HTTP 4xx
 */
export function isRetryableError(error: BankError | string): boolean {
  const retryableErrors: (BankError | string)[] = [
    BankError.NETWORK_TIMEOUT,
    BankError.RATE_LIMIT_EXCEEDED,
  ];
  return retryableErrors.includes(error);
}

/**
 * Calculates exponential backoff delay with jitter.
 *
 * Formula: min(cap, base * 2^attempt) + random jitter
 *
 * Example delays:
 * - Attempt 1: ~500ms + jitter
 * - Attempt 2: ~1000ms + jitter
 * - Attempt 3: ~2000ms + jitter
 *
 * @param attempt - Current attempt number (0-indexed)
 * @param baseMs  - Base delay in milliseconds (default: 500ms)
 * @param capMs   - Maximum delay cap in milliseconds (default: 8000ms)
 */
export function calculateBackoffDelay(
  attempt: number,
  baseMs: number = 500,
  capMs: number = 8000,
): number {
  const exponential = Math.min(capMs, baseMs * Math.pow(2, attempt));
  // Full jitter: random value between 0 and the exponential delay
  const jitter = Math.random() * exponential;
  return Math.floor(jitter);
}

/**
 * Sleeps for a given number of milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
