const prisma = require('../config/prisma');
const {
  parseDateOnlyToUTC,
  getMonthStartDateString,
  getPreviousMonthRange,
} = require('../utils/dateUtils');
const { serializeReading, sortByDateAndSlot } = require('./readingService');

const roundToOneDecimal = (num) => Math.round(num * 10) / 10;

const calculateStats = (readings) => {
  if (!readings || readings.length === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      total: 0,
    };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let sum = 0;

  for (const reading of readings) {
    if (reading.value > highest) highest = reading.value;
    if (reading.value < lowest) lowest = reading.value;
    sum += reading.value;
  }

  return {
    highest,
    lowest,
    average: roundToOneDecimal(sum / readings.length),
    total: readings.length,
  };
};

const buildDailyTrend = (readings) => {
  const byDate = new Map();

  for (const reading of readings) {
    if (!byDate.has(reading.date)) {
      byDate.set(reading.date, []);
    }
    byDate.get(reading.date).push(reading.value);
  }

  const trend = [];
  for (const [date, values] of byDate.entries()) {
    const sum = values.reduce((acc, v) => acc + v, 0);
    trend.push({
      date,
      average: roundToOneDecimal(sum / values.length),
      highest: Math.max(...values),
      lowest: Math.min(...values),
      count: values.length,
    });
  }

  return trend.sort((a, b) => a.date.localeCompare(b.date));
};

const getDailyReport = async (userId, dateStr) => {
  const dateObj = parseDateOnlyToUTC(dateStr);

  const records = await prisma.reading.findMany({
    where: {
      userId,
      date: dateObj,
    },
  });

  const readings = sortByDateAndSlot(records.map(serializeReading), 'asc');
  const stats = calculateStats(readings);

  return {
    reportType: 'daily',
    date: dateStr,
    startDate: dateStr,
    endDate: dateStr,
    isEmpty: readings.length === 0,
    ...stats,
    readings,
  };
};

const getRangeReport = async (userId, { reportType, selectedDate, startDate, endDate }) => {
  const startObj = parseDateOnlyToUTC(startDate);
  const endObj = parseDateOnlyToUTC(endDate);

  const records = await prisma.reading.findMany({
    where: {
      userId,
      date: {
        gte: startObj,
        lte: endObj,
      },
    },
    orderBy: [{ date: 'asc' }, { slot: 'asc' }],
  });

  const readings = sortByDateAndSlot(records.map(serializeReading), 'asc');
  const stats = calculateStats(readings);
  const dailyTrend = buildDailyTrend(readings);

  return {
    reportType,
    date: selectedDate,
    startDate,
    endDate,
    isEmpty: readings.length === 0,
    ...stats,
    dailyTrend,
    readings,
  };
};

const getMonthToDateReport = async (userId, dateStr) => {
  const startDate = getMonthStartDateString(dateStr);
  return getRangeReport(userId, {
    reportType: 'month-to-date',
    selectedDate: dateStr,
    startDate,
    endDate: dateStr,
  });
};

const getPreviousMonthReport = async (userId, dateStr) => {
  const { startDate, endDate } = getPreviousMonthRange(dateStr);
  return getRangeReport(userId, {
    reportType: 'previous-month',
    selectedDate: dateStr,
    startDate,
    endDate,
  });
};

module.exports = {
  calculateStats,
  buildDailyTrend,
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
};
