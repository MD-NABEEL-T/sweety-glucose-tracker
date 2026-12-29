import { GLUCOSE_MIN, GLUCOSE_MAX } from '../constants/readings';
import { isValidDateString, isFutureDate } from './dateUtils';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INTEGER_REGEX = /^-?\d+$/;

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  const trimmedEmail = (email || '').trim();

  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter your password.';
  }

  return errors;
};

export const validateRegisterForm = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  const trimmedName = (name || '').trim();
  const trimmedEmail = (email || '').trim();

  if (!trimmedName) {
    errors.name = 'Please enter your name.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }

  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter a password.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
};

export const validateReadingForm = ({ date, slot, value }) => {
  const errors = {};

  if (!date || !date.trim()) {
    errors.date = 'Please select a date.';
  } else if (!isValidDateString(date)) {
    errors.date = 'Please provide a valid date in YYYY-MM-DD format.';
  } else if (isFutureDate(date)) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot) {
    errors.slot = 'Please select a time slot.';
  }

  const rawValue = value === null || value === undefined ? '' : String(value).trim();
  if (!rawValue) {
    errors.value = 'Please enter a glucose value.';
  } else if (!INTEGER_REGEX.test(rawValue)) {
    errors.value = 'Value must be between 40 and 600 mg/dl.';
  } else {
    const num = Number(rawValue);
    if (!Number.isInteger(num) || num < GLUCOSE_MIN || num > GLUCOSE_MAX) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
};
