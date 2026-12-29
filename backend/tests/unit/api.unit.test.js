const crypto = require('crypto');
const request = require('supertest');

// In-memory store simulating PostgreSQL User & Reading tables with unique constraints
const db = {
  users: [],
  readings: [],
};

const resetDb = () => {
  db.users = [];
  db.readings = [];
};

const toDateKey = (value) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);

const pickFields = (obj, select) => {
  if (!select) return { ...obj };
  const picked = {};
  for (const [k, v] of Object.entries(select)) {
    if (v) picked[k] = obj[k];
  }
  return picked;
};

const matchesReadingWhere = (reading, where = {}) => {
  if (where.id && reading.id !== where.id) return false;
  if (where.userId && reading.userId !== where.userId) return false;
  if (where.slot && reading.slot !== where.slot) return false;

  if (where.NOT && where.NOT.id && reading.id === where.NOT.id) return false;

  if (where.date) {
    const rDate = toDateKey(reading.date);
    if (where.date instanceof Date || typeof where.date === 'string') {
      if (rDate !== toDateKey(where.date)) return false;
    } else if (typeof where.date === 'object') {
      if (where.date.gte && rDate < toDateKey(where.date.gte)) return false;
      if (where.date.lte && rDate > toDateKey(where.date.lte)) return false;
    }
  }
  return true;
};

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where, select }) => {
      const found = db.users.find((u) =>
        where.id ? u.id === where.id : u.email === where.email
      );
      return found ? pickFields(found, select) : null;
    }),
    create: jest.fn(async ({ data, select }) => {
      if (db.users.some((u) => u.email === data.email)) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
      const user = {
        id: crypto.randomUUID(),
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.users.push(user);
      return pickFields(user, select);
    }),
  },
  reading: {
    count: jest.fn(async ({ where }) => db.readings.filter((r) => matchesReadingWhere(r, where)).length),
    findFirst: jest.fn(async ({ where, select }) => {
      const found = db.readings.find((r) => matchesReadingWhere(r, where));
      return found ? pickFields(found, select) : null;
    }),
    findMany: jest.fn(async ({ where, skip = 0, take } = {}) => {
      let rows = db.readings.filter((r) => matchesReadingWhere(r, where));
      rows.sort((a, b) => toDateKey(b.date).localeCompare(toDateKey(a.date)));
      if (take !== undefined) {
        rows = rows.slice(skip, skip + take);
      }
      return rows.map((r) => ({ ...r }));
    }),
    create: jest.fn(async ({ data }) => {
      const dateKey = toDateKey(data.date);
      const dup = db.readings.some(
        (r) =>
          r.userId === data.userId &&
          toDateKey(r.date) === dateKey &&
          r.slot === data.slot
      );
      if (dup) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
      const reading = {
        id: crypto.randomUUID(),
        userId: data.userId,
        date: new Date(`${dateKey}T00:00:00.000Z`),
        slot: data.slot,
        value: data.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.readings.push(reading);
      return { ...reading };
    }),
    update: jest.fn(async ({ where, data }) => {
      const idx = db.readings.findIndex((r) => r.id === where.id);
      if (idx === -1) {
        const err = new Error('Record not found');
        err.code = 'P2025';
        throw err;
      }
      const updated = {
        ...db.readings[idx],
        date: data.date,
        slot: data.slot,
        value: data.value,
        updatedAt: new Date(),
      };
      db.readings[idx] = updated;
      return { ...updated };
    }),
    delete: jest.fn(async ({ where }) => {
      const idx = db.readings.findIndex((r) => r.id === where.id);
      if (idx === -1) {
        const err = new Error('Record not found');
        err.code = 'P2025';
        throw err;
      }
      const [removed] = db.readings.splice(idx, 1);
      return removed;
    }),
  },
  $executeRaw: jest.fn(async () => 1),
  $transaction: jest.fn(async (callback) => callback(mockPrisma)),
};

jest.mock('../../src/config/prisma', () => mockPrisma);

const app = require('../../src/app');
const { getTodayDateString } = require('../../src/utils/dateUtils');

const shiftDate = (dateStr, deltaDays) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
};

const registerAndGetToken = async (overrides = {}) => {
  const payload = {
    name: overrides.name || 'Test User',
    email: overrides.email || 'user@example.com',
    password: overrides.password || 'StrongPass123!',
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, token: res.body.token, user: res.body.user };
};

