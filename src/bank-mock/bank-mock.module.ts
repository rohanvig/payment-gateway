import { Module } from '@nestjs/common';
import { BankMockService } from './bank-mock.service';

@Module({
  providers: [BankMockService]
})
export class BankMockModule { }
