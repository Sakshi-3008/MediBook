import mongoose from 'mongoose';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{7,20}$/;

export function createHttpError(status, message) {
  return Object.assign(new Error(message), { status });
}

export function requireValidObjectId(id, label = 'resource') {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, `Invalid ${label} ID`);
  }
}

export function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateEmail(value) {
  const email = normalizeString(value).toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    throw createHttpError(400, 'Enter a valid email address');
  }
  return email;
}

export function validateName(value) {
  const name = normalizeString(value);
  if (name.length < 2 || name.length > 100) {
    throw createHttpError(400, 'Name must be between 2 and 100 characters');
  }
  return name;
}

export function validatePhone(value, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw createHttpError(400, 'Phone number is required');
    return '';
  }
  if (typeof value !== 'string') {
    throw createHttpError(400, 'Enter a valid phone number');
  }
  const phone = value.trim();
  if (!phone) {
    if (required) throw createHttpError(400, 'Phone number is required');
    return '';
  }
  const digitCount = (phone.match(/\d/g) || []).length;
  if (!PHONE_RE.test(phone) || digitCount < 7 || digitCount > 15) {
    throw createHttpError(400, 'Enter a valid phone number (7–15 digits)');
  }
  return phone;
}
