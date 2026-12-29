const request = require('supertest');
const { PrismaClient } = require('@prisma/client');

/**
 * Full PostgreSQL integration test suite.
 * Requires TEST_DATABASE_URL pointing to an isolated test database
 * with Prisma migrations already applied (`npx prisma migrate deploy`).
 */
const testDbUrl = process.env.TEST_DATABASE_URL;
const prodDbUrl = process.env.DATABASE_URL;

if (!testDbUrl) {
  throw new Error(
    'TEST_DATABASE_URL is required to run integration tests. Point it to an isolated PostgreSQL test database.'
  );
}

if (prodDbUrl && testDbUrl === prodDbUrl) {
  throw new Error(
    'Refusing to run integration tests: TEST_DATABASE_URL must be different from DATABASE_URL.'
  );
}

process.env.DATABASE_URL = testDbUrl;

const app = require('../../src/app');
const appPrisma = require('../../src/config/prisma');
const { getTodayDateString } = require('../../src/utils/dateUtils');

const testPrisma = new PrismaClient({
  datasources: { db: { url: testDbUrl } },
});

const shiftDate = (dateStr, deltaDays) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
};

const registerUser = async (email, password = 'Password123!', name = 'Integration User') => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return res;
};

describe('Sweety API PostgreSQL Integration Tests', () => {
  beforeEach(async () => {
    await testPrisma.reading.deleteMany();
    await testPrisma.user.deleteMany();
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
    await appPrisma.$disconnect();
  });

  test('auth register, duplicate check, login, wrong password, and unauthorized guard', async () => {
    const reg = await registerUser('patient1@sweety.test');
    expect(reg.status).toBe(201);
    expect(reg.body.user.passwordHash).toBeUndefined();

    const dup = await registerUser('patient1@sweety.test');
    expect(dup.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'patient1@sweety.test',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'patient1@sweety.test',
      password: 'Password123!',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();

    const unauth = await request(app).get('/api/readings');
    expect(unauth.status).toBe(401);
  });

  test('enforces validations, unique slot constraint, and 4-reading limit including concurrent requests', async () => {
    const today = getTodayDateString();
    const { body } = await registerUser('concurrent@sweety.test');
    const token = body.token;

    // Validation checks
    const missingVal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING' });
    expect(missingVal.status).toBe(400);
    expect(missingVal.body.error.message).toBe('Please enter a glucose value.');

    const lowVal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 39 });
    expect(lowVal.status).toBe(400);
    expect(lowVal.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

    const highVal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 601 });
    expect(highVal.status).toBe(400);
    expect(highVal.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

    const decVal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 112.5 });
    expect(decVal.status).toBe(400);
    expect(decVal.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

    const futureDate = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: shiftDate(today, 2), slot: 'MORNING_FASTING', value: 100 });
    expect(futureDate.status).toBe(400);
    expect(futureDate.body.error.message).toBe('Date cannot be in the future.');

    // Concurrent race test: submit all 4 distinct slots + 1 duplicate simultaneously
    const requests = [
      { slot: 'MORNING_FASTING', value: 95 },
      { slot: 'AFTER_BREAKFAST', value: 130 },
      { slot: 'AFTER_LUNCH', value: 140 },
      { slot: 'AFTER_DINNER', value: 125 },
      { slot: 'MORNING_FASTING', value: 102 },
    ].map((item) =>
      request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, ...item })
    );

    const results = await Promise.all(requests);
    const createdCount = results.filter((r) => r.status === 201).length;
    expect(createdCount).toBe(4);

    const storedCount = await testPrisma.reading.count({ where: { userId: body.user.id } });
    expect(storedCount).toBe(4);

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 150 });
    expect(fifth.status).toBe(400);
    expect(fifth.body.error.message).toBe('You can add only 4 readings per day.');
  });

  test('enforces ownership isolation, edit/delete, and accurate reports', async () => {
    const userA = (await registerUser('owner@sweety.test')).body;
    const userB = (await registerUser('other@sweety.test')).body;

    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ date: '2026-12-02', slot: 'MORNING_FASTING', value: 100 });
    const readingId = createRes.body.reading.id;

    // Cross-user isolation
    expect(
      (
        await request(app)
          .get(`/api/readings/${readingId}`)
          .set('Authorization', `Bearer ${userB.token}`)
      ).status
    ).toBe(404);

    // Edit reading
    const editRes = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ date: '2026-12-02', slot: 'MORNING_FASTING', value: 112 });
    expect(editRes.status).toBe(200);
    expect(editRes.body.reading.value).toBe(112);

    // Reports
    const daily = await request(app)
      .get('/api/reports/daily?date=2026-12-02')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(daily.body.report).toMatchObject({
      highest: 112,
      lowest: 112,
      average: 112,
      total: 1,
      isEmpty: false,
    });

    const empty = await request(app)
      .get('/api/reports/daily?date=2026-12-03')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(empty.body.report).toMatchObject({
      highest: null,
      lowest: null,
      average: null,
      total: 0,
      isEmpty: true,
    });

    // Delete reading
    const delRes = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(delRes.status).toBe(200);
  });
});
