import { BankError } from '../../bank-mock/bank-mock.service';

/**
 * Determines if a bank error is transient or permanent.
 */
export function isRetryableError(error: BankError | string): boolean {
  const retryableErrors: (BankError | string)[] = [
    BankError.NETWORK_TIMEOUT,
    BankError.RATE_LIMIT_EXCEEDED,
  ];
  return retryableErrors.includes(error);
}

/**
 * Calculates backoff delay with jitter.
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
