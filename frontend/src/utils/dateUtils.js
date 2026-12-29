const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string') return false;
  const match = DATE_REGEX.exec(dateStr.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
};

export const isFutureDate = (dateStr) => {
  return dateStr > getTodayDateString();
};

export const shiftDateString = (dateStr, deltaDays) => {
  if (!isValidDateString(dateStr)) return getTodayDateString();
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatDisplayDate = (dateStr, { includeWeekday = false, short = false } = {}) => {
  if (!isValidDateString(dateStr)) return dateStr || '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const monthName = short ? SHORT_MONTH_NAMES[month - 1] : MONTH_NAMES[month - 1];
  const base = `${monthName} ${day}, ${year}`;
  if (!includeWeekday) return base;
  return `${WEEKDAY_NAMES[utc.getUTCDay()]}, ${base}`;
};

export const formatShortChartDate = (dateStr) => {
  if (!isValidDateString(dateStr)) return dateStr || '';
  const [, month, day] = dateStr.split('-').map(Number);
  return `${SHORT_MONTH_NAMES[month - 1]} ${day}`;
};

export const formatMonthYear = (dateStr) => {
  if (!isValidDateString(dateStr)) return '';
  const [year, month] = dateStr.split('-').map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
};

export const formatDateRange = (startDate, endDate) => {
  if (!startDate || !endDate) return '';
  if (startDate === endDate) return formatDisplayDate(startDate);
  return `${formatDisplayDate(startDate, { short: true })} – ${formatDisplayDate(endDate, { short: true })}`;
};

export const formatAverage = (avg) => {
  if (avg === null || avg === undefined || Number.isNaN(Number(avg))) return '—';
  return Number(avg).toFixed(1);
};
