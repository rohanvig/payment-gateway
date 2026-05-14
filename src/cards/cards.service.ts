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


  async addCard(userId: string, dto: AddCardDto) {
    if (!validateLuhn(dto.cardNumber)) {
      throw new BadRequestException('Invalid card number (failed Luhn check)');
    }

    const currentDate = new Date();
    const expiryDate = new Date(dto.expiryYear, dto.expiryMonth - 1, 1);
    if (expiryDate < currentDate) {
      throw new BadRequestException('Card is expired');
    }

    const token = this.tokensService.generateToken(
      dto.cardNumber,
      userId,
      dto.expiryMonth,
      dto.expiryYear,
    );

    const lastFour = dto.cardNumber.slice(-4);
    const brand = detectCardBrand(dto.cardNumber);

    const card = await this.prisma.card.create({
      data: {
        userId,
        lastFour,
        cardholderName: dto.cardholderName,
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
      brand,
    };
  }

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

    const currentDate = new Date();
    const expiryDate = new Date(card.expiryYear, card.expiryMonth - 1, 1);
    if (expiryDate < currentDate) {
      throw new BadRequestException('Card is expired');
    }

    return card;
  }
}