describe('Sweety API (unit test suite with mocked Prisma)', () => {
  beforeEach(() => {
    resetDb();
  });

  describe('Authentication', () => {
    test('registers a new user, hashes password, and never returns passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe('asha@example.com');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(db.users[0].passwordHash).not.toBe('Password123!');
      expect(db.users[0].passwordHash.startsWith('$2')).toBe(true);
    });

    test('rejects duplicate email registration with 409', async () => {
      await registerAndGetToken({ email: 'dup@example.com' });
      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    test('logs in successfully with valid credentials and returns profile via /me', async () => {
      await registerAndGetToken({ email: 'login@example.com', password: 'Password123!' });
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'Password123!',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTruthy();
      expect(loginRes.body.user.passwordHash).toBeUndefined();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('login@example.com');
      expect(meRes.body.user.passwordHash).toBeUndefined();
    });

    test('rejects incorrect password with 401', async () => {
      await registerAndGetToken({ email: 'wrongpw@example.com', password: 'Password123!' });
      const res = await request(app).post('/api/auth/login').send({
        email: 'wrongpw@example.com',
        password: 'IncorrectPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password.');
    });

    test('rejects unauthorized API access to protected endpoints', async () => {
      const readingsRes = await request(app).get('/api/readings');
      const reportsRes = await request(app).get('/api/reports/daily');
      const meRes = await request(app).get('/api/auth/me');
      const badTokenRes = await request(app)
        .get('/api/readings')
        .set('Authorization', 'Bearer not-a-real-jwt');

      expect(readingsRes.status).toBe(401);
      expect(reportsRes.status).toBe(401);
      expect(meRes.status).toBe(401);
      expect(badTokenRes.status).toBe(401);
    });
  });

  describe('Readings CRUD & mandatory validation', () => {
    const today = getTodayDateString();

    test('adds a valid reading and ignores any client-supplied userId', async () => {
      const { token, user } = await registerAndGetToken();
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          userId: crypto.randomUUID(),
          date: today,
          slot: 'MORNING_FASTING',
          value: 98,
        });

      expect(res.status).toBe(201);
      expect(res.body.reading.userId).toBe(user.id);
      expect(res.body.reading.date).toBe(today);
      expect(res.body.reading.slot).toBe('MORNING_FASTING');
      expect(res.body.reading.slotLabel).toBe('Morning (fasting)');
      expect(res.body.reading.value).toBe(98);
      // Verifies concurrency advisory lock was requested inside transaction
      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });

    test('rejects missing glucose value with exact error message', async () => {
      const { token } = await registerAndGetToken();
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: '' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Please enter a glucose value.');
    });

    test('rejects values below 40, above 600, and decimals with exact error message', async () => {
      const { token } = await registerAndGetToken();

      for (const badValue of [39, 601, 120.5, '120.5']) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: today, slot: 'MORNING_FASTING', value: badValue });

        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');
      }
    });

    test('rejects future dates with exact error message', async () => {
      const { token } = await registerAndGetToken();
      const tomorrow = shiftDate(today, 1);

      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: tomorrow, slot: 'MORNING_FASTING', value: 110 });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Date cannot be in the future.');
    });

    test('rejects duplicate slot on same date', async () => {
      const { token } = await registerAndGetToken();

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_BREAKFAST', value: 135 });

      const dupRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_BREAKFAST', value: 140 });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.message).toBe(
        'You already have an After breakfast reading for this date.'
      );
    });

    test('enforces maximum of four readings per day with exact error message', async () => {
      const { token } = await registerAndGetToken();
      const slots = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

      for (let i = 0; i < slots.length; i += 1) {
        const createRes = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: today, slot: slots[i], value: 100 + i * 10 });
        expect(createRes.status).toBe(201);
      }

      const fifthRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 120 });

      expect(fifthRes.status).toBe(400);
      expect(fifthRes.body.error.message).toBe('You can add only 4 readings per day.');
    });

    test('allows editing a reading on a full 4-reading day without counting itself', async () => {
      const { token } = await registerAndGetToken();
      const slots = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
      let firstId;

      for (let i = 0; i < slots.length; i += 1) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: today, slot: slots[i], value: 100 + i * 10 });
        if (i === 0) firstId = res.body.reading.id;
      }

      const editRes = await request(app)
        .put(`/api/readings/${firstId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 104 });

      expect(editRes.status).toBe(200);
      expect(editRes.body.reading.value).toBe(104);

      // Moving edit into an already-occupied slot must fail
      const dupEditRes = await request(app)
        .put(`/api/readings/${firstId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_LUNCH', value: 104 });

      expect(dupEditRes.status).toBe(409);
      expect(dupEditRes.body.error.message).toBe(
        'You already have an After lunch reading for this date.'
      );
    });

    test('deletes a reading and prevents another user from accessing it', async () => {
      const userA = await registerAndGetToken({ email: 'a@example.com' });
      const userB = await registerAndGetToken({ email: 'b@example.com' });

      const created = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 95 });

      const readingId = created.body.reading.id;

      // User B cannot view, edit, or delete User A's reading
      const getOther = await request(app)
        .get(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      const editOther = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 111 });
      const delOther = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.token}`);

      expect(getOther.status).toBe(404);
      expect(editOther.status).toBe(404);
      expect(delOther.status).toBe(404);

      // User A can delete their own reading
      const delOwn = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delOwn.status).toBe(200);
    });

    test('supports pagination on GET /api/readings', async () => {
      const { token } = await registerAndGetToken();
      for (let i = 0; i < 5; i += 1) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({
            date: shiftDate(today, -i),
            slot: 'MORNING_FASTING',
            value: 95 + i,
          });
      }

      const res = await request(app)
        .get('/api/readings?page=2&limit=2')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.readings).toHaveLength(2);
      expect(res.body.pagination).toEqual({
        page: 2,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
    });
  });

  describe('Reports', () => {
    test('returns empty report state cleanly when no readings exist', async () => {
      const { token } = await registerAndGetToken();
      const res = await request(app)
        .get('/api/reports/daily?date=2026-10-15')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.report).toMatchObject({
        reportType: 'daily',
        date: '2026-10-15',
        isEmpty: true,
        highest: null,
        lowest: null,
        average: null,
        total: 0,
        readings: [],
      });
    });

    test('computes accurate daily, month-to-date, and previous-month reports', async () => {
      const { token } = await registerAndGetToken();

      const seedEntries = [
        // Previous month (November 2026)
        { date: '2026-11-01', slot: 'MORNING_FASTING', value: 90 },
        { date: '2026-11-30', slot: 'AFTER_DINNER', value: 150 },
        // Current month up to 2026-12-10
        { date: '2026-12-01', slot: 'MORNING_FASTING', value: 100 },
        { date: '2026-12-10', slot: 'MORNING_FASTING', value: 100 },
        { date: '2026-12-10', slot: 'AFTER_BREAKFAST', value: 115 },
        { date: '2026-12-10', slot: 'AFTER_LUNCH', value: 131 },
        // After selected date (must NOT be included in MTD ending 2026-12-10)
        { date: '2026-12-15', slot: 'AFTER_DINNER', value: 250 },
      ];

      for (const entry of seedEntries) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send(entry);
        expect(res.status).toBe(201);
      }

      const dailyRes = await request(app)
        .get('/api/reports/daily?date=2026-12-10')
        .set('Authorization', `Bearer ${token}`);
      expect(dailyRes.status).toBe(200);
      expect(dailyRes.body.report).toMatchObject({
        isEmpty: false,
        highest: 131,
        lowest: 100,
        average: 115.3,
        total: 3,
      });

      const mtdRes = await request(app)
        .get('/api/reports/month-to-date?date=2026-12-10')
        .set('Authorization', `Bearer ${token}`);
      expect(mtdRes.status).toBe(200);
      expect(mtdRes.body.report).toMatchObject({
        startDate: '2026-12-01',
        endDate: '2026-12-10',
        highest: 131,
        lowest: 100,
        average: 111.5,
        total: 4,
      });

      const prevRes = await request(app)
        .get('/api/reports/previous-month?date=2026-12-10')
        .set('Authorization', `Bearer ${token}`);
      expect(prevRes.status).toBe(200);
      expect(prevRes.body.report).toMatchObject({
        startDate: '2026-11-01',
        endDate: '2026-11-30',
        highest: 150,
        lowest: 90,
        average: 120,
        total: 2,
      });
    });

    test('scopes reports strictly to the authenticated user', async () => {
      const userA = await registerAndGetToken({ email: 'ra@example.com' });
      const userB = await registerAndGetToken({ email: 'rb@example.com' });

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ date: '2026-12-05', slot: 'MORNING_FASTING', value: 180 });

      const userBReport = await request(app)
        .get('/api/reports/daily?date=2026-12-05')
        .set('Authorization', `Bearer ${userB.token}`);

      expect(userBReport.status).toBe(200);
      expect(userBReport.body.report.isEmpty).toBe(true);
      expect(userBReport.body.report.total).toBe(0);
    });
  });
});
