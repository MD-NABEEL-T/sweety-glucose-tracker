const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

dotenv.config();

const prisma = new PrismaClient();

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.app',
  password: process.env.DEMO_USER_PASSWORD || 'Demo@12345',
};

const formatDateUTC = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateOnlyToUTC = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

const getLocalTodayUTC = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const addDaysUTC = (date, days) => {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
};

/**
 * Generates deterministic, realistic glucose tracking entries across
 * the previous calendar month and current month-to-date.
 * Note: values are purely illustrative sample tracking data.
 */
const buildSampleReadings = (userId) => {
  const today = getLocalTodayUTC();
  const currentYear = today.getUTCFullYear();
  const currentMonth = today.getUTCMonth();

  // Start from the 1st of the previous month
  const prevMonthStart = new Date(Date.UTC(currentYear, currentMonth - 1, 1));
  const readings = [];

  const cursor = new Date(prevMonthStart.getTime());
  let dayIndex = 0;

  while (cursor <= today) {
    const dateStr = formatDateUTC(cursor);
    const isToday = cursor.getTime() === today.getTime();
    const isYesterday = cursor.getTime() === addDaysUTC(today, -1).getTime();

    // Gentle deterministic variation so reports show meaningful highs, lows, and averages
    const wave = (dayIndex % 7) - 3;
    const micro = (dayIndex * 5) % 13;

    const slotEntries = [
      { slot: 'MORNING_FASTING', value: 94 + wave * 3 + (micro % 8) },
      { slot: 'AFTER_BREAKFAST', value: 132 + wave * 4 + (micro % 11) },
      { slot: 'AFTER_LUNCH', value: 138 + wave * 5 + (micro % 10) },
      { slot: 'AFTER_DINNER', value: 126 + wave * 4 + (micro % 9) },
    ];

    if (isToday) {
      // Leave 2 slots open today so reviewers can test adding readings right away (2/4)
      slotEntries.slice(0, 2).forEach((entry) => {
        readings.push({
          userId,
          date: parseDateOnlyToUTC(dateStr),
          slot: entry.slot,
          value: entry.value,
        });
      });
    } else if (isYesterday || dayIndex % 5 !== 0) {
      // Include full 4-reading days and occasional 3-reading days
      const count = dayIndex % 6 === 2 ? 3 : 4;
      slotEntries.slice(0, count).forEach((entry) => {
        readings.push({
          userId,
          date: parseDateOnlyToUTC(dateStr),
          slot: entry.slot,
          value: entry.value,
        });
      });
    } else {
      // Occasional lighter days for realistic history
      [slotEntries[0], slotEntries[3]].forEach((entry) => {
        readings.push({
          userId,
          date: parseDateOnlyToUTC(dateStr),
          slot: entry.slot,
          value: entry.value,
        });
      });
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
    dayIndex += 1;
  }

  return readings;
};

const seed = async () => {
  console.log('Seeding Sweety database...');
  const saltRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
  const passwordHash = await bcrypt.hash(DEMO_USER.password, saltRounds);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: {
      name: DEMO_USER.name,
      passwordHash,
    },
    create: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash,
    },
  });

  const sampleReadings = buildSampleReadings(user.id);

  // Use skipDuplicates so re-running the seed script is safe and idempotent
  const result = await prisma.reading.createMany({
    data: sampleReadings,
    skipDuplicates: true,
  });

  console.log(
    `Seed complete. Demo user: ${DEMO_USER.email} | New readings inserted: ${result.count} (total generated: ${sampleReadings.length})`
  );
};

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
