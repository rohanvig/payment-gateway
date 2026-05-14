import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { CardsService } from './cards.service';
import { AddCardDto } from './dto/add-card.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Cards')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('cards')
export class CardsController {
  constructor(private cardsService: CardsService) {}

  /**
   * POST /cards
   * Add a new payment card. The full PAN is validated and tokenized — never stored.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a new card to your account' })
  @ApiResponse({ status: 201, description: 'Card added and tokenized successfully' })
  @ApiResponse({ status: 400, description: 'Invalid card number (Luhn failed) or expired card' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async addCard(
    @CurrentUser() user: { userId: string },
    @Body() dto: AddCardDto,
  ) {
    return this.cardsService.addCard(user.userId, dto);
  }

  /**
   * GET /cards
   * Returns a list of all tokenized cards belonging to the authenticated user.
   */
  @Get()
  @ApiOperation({ summary: 'Get all my cards' })
  @ApiResponse({ status: 200, description: 'List of cards (no sensitive data)' })
  async getMyCards(@CurrentUser() user: { userId: string }) {
    return this.cardsService.getMyCards(user.userId);
  }

  /**
   * DELETE /cards/:id
   * Removes a card from the user's account. Enforces ownership.
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a card by ID' })
  @ApiParam({ name: 'id', description: 'Card UUID' })
  @ApiResponse({ status: 200, description: 'Card deleted successfully' })
  @ApiResponse({ status: 403, description: 'Card does not belong to this user' })
  @ApiResponse({ status: 404, description: 'Card not found' })
  async deleteCard(
    @CurrentUser() user: { userId: string },
    @Param('id') cardId: string,
  ) {
    return this.cardsService.deleteCard(user.userId, cardId);
  }
}
