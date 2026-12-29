const dotenv = require('dotenv');

dotenv.config({ path: '.env.test' });
dotenv.config();

process.env.NODE_ENV = 'test';

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'sweety-test-jwt-secret-key-do-not-use-in-production';
}

if (!process.env.BCRYPT_SALT_ROUNDS) {
  process.env.BCRYPT_SALT_ROUNDS = '4';
}
