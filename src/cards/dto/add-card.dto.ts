import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
  Length,
  Matches,
  IsNumberString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddCardDto {
  /**
   * The full card number (PAN).
   * SECURITY: This value is validated and tokenized — it is NEVER stored in the database.
   */
  @ApiProperty({
    example: '4111111111111111',
    description: 'Full card number (PAN). Validated via Luhn algorithm. Never stored.',
  })
  @IsNumberString()
  @Length(13, 19, { message: 'Card number must be between 13 and 19 digits' })
  cardNumber: string;

  @ApiProperty({ example: 'John Doe', description: 'Name as it appears on the card' })
  @IsString()
  @IsNotEmpty()
  cardholderName: string;

  @ApiProperty({ example: 12, description: 'Expiry month (1-12)' })
  @IsInt()
  @Min(1)
  @Max(12)
  expiryMonth: number;

  @ApiProperty({ example: 2027, description: 'Expiry year (4-digit)' })
  @IsInt()
  @Min(new Date().getFullYear())
  @Max(new Date().getFullYear() + 20)
  expiryYear: number;

  @ApiProperty({ example: '123', description: 'Card CVV (3 or 4 digits). Never stored.' })
  @IsString()
  @Matches(/^\d{3,4}$/, { message: 'CVV must be 3 or 4 digits' })
  cvv: string;
}
