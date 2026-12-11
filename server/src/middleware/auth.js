const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const { verifyToken } = require('../utils/jwt');

// The user fields put on req.user. passwordHash is never loaded.
const requestUserFields = {
  id: true,
  username: true,
  email: true,
  role: true,
  bio: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

// Requires a valid "Authorization: Bearer <token>" header.
// On success sets req.user to the user's current row and calls next();
// otherwise answers 401.
async function authenticate(req, res, next) {
  // Read the header
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Authentication required.');
  }

  // verify the token
  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token has expired.' : 'Invalid token.';
    throw new HttpError(401, message);
  }

  // Load the user fresh from the database instead of trusting the token alone:
  // if the account was deleted, or its role changed since login, we use what is true now.
  const user = Number.isInteger(payload.id)
    ? await prisma.user.findUnique({ where: { id: payload.id }, select: requestUserFields })
    : null;
  if (!user) {
    throw new HttpError(401, 'Invalid token.');
  }

  req.user = user;
  next();
}

// Builds a middleware that lets only the given roles through. Use after authenticate.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You do not have permission to do this.'));
    }
    next();
  };
}

const isAdmin = requireRole('ADMIN', 'SUPERADMIN');
const isSuperadmin = requireRole('SUPERADMIN');

module.exports = { authenticate, isAdmin, isSuperadmin, requireRole };
