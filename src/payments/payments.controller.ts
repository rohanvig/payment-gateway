import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Payments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  /**
   * POST /payments
   * Initiates a payment using a card token.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Process a payment using a card token' })
  @ApiHeader({
    name: 'x-correlation-id',
    description: 'Optional correlation ID for tracing. Auto-generated if not provided.',
    required: false,
  })
  @ApiResponse({ status: 201, description: 'Payment processed (check status field for result)' })
  @ApiResponse({ status: 400, description: 'Invalid card token or expired card' })
  @ApiResponse({ status: 403, description: 'Card token does not belong to this user' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async processPayment(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreatePaymentDto,
    @Req() req: Request,
  ) {
    const correlationId = req.headers['x-correlation-id'] as string;
    return this.paymentsService.processPayment(user.userId, dto, correlationId);
  }

  /**
   * GET /payments
   * Returns all payments for the authenticated user.
   */
  @Get()
  @ApiOperation({ summary: 'Get all my payments (with full state history)' })
  @ApiResponse({ status: 200, description: 'List of transactions with state history' })
  async getMyTransactions(@CurrentUser() user: { userId: string }) {
    return this.paymentsService.getMyTransactions(user.userId);
  }

  /**
   * GET /payments/:id
   * Returns a single payment with full state history. Enforces ownership.
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a specific payment by ID' })
  @ApiResponse({ status: 200, description: 'Transaction details with full state history' })
  @ApiResponse({ status: 404, description: 'Transaction not found or does not belong to user' })
  async getTransactionById(
    @CurrentUser() user: { userId: string },
    @Param('id') transactionId: string,
  ) {
    const tx = await this.paymentsService.getTransactionById(user.userId, transactionId);
    if (!tx) throw new NotFoundException('Transaction not found');
    return tx;
  }
}
