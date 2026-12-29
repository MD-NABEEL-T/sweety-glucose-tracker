const app = require('./app');
const prisma = require('./config/prisma');
const { env, assertRequiredEnv } = require('./config/env');

let server;

const MAX_DB_CONNECT_ATTEMPTS = 5;
const RETRY_DELAY_MS = 2000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectWithRetry = async () => {
  for (let attempt = 1; attempt <= MAX_DB_CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await prisma.$connect();
      return;
    } catch (err) {
      const isLast = attempt === MAX_DB_CONNECT_ATTEMPTS;
      if (isLast) throw err;

      console.warn(
        `Database connection attempt ${attempt}/${MAX_DB_CONNECT_ATTEMPTS} failed (${err.message.split('\n')[0]}). Retrying in ${RETRY_DELAY_MS / 1000}s...`
      );
      await wait(RETRY_DELAY_MS);
    }
  }
};

const startServer = async () => {
  try {
    assertRequiredEnv();
    await connectWithRetry();

    server = app.listen(env.port, () => {
      console.log(`Sweety API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start Sweety API server:', err.message);
    await prisma.$disconnect();
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  } else {
    await prisma.$disconnect();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
