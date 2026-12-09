const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Add it to server/.env.');
}

// JWT_EXPIRES_IN can be a time string like "1h" or "7d", or a plain number of seconds.
// jsonwebtoken reads a digits-only *string* as milliseconds, so "3600" is turned
// into the number 3600 (seconds) here to avoid tokens that expire almost at once.
const rawExpiresIn = process.env.JWT_EXPIRES_IN || '1d';
const JWT_EXPIRES_IN = /^\d+$/.test(rawExpiresIn) ? Number(rawExpiresIn) : rawExpiresIn;

// Creates a signed token that carries only the user's id and role.
// Anyone can read a JWT's payload, so nothing secret goes in it.
function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

module.exports = { signToken };
