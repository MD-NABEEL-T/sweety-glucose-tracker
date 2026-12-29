const prisma = require('../config/prisma');
const ApiError = require('../utils/apiError');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signAccessToken } = require('../utils/jwt');

const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
};

const registerUser = async ({ name, email, password }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.', {
      code: 'EMAIL_ALREADY_EXISTS',
      details: { email: 'An account with this email already exists.' },
    });
  }

  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
      select: PUBLIC_USER_SELECT,
    });
  } catch (err) {
    if (err && err.code === 'P2002') {
      throw new ApiError(409, 'An account with this email already exists.', {
        code: 'EMAIL_ALREADY_EXISTS',
        details: { email: 'An account with this email already exists.' },
      });
    }
    throw err;
  }

  const token = signAccessToken({ sub: user.id, email: user.email });

  return { user, token };
};

const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', {
      code: 'INVALID_CREDENTIALS',
    });
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.', {
      code: 'INVALID_CREDENTIALS',
    });
  }

  const token = signAccessToken({ sub: user.id, email: user.email });

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return { user: safeUser, token };
};

const getCurrentUser = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw new ApiError(404, 'User not found.', { code: 'USER_NOT_FOUND' });
  }

  return user;
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};
