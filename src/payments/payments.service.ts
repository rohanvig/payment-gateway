import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { TransactionStatus } from '@prisma/client';
import { CardsService } from '../cards/cards.service';
import { BankMockService, BankError } from '../bank-mock/bank-mock.service';
import { TransactionsService } from '../transactions/transactions.service';
import { MetricsStore } from '../common/metrics/metrics.store';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { isRetryableError, calculateBackoffDelay, sleep } from '../common/utils/retry.util';

const MAX_RETRY_ATTEMPTS = 3;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private cardsService: CardsService,
    private bankMockService: BankMockService,
    private transactionsService: TransactionsService,
    private metricsStore: MetricsStore,
  ) {}


  async processPayment(userId: string, dto: CreatePaymentDto, correlationId: string) {
    const paymentStartTime = Date.now();

    if (dto.idempotencyKey) {
      const existing = await this.transactionsService.findByIdempotencyKey(dto.idempotencyKey);
      if (existing) {
        this.logger.log({
          message: 'Duplicate payment request detected — returning cached result',
          correlationId,
          transactionId: existing.id,
          idempotencyKey: dto.idempotencyKey,
        });
        return existing;
      }
    }

    await this.cardsService.validateCardOwnership(dto.cardToken, userId);

    const transaction = await this.transactionsService.create({
      userId,
      cardToken: dto.cardToken,
      amount: dto.amount,
      currency: dto.currency,
      idempotencyKey: dto.idempotencyKey,
    });

    this.logger.log({
      message: 'Payment initiated',
      correlationId,
      transactionId: transaction.id,
      userId,
      amount: dto.amount,
      currency: dto.currency,
    });

    await this.transactionsService.transition(
      transaction.id,
      TransactionStatus.INITIATED,
      TransactionStatus.PROCESSING,
    );

    let currentStatus: TransactionStatus = TransactionStatus.PROCESSING;
    let lastError: BankError | null = null;
    let attempt = 0;
    while (attempt <= MAX_RETRY_ATTEMPTS) {
      try {
        const bankCallStart = Date.now();
        const bankResponse = await this.bankMockService.authorizePayment(
          dto.cardToken,
          dto.amount,
        );
        const bankDuration = Date.now() - bankCallStart;

        this.logger.log({
          message: 'Bank API call completed',
          correlationId,
          transactionId: transaction.id,
          attempt: attempt + 1,
          bankDurationMs: bankDuration,
          success: bankResponse.success,
          error: bankResponse.error || null,
        });

        if (bankResponse.success) {
          // PROCESSING → AUTHORIZED
          await this.transactionsService.transition(
            transaction.id,
            currentStatus,
            TransactionStatus.AUTHORIZED,
            { authorizationCode: bankResponse.authorizationCode },
          );

          // AUTHORIZED → CAPTURED (auto-capture)
          await this.transactionsService.transition(
            transaction.id,
            TransactionStatus.AUTHORIZED,
            TransactionStatus.CAPTURED,
            { reason: 'Auto-captured after authorization' },
          );

          const totalDuration = Date.now() - paymentStartTime;
          this.metricsStore.record(true, totalDuration);

          this.logger.log({
            message: 'Payment captured successfully',
            correlationId,
            transactionId: transaction.id,
            authorizationCode: bankResponse.authorizationCode,
            totalDurationMs: totalDuration,
          });

          return this.transactionsService.findById(transaction.id);
        }

        const error = bankResponse.error!;
        lastError = error;

        if (!isRetryableError(error)) {
          this.logger.warn({
            message: 'Non-retryable bank error — failing immediately',
            correlationId,
            transactionId: transaction.id,
            error,
            attempt: attempt + 1,
          });
          break; // Exit loop — currentStatus is PROCESSING, proceed to FAILED below
        }

        if (attempt < MAX_RETRY_ATTEMPTS) {
          const delay = calculateBackoffDelay(attempt);

          this.logger.warn({
            message: 'Retryable bank error — scheduling retry',
            correlationId,
            transactionId: transaction.id,
            error,
            attempt: attempt + 1,
            retryDelayMs: delay,
          });

          await this.transactionsService.transition(
            transaction.id,
            currentStatus,
            TransactionStatus.RETRYING,
            {
              reason: `Retryable error: ${error}`,
              metadata: { attempt: attempt + 1, retryDelayMs: delay },
            },
          );
          currentStatus = TransactionStatus.RETRYING;

          await sleep(delay);

          // RETRYING → PROCESSING
          await this.transactionsService.transition(
            transaction.id,
            TransactionStatus.RETRYING,
            TransactionStatus.PROCESSING,
            { reason: `Retry attempt ${attempt + 2} of ${MAX_RETRY_ATTEMPTS + 1}` },
          );
          currentStatus = TransactionStatus.PROCESSING;
        } else {
          this.logger.warn({
            message: 'All retry attempts exhausted',
            correlationId,
            transactionId: transaction.id,
            error,
            totalAttempts: attempt + 1,
          });
        }

        attempt++;
      } catch (err) {
        this.logger.error({
          message: 'Unexpected error during bank API call',
          correlationId,
          transactionId: transaction.id,
          attempt: attempt + 1,
          error: err.message,
        });
        lastError = BankError.NETWORK_TIMEOUT;
        attempt++;
      }
    }

    await this.transactionsService.transition(
      transaction.id,
      currentStatus,
      TransactionStatus.FAILED,
      {
        reason: lastError || 'Unknown error after all attempts',
        metadata: { totalAttempts: attempt },
      },
    );

    const totalDuration = Date.now() - paymentStartTime;
    this.metricsStore.record(false, totalDuration);

    this.logger.error({
      message: 'Payment failed after all attempts',
      correlationId,
      transactionId: transaction.id,
      error: lastError,
      totalAttempts: attempt,
      totalDurationMs: totalDuration,
    });

    return this.transactionsService.findById(transaction.id);
  }

  async getMyTransactions(userId: string) {
    return this.transactionsService.findByUser(userId);
  }

  async getTransactionById(userId: string, transactionId: string) {
    const tx = await this.transactionsService.findById(transactionId);
    if (!tx || tx.userId !== userId) return null;
    return tx;
  }
}
