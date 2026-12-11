// Validation rules for the auth routes. They mirror the database constraints
// (see prisma/migrations/*_init/migration.sql) so bad input gets a clear 400
// instead of a database error.

// Same pattern as the users_username_format_chk CHECK constraint.
const USERNAME_RE = /^[a-z0-9_]{3,30}$/;
// Pragmatic email check: something@something.tld, no spaces.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 255; // users.email is VARCHAR(255)
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt ignores everything after 72 bytes

function validateRegister(body) {
  const errors = {};

  // Usernames and emails are stored lowercase, so "Alice" and "alice" are the same account.
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  // Passwords are never trimmed or changed: spaces are allowed and count.
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username) {
    errors.username = 'Username is required.';
  } else if (!USERNAME_RE.test(username)) {
    errors.username = 'Username must be 3-30 characters: letters, numbers and underscores only.';
  }

  if (!email) {
    errors.email = 'Email is required.';
  } else if (email.length > EMAIL_MAX || !EMAIL_RE.test(email)) {
    errors.email = 'Email must be a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < PASSWORD_MIN) {
    errors.password = `Password must be at least ${PASSWORD_MIN} characters.`;
  } else if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    errors.password = `Password must be at most ${PASSWORD_MAX_BYTES} bytes.`;
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must contain at least one letter and one number.';
  }

  // Only these three fields are passed on. Anything else in the body (such as "role") is dropped.
  return { value: { username, email, password }, errors };
}

// Login only checks that both fields are present. Format rules are not repeated
// here: a badly formed email simply won't match any account, and we don't want to
// tell people anything about why a login failed.
function validateLogin(body) {
  const errors = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) errors.email = 'Email is required.';
  if (!password) errors.password = 'Password is required.';

  return { value: { email, password }, errors };
}

module.exports = { validateRegister, validateLogin, USERNAME_RE };
