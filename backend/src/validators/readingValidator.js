const ApiError = require('../utils/apiError');
const {
  GLUCOSE_MIN,
  GLUCOSE_MAX,
  normalizeSlotKey,
} = require('../constants/readingConstants');
const {
  isValidDateString,
  isFutureDate,
} = require('../utils/dateUtils');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTEGER_STRING_REGEX = /^-?\d+$/;

const validateReadingId = (id) => {
  if (typeof id !== 'string' || !UUID_REGEX.test(id)) {
    throw new ApiError(400, 'Invalid reading ID.', { code: 'INVALID_ID' });
  }
  return id;
};

const validateGlucoseValue = (rawValue) => {
  if (
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === 'string' && rawValue.trim() === '')
  ) {
    return { error: 'Please enter a glucose value.' };
  }

  let numericValue;
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!INTEGER_STRING_REGEX.test(trimmed)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = Number(trimmed);
    if (!Number.isSafeInteger(numericValue)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
  } else {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (numericValue < GLUCOSE_MIN || numericValue > GLUCOSE_MAX) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  return { value: numericValue };
};

const validateReadingInput = (body = {}) => {
  const details = {};

  const rawDate = typeof body.date === 'string' ? body.date.trim() : '';
  if (!rawDate) {
    details.date = 'Please select a date.';
  } else if (!isValidDateString(rawDate)) {
    details.date = 'Please provide a valid date in YYYY-MM-DD format.';
  } else if (isFutureDate(rawDate)) {
    details.date = 'Date cannot be in the future.';
  }

  const normalizedSlot = normalizeSlotKey(body.slot);
  if (!normalizedSlot) {
    details.slot = 'Please select a valid time slot.';
  }

  const valueResult = validateGlucoseValue(body.value);
  if (valueResult.error) {
    details.value = valueResult.error;
  }

  if (Object.keys(details).length > 0) {
    const firstMessage = details.value || details.date || details.slot;
    throw new ApiError(400, firstMessage, { code: 'VALIDATION_ERROR', details });
  }

  return {
    date: rawDate,
    slot: normalizedSlot,
    value: valueResult.value,
  };
};

const validateListQuery = (query = {}) => {
  const result = {};

  if (query.date !== undefined && query.date !== '') {
    const dateStr = String(query.date).trim();
    if (!isValidDateString(dateStr)) {
      throw new ApiError(400, 'Please provide a valid date in YYYY-MM-DD format.', {
        code: 'VALIDATION_ERROR',
        details: { date: 'Please provide a valid date in YYYY-MM-DD format.' },
      });
    }
    result.date = dateStr;
  }

  if (query.startDate !== undefined && query.startDate !== '') {
    const startStr = String(query.startDate).trim();
    if (!isValidDateString(startStr)) {
      throw new ApiError(400, 'Please provide a valid startDate in YYYY-MM-DD format.', {
        code: 'VALIDATION_ERROR',
        details: { startDate: 'Please provide a valid startDate in YYYY-MM-DD format.' },
      });
    }
    result.startDate = startStr;
  }

  if (query.endDate !== undefined && query.endDate !== '') {
    const endStr = String(query.endDate).trim();
    if (!isValidDateString(endStr)) {
      throw new ApiError(400, 'Please provide a valid endDate in YYYY-MM-DD format.', {
        code: 'VALIDATION_ERROR',
        details: { endDate: 'Please provide a valid endDate in YYYY-MM-DD format.' },
      });
    }
    result.endDate = endStr;
  }

  if (result.startDate && result.endDate && result.startDate > result.endDate) {
    throw new ApiError(400, 'startDate cannot be after endDate.', {
      code: 'VALIDATION_ERROR',
      details: { startDate: 'startDate cannot be after endDate.' },
    });
  }

  if (query.slot !== undefined && query.slot !== '') {
    const normalizedSlot = normalizeSlotKey(String(query.slot));
    if (!normalizedSlot) {
      throw new ApiError(400, 'Invalid time slot filter.', {
        code: 'VALIDATION_ERROR',
        details: { slot: 'Invalid time slot filter.' },
      });
    }
    result.slot = normalizedSlot;
  }

  if (query.page !== undefined || query.limit !== undefined) {
    const page = query.page !== undefined ? Number.parseInt(query.page, 10) : 1;
    const limit = query.limit !== undefined ? Number.parseInt(query.limit, 10) : 20;

    if (!Number.isFinite(page) || page < 1) {
      throw new ApiError(400, 'page must be a positive integer.', {
        code: 'VALIDATION_ERROR',
        details: { page: 'page must be a positive integer.' },
      });
    }
    if (!Number.isFinite(limit) || limit < 1 || limit > 100) {
      throw new ApiError(400, 'limit must be between 1 and 100.', {
        code: 'VALIDATION_ERROR',
        details: { limit: 'limit must be between 1 and 100.' },
      });
    }
    result.page = page;
    result.limit = limit;
  }

  return result;
};

module.exports = {
  validateReadingId,
  validateGlucoseValue,
  validateReadingInput,
  validateListQuery,
};
