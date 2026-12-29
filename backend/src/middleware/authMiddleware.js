const prisma = require('../config/prisma');
const ApiError = require('../utils/apiError');
const { verifyAccessToken } = require('../utils/jwt');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required.', { code: 'UNAUTHORIZED' }));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new ApiError(401, 'Authentication required.', { code: 'UNAUTHORIZED' }));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      const message =
        err.name === 'TokenExpiredError'
          ? 'Your session has expired. Please log in again.'
          : 'Invalid authentication token.';
      return next(new ApiError(401, message, { code: 'INVALID_TOKEN' }));
    }

    if (!decoded || !decoded.sub) {
      return next(new ApiError(401, 'Invalid authentication token.', { code: 'INVALID_TOKEN' }));
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      return next(new ApiError(401, 'User account no longer exists.', { code: 'UNAUTHORIZED' }));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = authMiddleware;
