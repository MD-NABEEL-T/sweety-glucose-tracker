const ApiError = require('../utils/apiError');
const { isValidDateString, getTodayDateString } = require('../utils/dateUtils');

const validateReportDateQuery = (query = {}) => {
  if (query.date === undefined || query.date === null || String(query.date).trim() === '') {
    return getTodayDateString();
  }

  const dateStr = String(query.date).trim();
  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Please provide a valid date in YYYY-MM-DD format.', {
      code: 'VALIDATION_ERROR',
      details: { date: 'Please provide a valid date in YYYY-MM-DD format.' },
    });
  }

  return dateStr;
};

module.exports = { validateReportDateQuery };
