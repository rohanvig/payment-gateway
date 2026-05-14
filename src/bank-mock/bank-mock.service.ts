import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';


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


@Injectable()
export class BankMockService {
  private readonly logger = new Logger(BankMockService.name);

  async authorizePayment(cardToken: string, amount: number): Promise<BankResponse> {
    const delay = Math.floor(Math.random() * (3000 - 100 + 1)) + 100;
    await new Promise((resolve) => setTimeout(resolve, delay));

    const random = Math.random() * 100;

    if (random < 85) {
      const authCode = `AUTH-${uuidv4().substring(0, 8).toUpperCase()}`;
      this.logger.log(`Bank authorized payment for token ${cardToken.slice(-6)} | code: ${authCode}`);
      return { success: true, authorizationCode: authCode };
    }

    if (random < 93) {
      return { success: false, error: BankError.INSUFFICIENT_FUNDS, message: 'Insufficient funds' };
    }

    if (random < 95) {
      return { success: false, error: BankError.INVALID_CARD, message: 'Invalid card number' };
    }

    if (random < 97) {
      return { success: false, error: BankError.CARD_EXPIRED, message: 'Card has expired' };
    }

    if (random < 99) {
      return { success: false, error: BankError.NETWORK_TIMEOUT, message: 'Network timeout' };
    }

    return { success: false, error: BankError.RATE_LIMIT_EXCEEDED, message: 'Rate limit exceeded' };
  }
}
