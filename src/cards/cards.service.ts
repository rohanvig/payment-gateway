import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TokensService } from '../tokens/tokens.service';
import { AddCardDto } from './dto/add-card.dto';
import { validateLuhn, detectCardBrand } from '../common/utils/luhn.util';

@Injectable()
export class CardsService {
  constructor(
    private prisma: PrismaService,
    private tokensService: TokensService,
  ) {}

  /**
   * Adds a new card to the user's account.
   *
   * Security flow:
   * 1. Validate card number using Luhn algorithm.
   * 2. Validate card expiry date.
   * 3. Generate a secure token for the card.
   * 4. Store ONLY non-sensitive data (last4, brand, expiry, token).
   * 5. Full PAN and CVV are NEVER persisted.
   */
  async addCard(userId: string, dto: AddCardDto) {
    // --- Step 1: Luhn Validation ---
    if (!validateLuhn(dto.cardNumber)) {
      throw new BadRequestException('Invalid card number (failed Luhn check)');
    }

    // --- Step 2: Expiry Validation ---
    const currentDate = new Date();
    const expiryDate = new Date(dto.expiryYear, dto.expiryMonth - 1, 1);
    if (expiryDate < currentDate) {
      throw new BadRequestException('Card is expired');
    }

    // --- Step 3: Token Generation ---
    const token = this.tokensService.generateToken(
      dto.cardNumber,
      userId,
      dto.expiryMonth,
      dto.expiryYear,
    );

    // --- Step 4: Extract safe data only ---
    const lastFour = dto.cardNumber.slice(-4);
    const brand = detectCardBrand(dto.cardNumber);

    // --- Step 5: Store safe data ---
    const card = await this.prisma.card.create({
      data: {
        userId,
        lastFour,
        cardholderName: dto.cardholderName, // Safe to store — not sensitive (unlike PAN/CVV)
        expiryMonth: dto.expiryMonth,
        expiryYear: dto.expiryYear,
        token,
      },
      select: {
        id: true,
        lastFour: true,
        cardholderName: true,
        expiryMonth: true,
        expiryYear: true,
        token: true,
        createdAt: true,
      },
    });

    return {
      ...card,
      brand, // Derived from card number prefix (not stored), returned for UX only
    };
  }

  /**
   * Returns all cards belonging to the authenticated user.
   * Never returns sensitive data.
   */
  async getMyCards(userId: string) {
    return this.prisma.card.findMany({
      where: { userId },
      select: {
        id: true,
        lastFour: true,
        cardholderName: true,
        expiryMonth: true,
        expiryYear: true,
        token: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Deletes a card. Enforces ownership — users can only delete their own cards.
   */
  async deleteCard(userId: string, cardId: string) {
    const card = await this.prisma.card.findUnique({
      where: { id: cardId },
    });

    if (!card) {
      throw new NotFoundException('Card not found');
    }

    if (card.userId !== userId) {
      throw new ForbiddenException('You do not own this card');
    }

    await this.prisma.card.delete({ where: { id: cardId } });
    return { message: 'Card deleted successfully' };
  }

  /**
   * Validates that a card token exists AND belongs to the requesting user.
   * Used by PaymentsService to authenticate token ownership before charging.
   */
  async validateCardOwnership(token: string, userId: string) {
    const card = await this.prisma.card.findUnique({
      where: { token },
    });

    if (!card) {
      throw new NotFoundException('Card token not found');
    }

    if (card.userId !== userId) {
      throw new ForbiddenException('Card token does not belong to this user');
    }

    // Check if card is expired
    const currentDate = new Date();
    const expiryDate = new Date(card.expiryYear, card.expiryMonth - 1, 1);
    if (expiryDate < currentDate) {
      throw new BadRequestException('Card is expired');
    }

    return card;
  }
}
