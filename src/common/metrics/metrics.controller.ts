import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { MetricsStore } from './metrics.store';
import { TransactionsService } from '../../transactions/transactions.service';

/**
 * MetricsController
 *
 * Exposes GET /metrics — a public endpoint for system observability.
 * Returns live stats: transaction counts, success rate, avg response time.
 * This endpoint is intentionally public (no JWT) for ops/monitoring tools.
 */
@ApiTags('Observability')
@Controller('metrics')
export class MetricsController {
  constructor(
    private metricsStore: MetricsStore,
    private transactionsService: TransactionsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get system metrics (total transactions, success rate, avg response time)' })
  @ApiResponse({ status: 200, description: 'Current system metrics snapshot' })
  async getMetrics() {
    // Combine in-memory metrics with live DB counts for accuracy
    const [memMetrics, dbStats] = await Promise.all([
      this.metricsStore.getSnapshot(),
      this.transactionsService.getStats(),
    ]);

    return {
      ...memMetrics,
      // DB is source of truth for final totals
      totalTransactions: dbStats.total,
      successfulTransactions: dbStats.successful,
      failedTransactions: dbStats.total - dbStats.successful,
      successRate:
        dbStats.total > 0
          ? `${((dbStats.successful / dbStats.total) * 100).toFixed(2)}%`
          : '0.00%',
    };
  }
}
