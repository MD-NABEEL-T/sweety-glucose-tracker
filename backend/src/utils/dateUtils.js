const { env } = require('../config/env');

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string') return false;
  const match = DATE_REGEX.exec(dateStr.trim());
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  return (
    checkDate.getUTCFullYear() === year &&
    checkDate.getUTCMonth() === month - 1 &&
    checkDate.getUTCDate() === day
  );
};

/**
 * Converts a validated YYYY-MM-DD string to a UTC midnight Date object
 * for safe storage in PostgreSQL DATE columns without timezone shifts.
 */
const parseDateOnlyToUTC = (dateStr) => {
  const [year, month, day] = dateStr.trim().split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

/**
 * Converts a Prisma Date (for a PostgreSQL DATE column) back to YYYY-MM-DD.
 */
const formatDateOnlyFromDB = (dateValue) => {
  if (typeof dateValue === 'string' && DATE_REGEX.test(dateValue.trim())) {
    return dateValue.trim();
  }
  return new Date(dateValue).toISOString().slice(0, 10);
};

/**
 * Returns today's calendar date as YYYY-MM-DD in APP_TIMEZONE (if configured)
 * or the runtime's local timezone.
 */
const getTodayDateString = () => {
  const now = new Date();
  if (env.appTimezone) {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: env.appTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(now);
  }
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isFutureDate = (dateStr, todayStr = getTodayDateString()) => {
  return dateStr.trim() > todayStr;
};

const getMonthStartDateString = (dateStr) => {
  const [year, month] = dateStr.trim().split('-');
  return `${year}-${month}-01`;
};

const getPreviousMonthRange = (dateStr) => {
  const [year, month] = dateStr.trim().split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const mm = String(prevMonth).padStart(2, '0');
  const dd = String(lastDay).padStart(2, '0');

  return {
    startDate: `${prevYear}-${mm}-01`,
    endDate: `${prevYear}-${mm}-${dd}`,
    year: prevYear,
    month: prevMonth,
  };
};

module.exports = {
  isValidDateString,
  parseDateOnlyToUTC,
  formatDateOnlyFromDB,
  getTodayDateString,
  isFutureDate,
  getMonthStartDateString,
  getPreviousMonthRange,
};
