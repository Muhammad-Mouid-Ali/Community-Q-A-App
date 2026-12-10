const crypto = require('crypto');
const bcrypt = require('bcrypt');
const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const { signToken } = require('../utils/jwt');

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

// One message for every login failure, so nobody can use the login form
// to find out which emails have accounts.
const INVALID_LOGIN = 'Invalid email or password.';

// A real bcrypt hash of a random string, used when the email has no account.
// Comparing against it takes as long as a real check, so the response time
// doesn't reveal whether the email exists.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), SALT_ROUNDS);

// POST /api/auth/login
// req.body is already validated and normalised by validateLogin.
async function login(req, res) {
  const { email, password } = req.body;

  // Emails are stored lowercase and are unique, so findUnique finds at most one user.
  const user = await prisma.user.findUnique({
    where: { email },
    select: { ...publicUserFields, passwordHash: true },
  });

  // bcrypt.compare hashes the typed password with the salt stored inside the
  // hash and checks whether the results match.
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !passwordOk) {
    throw new HttpError(401, INVALID_LOGIN);
  }

  const token = signToken(user);

  // Take passwordHash out before sending the user back.
  const { passwordHash, ...safeUser } = user;
  res.json({ token, user: safeUser });
}

// GET /api/auth/me
// authenticate has already loaded the logged-in user into req.user.
function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
