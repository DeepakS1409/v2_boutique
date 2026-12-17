export interface MobileValidationResult {
  valid: boolean;
  normalized: string;
  digits10: string;
  error?: string;
}

/**
 * Validates and normalizes Indian mobile numbers.
 * Accepts 10-digit numbers (starting with 6-9) or optional +91 / 91 prefix.
 */
export function validateIndianMobile(rawInput: string): MobileValidationResult {
  const cleaned = rawInput.replace(/[\s\-()]/g, '').trim();

  if (!cleaned) {
    return {
      valid: false,
      normalized: '',
      digits10: '',
      error: 'Please enter your mobile number.',
    };
  }

  let digits10 = cleaned;
  if (cleaned.startsWith('+91')) {
    digits10 = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    digits10 = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    digits10 = cleaned.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits10)) {
    return {
      valid: false,
      normalized: '',
      digits10: '',
      error: 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +91 9876543210).',
    };
  }

  return {
    valid: true,
    normalized: `+91${digits10}`,
    digits10,
  };
}

/**
 * Maps a normalized Indian mobile number (+91XXXXXXXXXX) to an internal
 * identifier for Supabase Auth password hashing without requiring user email.
 */
export function mobileToAuthIdentifier(digits10: string): string {
  return `91${digits10}@mobile.v2boutique.local`;
}
