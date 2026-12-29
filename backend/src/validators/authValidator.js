const ApiError = require('../utils/apiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateRegisterInput = (body = {}) => {
  const details = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    details.name = 'Please enter your name.';
  } else if (name.length < 2 || name.length > 120) {
    details.name = 'Name must be between 2 and 120 characters.';
  }

  if (!email) {
    details.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(email) || email.length > 255) {
    details.email = 'Please enter a valid email address.';
  }

  if (!password) {
    details.password = 'Please enter a password.';
  } else if (password.length < 8) {
    details.password = 'Password must be at least 8 characters long.';
  } else if (password.length > 128) {
    details.password = 'Password must not exceed 128 characters.';
  }

  if (Object.keys(details).length > 0) {
    const firstMessage = Object.values(details)[0];
    throw new ApiError(400, firstMessage, { code: 'VALIDATION_ERROR', details });
  }

  return { name, email, password };
};

const validateLoginInput = (body = {}) => {
  const details = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    details.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(email)) {
    details.email = 'Please enter a valid email address.';
  }

  if (!password) {
    details.password = 'Please enter your password.';
  }

  if (Object.keys(details).length > 0) {
    const firstMessage = Object.values(details)[0];
    throw new ApiError(400, firstMessage, { code: 'VALIDATION_ERROR', details });
  }

  return { email, password };
};

module.exports = {
  validateRegisterInput,
  validateLoginInput,
};
