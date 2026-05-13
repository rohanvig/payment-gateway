import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionStatus } from '@prisma/client';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Creates a new transaction in the INITIATED state.
   */
  async create(data: {
    userId: string;
    cardToken: string;
    amount: number;
    currency: string;
    idempotencyKey?: string;
  }) {
    return this.prisma.transaction.create({
      data: {
        userId: data.userId,
        cardToken: data.cardToken,
        amount: data.amount,
        currency: data.currency,
        status: TransactionStatus.INITIATED,
        idempotencyKey: data.idempotencyKey || null,
      },
    });
  }

  /**
   * Transitions a transaction to a new state and records the event in history.
   * This is the core of the state machine — every state change is immutably logged.
   */
  async transition(
    transactionId: string,
    from: TransactionStatus,
    to: TransactionStatus,
    meta?: { reason?: string; authorizationCode?: string; metadata?: object },
  ) {
    this.logger.log(
      `Transaction ${transactionId}: ${from} → ${to}${meta?.reason ? ` (${meta.reason})` : ''}`,
    );

    // Run both updates atomically in a transaction
    return this.prisma.$transaction([
      // 1. Update current status on transaction record
      this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          status: to,
          ...(meta?.authorizationCode && { authorizationCode: meta.authorizationCode }),
        },
      }),
      // 2. Append a history event — this is the audit trail
      this.prisma.transactionHistory.create({
        data: {
          transactionId,
          fromStatus: from,
          toStatus: to,
          reason: meta?.reason || null,
          metadata: meta?.metadata ? meta.metadata : undefined,
        },
      }),
    ]);
  }

  /**
   * Finds a transaction by its idempotency key.
   * Used to detect and short-circuit duplicate payment requests.
   */
  async findByIdempotencyKey(key: string) {
    return this.prisma.transaction.findUnique({
      where: { idempotencyKey: key },
      include: { history: true },
    });
  }

  /**
   * Returns full transaction details including state history.
   */
  async findById(id: string) {
    return this.prisma.transaction.findUnique({
      where: { id },
      include: { history: { orderBy: { createdAt: 'asc' } } },
    });
  }

  /**
   * Returns all transactions for a given user.
   */
  async findByUser(userId: string) {
    return this.prisma.transaction.findMany({
      where: { userId },
      include: { history: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Returns aggregate stats for the metrics endpoint.
   */
  async getStats() {
    const [total, successful] = await Promise.all([
      this.prisma.transaction.count(),
      this.prisma.transaction.count({ where: { status: TransactionStatus.CAPTURED } }),
    ]);

    return { total, successful };
  }
}
