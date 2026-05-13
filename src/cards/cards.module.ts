import { Module } from '@nestjs/common';
import { CardsService } from './cards.service';
import { CardsController } from './cards.controller';
import { TokensModule } from '../tokens/tokens.module';

@Module({
  imports: [TokensModule],
  providers: [CardsService],
  controllers: [CardsController],
  exports: [CardsService], // Exported for PaymentsModule to use validateCardOwnership
})
export class CardsModule {}
