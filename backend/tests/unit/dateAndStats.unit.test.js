const {
  isValidDateString,
  parseDateOnlyToUTC,
  formatDateOnlyFromDB,
  getMonthStartDateString,
  getPreviousMonthRange,
  isFutureDate,
} = require('../../src/utils/dateUtils');
const { calculateStats, buildDailyTrend } = require('../../src/services/reportService');
const { validateGlucoseValue } = require('../../src/validators/readingValidator');

describe('Date utilities (timezone-safe YYYY-MM-DD handling)', () => {
  test('validates real calendar dates and rejects invalid ones', () => {
    expect(isValidDateString('2026-02-28')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('2026-04-31')).toBe(false);
    expect(isValidDateString('29-12-2026')).toBe(false);
    expect(isValidDateString('')).toBe(false);
  });

  test('round-trips YYYY-MM-DD through UTC Date without shifting', () => {
    const dates = ['2026-01-01', '2026-06-15', '2026-12-31', '2024-02-29'];
    for (const dateStr of dates) {
      const utcDate = parseDateOnlyToUTC(dateStr);
      expect(formatDateOnlyFromDB(utcDate)).toBe(dateStr);
    }
  });

  test('computes month start date correctly', () => {
    expect(getMonthStartDateString('2026-12-29')).toBe('2026-12-01');
    expect(getMonthStartDateString('2026-01-05')).toBe('2026-01-01');
  });

  test('computes previous month range across year boundary and leap years', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
      year: 2025,
      month: 12,
    });
    expect(getPreviousMonthRange('2024-03-10')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
      year: 2024,
      month: 2,
    });
    expect(getPreviousMonthRange('2026-03-10')).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
      year: 2026,
      month: 2,
    });
    expect(getPreviousMonthRange('2026-05-20')).toEqual({
      startDate: '2026-04-01',
      endDate: '2026-04-30',
      year: 2026,
      month: 4,
    });
  });

  test('detects future dates using calendar comparison', () => {
    expect(isFutureDate('2026-12-30', '2026-12-29')).toBe(true);
    expect(isFutureDate('2026-12-29', '2026-12-29')).toBe(false);
    expect(isFutureDate('2026-12-28', '2026-12-29')).toBe(false);
  });
});

describe('Glucose value validation', () => {
  test('accepts boundary whole numbers 40 and 600', () => {
    expect(validateGlucoseValue(40)).toEqual({ value: 40 });
    expect(validateGlucoseValue(600)).toEqual({ value: 600 });
    expect(validateGlucoseValue('120')).toEqual({ value: 120 });
  });

  test('returns exact required message for missing value', () => {
    expect(validateGlucoseValue(undefined)).toEqual({ error: 'Please enter a glucose value.' });
    expect(validateGlucoseValue(null)).toEqual({ error: 'Please enter a glucose value.' });
    expect(validateGlucoseValue('')).toEqual({ error: 'Please enter a glucose value.' });
    expect(validateGlucoseValue('   ')).toEqual({ error: 'Please enter a glucose value.' });
  });

  test('returns exact required message for out-of-range and decimal values', () => {
    const expected = { error: 'Value must be between 40 and 600 mg/dl.' };
    expect(validateGlucoseValue(39)).toEqual(expected);
    expect(validateGlucoseValue(601)).toEqual(expected);
    expect(validateGlucoseValue(105.5)).toEqual(expected);
    expect(validateGlucoseValue('105.5')).toEqual(expected);
    expect(validateGlucoseValue('105.0')).toEqual(expected);
    expect(validateGlucoseValue('abc')).toEqual(expected);
    expect(validateGlucoseValue(NaN)).toEqual(expected);
    expect(validateGlucoseValue(true)).toEqual(expected);
  });
});

describe('Report calculations', () => {
  test('returns empty stats when no readings exist', () => {
    expect(calculateStats([])).toEqual({
      highest: null,
      lowest: null,
      average: null,
      total: 0,
    });
  });

  test('calculates highest, lowest, total, and average rounded to 1 decimal place', () => {
    const stats = calculateStats([
      { value: 100 },
      { value: 115 },
      { value: 131 },
    ]);
    // (100 + 115 + 131) / 3 = 346 / 3 = 115.3333... -> 115.3
    expect(stats).toEqual({
      highest: 131,
      lowest: 100,
      average: 115.3,
      total: 3,
    });
  });

  test('groups readings by date for trend chart data', () => {
    const trend = buildDailyTrend([
      { date: '2026-12-02', value: 140 },
      { date: '2026-12-01', value: 100 },
      { date: '2026-12-01', value: 130 },
    ]);

    expect(trend).toEqual([
      { date: '2026-12-01', average: 115, highest: 130, lowest: 100, count: 2 },
      { date: '2026-12-02', average: 140, highest: 140, lowest: 140, count: 1 },
    ]);
  });
});
