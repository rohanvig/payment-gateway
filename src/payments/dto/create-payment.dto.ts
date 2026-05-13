import { IsString, IsNumber, IsPositive, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty({
    example: 'tok_a3f2c8d1e4b5f6a7',
    description: 'The card token obtained from POST /cards',
  })
  @IsString()
  @IsNotEmpty()
  cardToken: string;

  @ApiProperty({ example: 100.50, description: 'Payment amount (must be positive)' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number;

  @ApiProperty({ example: 'USD', description: 'ISO 4217 currency code' })
  @IsString()
  @IsNotEmpty()
  currency: string;

  @ApiPropertyOptional({
    example: 'order_xyz_123',
    description:
      'Unique idempotency key to prevent duplicate charges. Re-sending with the same key returns the original result.',
  })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
