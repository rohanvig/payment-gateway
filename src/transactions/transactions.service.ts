import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionStatus } from '@prisma/client';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(private prisma: PrismaService) {}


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


  async transition(
    transactionId: string,
    from: TransactionStatus,
    to: TransactionStatus,
    meta?: { reason?: string; authorizationCode?: string; metadata?: object },
  ) {
    this.logger.log(
      `Transaction ${transactionId}: ${from} → ${to}${meta?.reason ? ` (${meta.reason})` : ''}`,
    );

    return this.prisma.$transaction([
      this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          status: to,
          ...(meta?.authorizationCode && { authorizationCode: meta.authorizationCode }),
        },
      }),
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


  async findByIdempotencyKey(key: string) {
    return this.prisma.transaction.findUnique({
      where: { idempotencyKey: key },
      include: { history: true },
    });
  }


  async findById(id: string) {
    return this.prisma.transaction.findUnique({
      where: { id },
      include: { history: { orderBy: { createdAt: 'asc' } } },
    });
  }


  async findByUser(userId: string) {
    return this.prisma.transaction.findMany({
      where: { userId },
      include: { history: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }


  async getStats() {
    const [total, successful] = await Promise.all([
      this.prisma.transaction.count(),
      this.prisma.transaction.count({ where: { status: TransactionStatus.CAPTURED } }),
    ]);

    return { total, successful };
  }
}
