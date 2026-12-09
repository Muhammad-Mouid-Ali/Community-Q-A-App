const bcrypt = require('bcrypt');
const prisma = require('../config/db');
const HttpError = require('../utils/httpError');

const SALT_ROUNDS = 12; // same cost as the seed script

// Fields we ever send back for a user. passwordHash is deliberately not here.
const publicUserFields = {
  id: true,
  username: true,
  email: true,
  role: true,
  bio: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

// POST /api/auth/register
// req.body is already validated and normalised by validateRegister.
async function register(req, res) {
  const { username, email, password } = req.body;

  // Friendly check first, so we can say which field is taken.
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { username: true, email: true },
  });
  if (existing) {
    const details = {};
    if (existing.username === username) 
      details.username = 'Username is already taken.';
    if (existing.email === email) 
      details.email = 'Email is already registered.';
    throw new HttpError(409, 'An account with that username or email already exists.', details);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await prisma.user.create({
      // role is set here on purpose: a new account is always a plain user,
      // whatever the request body said.
      data: { username, email, passwordHash, role: 'USER' },
      select: publicUserFields,
    });
    res.status(201).json({ user });
  } catch (err) {
    // Two sign-ups racing for the same name can both pass the check above;
    // the database's unique constraint (Prisma error P2002) catches the second one.
    if (err.code === 'P2002') {
      throw new HttpError(409, 'An account with that username or email already exists.');
    }
    throw err;
  }
}

module.exports = { register };
