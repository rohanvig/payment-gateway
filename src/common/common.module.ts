import { Module } from '@nestjs/common';
import { MetricsStore } from './metrics/metrics.store';
import { MetricsController } from './metrics/metrics.controller';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [TransactionsModule],
  controllers: [MetricsController],
  providers: [MetricsStore],
  exports: [MetricsStore],
})
export class CommonModule {}
