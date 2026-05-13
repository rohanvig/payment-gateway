import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { CardsModule } from '../cards/cards.module';
import { BankMockModule } from '../bank-mock/bank-mock.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    CardsModule,        // for validateCardOwnership
    BankMockModule,     // for authorizePayment
    TransactionsModule, // for state machine transitions
    CommonModule,       // for MetricsStore
  ],
  providers: [PaymentsService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
