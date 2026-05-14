import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';

/**
 * Service for generating and verifying secure payment tokens.
 */
@Injectable()
export class TokensService {
  private readonly TOKEN_PREFIX = 'tok_';


  generateToken(
    cardNumber: string,
    userId: string,
    expiryMonth: number,
    expiryYear: number,
  ): string {
    const salt = randomBytes(16).toString('hex');

    const hash = createHash('sha256')
      .update(`${cardNumber}:${userId}:${expiryMonth}:${expiryYear}:${salt}`)
      .digest('hex')
      .substring(0, 32);

    return `${this.TOKEN_PREFIX}${hash}`;
  }


  isValidTokenFormat(token: string): boolean {
    return typeof token === 'string' && token.startsWith(this.TOKEN_PREFIX) && token.length === 36;
  }
}
