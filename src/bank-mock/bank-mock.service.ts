import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

/**
 * Bank error codes matching the assignment spec.
 * Used by retry logic to distinguish transient vs permanent failures.
 */
export enum BankError {
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
  INVALID_CARD = 'INVALID_CARD',
  CARD_EXPIRED = 'CARD_EXPIRED',
  NETWORK_TIMEOUT = 'NETWORK_TIMEOUT',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}

export interface BankResponse {
  success: boolean;
  authorizationCode?: string;
  error?: BankError;
  message?: string;
}

/**
 * BankMockService
 *
 * Simulates a real card network/bank API with:
 * - 85%  success rate
 * - 8%   insufficient funds
 * - 2%   invalid card
 * - 2%   card expired
 * - 2%   network timeout
 * - 1%   rate limit exceeded
 * - Variable response time: 100ms – 3000ms
 */
@Injectable()
export class BankMockService {
  private readonly logger = new Logger(BankMockService.name);

  async authorizePayment(cardToken: string, amount: number): Promise<BankResponse> {
    // Simulate realistic network latency (100ms – 3000ms)
    const delay = Math.floor(Math.random() * (3000 - 100 + 1)) + 100;
    await new Promise((resolve) => setTimeout(resolve, delay));

    const random = Math.random() * 100;

    // 85% → Success
    if (random < 85) {
      const authCode = `AUTH-${uuidv4().substring(0, 8).toUpperCase()}`;
      this.logger.log(`Bank authorized payment for token ${cardToken.slice(-6)} | code: ${authCode}`);
      return { success: true, authorizationCode: authCode };
    }

    // 8% → Insufficient funds (permanent failure)
    if (random < 93) {
      return { success: false, error: BankError.INSUFFICIENT_FUNDS, message: 'Insufficient funds' };
    }

    // 2% → Invalid card (permanent failure)
    if (random < 95) {
      return { success: false, error: BankError.INVALID_CARD, message: 'Invalid card number' };
    }

    // 2% → Card expired (permanent failure)
    if (random < 97) {
      return { success: false, error: BankError.CARD_EXPIRED, message: 'Card has expired' };
    }

    // 2% → Network timeout (transient — retryable)
    if (random < 99) {
      return { success: false, error: BankError.NETWORK_TIMEOUT, message: 'Network timeout' };
    }

    // 1% → Rate limit exceeded (transient — retryable)
    return { success: false, error: BankError.RATE_LIMIT_EXCEEDED, message: 'Rate limit exceeded' };
  }
}
