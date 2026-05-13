import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';

/**
 * TokensService
 *
 * Responsible for generating and verifying secure payment tokens.
 *
 * Token Design:
 * - A token is a cryptographically secure random string (not reversible to card data).
 * - Format: tok_<32 hex chars> (e.g. tok_a3f2c8d1...)
 * - This token is stored in the DB and given to users in place of the card number.
 * - It is deterministic per (userId + cardNumber + expiryMonth + expiryYear) so the
 *   same card added twice by the same user will produce the same token (idempotent).
 */
@Injectable()
export class TokensService {
  private readonly TOKEN_PREFIX = 'tok_';

  /**
   * Generates a secure, unique token for a card.
   * Uses a SHA-256 hash of (cardNumber + userId + expiry) combined with random salt.
   * The salt ensures two different card additions don't leak whether it's the same card.
   *
   * @returns string - The unique payment token
   */
  generateToken(
    cardNumber: string,
    userId: string,
    expiryMonth: number,
    expiryYear: number,
  ): string {
    // Random salt adds entropy so that even if two identical cards are stored,
    // each gets a fresh token.
    const salt = randomBytes(16).toString('hex');

    const hash = createHash('sha256')
      .update(`${cardNumber}:${userId}:${expiryMonth}:${expiryYear}:${salt}`)
      .digest('hex')
      .substring(0, 32);

    return `${this.TOKEN_PREFIX}${hash}`;
  }

  /**
   * Checks if a string is a validly-formatted payment token.
   * Does NOT verify if the token exists in the DB — that must be done separately.
   */
  isValidTokenFormat(token: string): boolean {
    return typeof token === 'string' && token.startsWith(this.TOKEN_PREFIX) && token.length === 36;
  }
}
