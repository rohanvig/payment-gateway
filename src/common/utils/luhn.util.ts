/**
 * Luhn Algorithm Validator
 *
 * The Luhn algorithm is the industry-standard checksum formula used to validate
 * credit card numbers (PAN - Primary Account Number). It detects accidental
 * single-digit errors and transpositions.
 *
 * How it works:
 * 1. From the rightmost digit (check digit), move left.
 * 2. Double every second digit. If doubling gives > 9, subtract 9.
 * 3. Sum all digits.
 * 4. If the total modulo 10 is 0, the card number is valid.
 *
 * @param cardNumber - Raw card number string (spaces/dashes allowed)
 * @returns boolean - true if valid, false if not
 */
export function validateLuhn(cardNumber: string): boolean {
  // Sanitize: remove spaces and dashes
  const sanitized = cardNumber.replace(/[\s-]/g, '');

  // Must be numeric only
  if (!/^\d+$/.test(sanitized)) return false;

  // Must be between 13 and 19 digits (standard card length)
  if (sanitized.length < 13 || sanitized.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;

  // Traverse from right to left
  for (let i = sanitized.length - 1; i >= 0; i--) {
    let digit = parseInt(sanitized[i], 10);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Detects the card brand/network from the PAN prefix.
 * Returns a best-effort guess based on the standard BIN ranges.
 */
export function detectCardBrand(cardNumber: string): string {
  const sanitized = cardNumber.replace(/[\s-]/g, '');

  if (/^4/.test(sanitized)) return 'Visa';
  if (/^5[1-5]/.test(sanitized) || /^2[2-7]/.test(sanitized)) return 'Mastercard';
  if (/^3[47]/.test(sanitized)) return 'Amex';
  if (/^6(?:011|5)/.test(sanitized)) return 'Discover';

  return 'Unknown';
}
