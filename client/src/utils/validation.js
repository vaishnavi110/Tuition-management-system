/**
 * Shared client-side authentication & form validation helpers.
 * Mirrors backend rules in server/src/controllers/authController.js.
 */

export const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
};

export const isValidPhoneNumber = (phoneNumber) => {
  if (!phoneNumber || typeof phoneNumber !== 'string') return false;
  const cleaned = phoneNumber.replace(/[\s\-()]/g, '');
  return /^(\+91|0)?[6-9]\d{9}$/.test(cleaned);
};

export const validateIdentifier = (identifier) => {
  const clean = typeof identifier === 'string' ? identifier.trim() : '';
  if (!clean) {
    return { valid: false, error: 'Email address or mobile number is required.' };
  }
  if (clean.includes('@')) {
    if (!isValidEmail(clean)) {
      return { valid: false, error: 'Please enter a valid email address (e.g. name@gmail.com).' };
    }
    return { valid: true, type: 'email', value: clean.toLowerCase() };
  }
  if (!isValidPhoneNumber(clean)) {
    return {
      valid: false,
      error: 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9 (e.g. 9876543210).'
    };
  }
  return { valid: true, type: 'phone', value: clean };
};

export const validatePassword = (password, label = 'Password') => {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: `${label} is required.` };
  }
  if (password.length < 6) {
    return { valid: false, error: `${label} must be at least 6 characters long.` };
  }
  return { valid: true };
};

export const validateOtpCode = (otp) => {
  const clean = typeof otp === 'string' ? otp.trim() : '';
  if (!/^\d{6}$/.test(clean)) {
    return { valid: false, error: 'Please enter the 6-digit verification code sent to your email.' };
  }
  return { valid: true, value: clean };
};
