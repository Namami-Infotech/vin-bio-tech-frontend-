export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export function countDigits(value) {
  return String(value || '').replace(/\D/g, '').length;
}

/**
 * Keeps only digits (0-9) up to maxLength.
 */
export function sanitizeDigits(value, maxLength = Infinity) {
  const digits = String(value || '').replace(/\D/g, '');
  return maxLength === Infinity ? digits : digits.slice(0, maxLength);
}

/**
 * Keeps only digits and at most one decimal point, capped at maxDecimals.
 */
export function sanitizeDecimal(value, maxDecimals = 2) {
  const cleaned = String(value || '').replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return parts[0];
  return `${parts[0]}.${parts.slice(1).join('').slice(0, maxDecimals)}`;
}

export function validateEmail(value, { required = false, label = 'Email' } = {}) {
  const v = String(value || '').trim();
  if (!v) return required ? `${label} is required` : null;
  if (v.length > 150) return `${label} must be at most 150 characters`;
  if (!EMAIL_REGEX.test(v)) return `Please enter a valid ${label.toLowerCase()}`;
  return null;
}

export function validatePhone(value, { required = false, label = 'Phone number' } = {}) {
  const v = String(value || '').trim();
  if (!v) return required ? `${label} is required` : null;
  if (!/^\d+$/.test(v)) return `${label} must contain only digits`;
  if (v.length !== 10) return `${label} must be exactly 10 digits`;
  return null;
}

export function validateGst(value, stateCode, { label = 'GSTIN' } = {}) {
  const v = String(value || '').trim().toUpperCase();
  if (!v) return null;
  const expectedCode = String(stateCode || '').trim().padStart(2, '0');
  if (v.length >= 2 && expectedCode && expectedCode !== '00' && v.slice(0, 2) !== expectedCode) {
    return `${label} state code (${v.slice(0, 2)}) does not match selected state code (${expectedCode})`;
  }
  if (!GST_REGEX.test(v)) {
    return `Invalid ${label} format (expected 15-character Indian GSTIN, e.g. 27AAACV1234F1Z5)`;
  }
  return null;
}

export function validatePan(value) {
  const v = String(value || '').trim().toUpperCase();
  if (!v) return null;
  if (!PAN_REGEX.test(v)) {
    return 'Invalid PAN format (expected 10 characters, e.g. AAACV1234F)';
  }
  return null;
}

export function validatePincode(value) {
  const v = String(value || '').trim();
  if (!v) return null;
  if (!PINCODE_REGEX.test(v)) {
    return 'Pincode must be a valid 6-digit Indian pincode';
  }
  return null;
}

export function validateIfsc(value) {
  const v = String(value || '').trim().toUpperCase();
  if (!v) return null;
  if (!IFSC_REGEX.test(v)) {
    return 'Invalid IFSC code (expected 11 characters, e.g. HDFC0000060)';
  }
  return null;
}

export function validateLength(value, label, { required = false, min = 0, max = Infinity } = {}) {
  const v = String(value || '').trim();
  if (!v) return required ? `${label} is required` : null;
  if (min > 0 && v.length < min) return `${label} must be at least ${min} characters`;
  if (v.length > max) return `${label} must be at most ${max} characters`;
  return null;
}

export function validateNumberRange(value, label, { required = false, min = -Infinity, max = Infinity, strictMin = false } = {}) {
  if (value === '' || value === null || value === undefined) {
    return required ? `${label} is required` : null;
  }
  const num = Number(value);
  if (Number.isNaN(num)) return `${label} must be a valid number`;
  if (strictMin ? num <= min : num < min) {
    return `${label} must be ${strictMin ? 'greater than' : 'at least'} ${min}`;
  }
  if (num > max) return `${label} must be at most ${max}`;
  return null;
}

/**
 * Returns the first non-null error string from a list of validation checks.
 */
export function firstError(...errors) {
  return errors.find(Boolean) || null;
}

export function inputErrorClass(error) {
  return error ? 'border-red-500 focus:border-red-500' : '';
}

export function hasErrors(errorMap) {
  return Object.values(errorMap).some(Boolean);
}

/**
 * Show an error immediately if the user typed something invalid,
 * or for empty required fields only after submit attempt.
 */
export function visibleFieldError(error, value, submitted) {
  if (!error) return null;
  const hasValue = value !== '' && value !== null && value !== undefined && String(value).trim() !== '';
  return submitted || hasValue ? error : null;
}
