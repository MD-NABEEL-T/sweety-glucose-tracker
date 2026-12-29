const prisma = require('../config/prisma');
const ApiError = require('../utils/apiError');
const {
  MAX_READINGS_PER_DAY,
  getSlotMeta,
  getDuplicateSlotMessage,
} = require('../constants/readingConstants');
const {
  parseDateOnlyToUTC,
  formatDateOnlyFromDB,
} = require('../utils/dateUtils');

const serializeReading = (reading) => {
  const meta = getSlotMeta(reading.slot);
  return {
    id: reading.id,
    userId: reading.userId,
    date: formatDateOnlyFromDB(reading.date),
    slot: reading.slot,
    slotLabel: meta ? meta.label : reading.slot,
    slotOrder: meta ? meta.order : 99,
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
};

const sortByDateAndSlot = (readings, dateDirection = 'desc') => {
  return [...readings].sort((a, b) => {
    if (a.date !== b.date) {
      return dateDirection === 'asc'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date);
    }
    return a.slotOrder - b.slotOrder;
  });
};

const acquireUserDateLock = async (tx, userId, dateStr) => {
  const lockKey = `${userId}:${dateStr}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
};

const createReading = async (userId, { date, slot, value }) => {
  const dateObj = parseDateOnlyToUTC(date);

  try {
    const created = await prisma.$transaction(async (tx) => {
      // Serialize concurrent mutations for the same user and calendar date
      await acquireUserDateLock(tx, userId, date);

      // Check daily cap BEFORE duplicate slot so adding a 5th reading on a full day
      // always returns the clear daily-limit message.
      const dailyCount = await tx.reading.count({
        where: {
          userId,
          date: dateObj,
        },
      });

      if (dailyCount >= MAX_READINGS_PER_DAY) {
        throw new ApiError(400, 'You can add only 4 readings per day.', {
          code: 'DAILY_LIMIT_EXCEEDED',
          details: { date: 'You can add only 4 readings per day.' },
        });
      }

      const duplicate = await tx.reading.findFirst({
        where: {
          userId,
          date: dateObj,
          slot,
        },
        select: { id: true },
      });

      if (duplicate) {
        const message = getDuplicateSlotMessage(slot);
        throw new ApiError(409, message, {
          code: 'DUPLICATE_SLOT',
          details: { slot: message },
        });
      }

      return tx.reading.create({
        data: {
          userId,
          date: dateObj,
          slot,
          value,
        },
      });
    });

    return serializeReading(created);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err && err.code === 'P2002') {
      const message = getDuplicateSlotMessage(slot);
      throw new ApiError(409, message, {
        code: 'DUPLICATE_SLOT',
        details: { slot: message },
      });
    }
    throw err;
  }
};

const listReadings = async (userId, filters = {}) => {
  const where = { userId };

  if (filters.date) {
    where.date = parseDateOnlyToUTC(filters.date);
  } else if (filters.startDate || filters.endDate) {
    where.date = {};
    if (filters.startDate) {
      where.date.gte = parseDateOnlyToUTC(filters.startDate);
    }
    if (filters.endDate) {
      where.date.lte = parseDateOnlyToUTC(filters.endDate);
    }
  }

  if (filters.slot) {
    where.slot = filters.slot;
  }

  if (filters.page && filters.limit) {
    const skip = (filters.page - 1) * filters.limit;
    const [total, records] = await Promise.all([
      prisma.reading.count({ where }),
      prisma.reading.findMany({
        where,
        orderBy: [{ date: 'desc' }, { slot: 'asc' }],
        skip,
        take: filters.limit,
      }),
    ]);

    const readings = sortByDateAndSlot(records.map(serializeReading), 'desc');
    return {
      readings,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit) || 0,
      },
    };
  }

  const records = await prisma.reading.findMany({
    where,
    orderBy: [{ date: 'desc' }, { slot: 'asc' }],
  });

  const readings = sortByDateAndSlot(records.map(serializeReading), 'desc');
  return { readings };
};

const getReadingById = async (userId, readingId) => {
  const reading = await prisma.reading.findFirst({
    where: {
      id: readingId,
      userId,
    },
  });

  if (!reading) {
    throw new ApiError(404, 'Reading not found.', { code: 'READING_NOT_FOUND' });
  }

  return serializeReading(reading);
};

const updateReading = async (userId, readingId, { date, slot, value }) => {
  const targetDateObj = parseDateOnlyToUTC(date);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.reading.findFirst({
        where: {
          id: readingId,
          userId,
        },
      });

      if (!existing) {
        throw new ApiError(404, 'Reading not found.', { code: 'READING_NOT_FOUND' });
      }

      // Lock target date to prevent concurrent edits/creates exceeding 4 readings/day
      await acquireUserDateLock(tx, userId, date);

      // Exclude the reading being edited from the daily limit count
      const otherCountOnTargetDate = await tx.reading.count({
        where: {
          userId,
          date: targetDateObj,
          NOT: { id: readingId },
        },
      });

      if (otherCountOnTargetDate >= MAX_READINGS_PER_DAY) {
        throw new ApiError(400, 'You can add only 4 readings per day.', {
          code: 'DAILY_LIMIT_EXCEEDED',
          details: { date: 'You can add only 4 readings per day.' },
        });
      }

      // Check for duplicate slot on target date excluding this reading
      const duplicate = await tx.reading.findFirst({
        where: {
          userId,
          date: targetDateObj,
          slot,
          NOT: { id: readingId },
        },
        select: { id: true },
      });

      if (duplicate) {
        const message = getDuplicateSlotMessage(slot);
        throw new ApiError(409, message, {
          code: 'DUPLICATE_SLOT',
          details: { slot: message },
        });
      }

      return tx.reading.update({
        where: { id: readingId },
        data: {
          date: targetDateObj,
          slot,
          value,
        },
      });
    });

    return serializeReading(updated);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err && err.code === 'P2002') {
      const message = getDuplicateSlotMessage(slot);
      throw new ApiError(409, message, {
        code: 'DUPLICATE_SLOT',
        details: { slot: message },
      });
    }
    throw err;
  }
};

const deleteReading = async (userId, readingId) => {
  const existing = await prisma.reading.findFirst({
    where: {
      id: readingId,
      userId,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new ApiError(404, 'Reading not found.', { code: 'READING_NOT_FOUND' });
  }

  await prisma.reading.delete({
    where: { id: readingId },
  });

  return { id: readingId };
};

module.exports = {
  serializeReading,
  sortByDateAndSlot,
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
