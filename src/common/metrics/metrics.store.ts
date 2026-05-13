import { Injectable } from '@nestjs/common';

/**
 * MetricsStore
 *
 * An in-memory store for tracking real-time payment metrics.
 * In a production system, this would be backed by Redis or Prometheus.
 *
 * Tracks:
 * - Total requests processed
 * - Total successful payments (CAPTURED)
 * - Cumulative response time (for avg calculation)
 */
@Injectable()
export class MetricsStore {
  private totalRequests = 0;
  private successfulPayments = 0;
  private totalResponseTimeMs = 0;

  record(success: boolean, durationMs: number) {
    this.totalRequests++;
    if (success) this.successfulPayments++;
    this.totalResponseTimeMs += durationMs;
  }

  getSnapshot() {
    const successRate =
      this.totalRequests > 0
        ? ((this.successfulPayments / this.totalRequests) * 100).toFixed(2)
        : '0.00';

    const avgResponseTime =
      this.totalRequests > 0
        ? Math.round(this.totalResponseTimeMs / this.totalRequests)
        : 0;

    return {
      totalTransactions: this.totalRequests,
      successfulTransactions: this.successfulPayments,
      failedTransactions: this.totalRequests - this.successfulPayments,
      successRate: `${successRate}%`,
      averageResponseTimeMs: avgResponseTime,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
