const app = require('./app');
const prisma = require('./config/prisma');
const { env, assertRequiredEnv } = require('./config/env');

let server;

const startServer = async () => {
  try {
    assertRequiredEnv();
    await prisma.$connect();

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
