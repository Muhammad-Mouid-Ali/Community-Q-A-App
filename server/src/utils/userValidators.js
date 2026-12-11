// Validation rules for the /api/users routes.
const { USERNAME_RE } = require('./authValidators');

const BIO_MAX = 500; // users.bio is VARCHAR(500)

// PATCH /api/users/me. Every field is optional, but at least one must be sent.
// Only username and bio can be changed here: role is never accepted, email and
// password changes need their own flow, and the avatar gets an upload route.
function validateProfileUpdate(body) {
  const errors = {};
  const value = {};

  if (body.username !== undefined) {
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    if (!USERNAME_RE.test(username)) {
      errors.username = 'Username must be 3-30 characters: letters, numbers and underscores only.';
    } else {
      value.username = username;
    }
  }

  if (body.bio !== undefined) {
    if (body.bio === null) {
      value.bio = null; // null clears the bio
    } else if (typeof body.bio !== 'string') {
      errors.bio = 'Bio must be text.';
    } else {
      const bio = body.bio.trim();
      if (bio.length > BIO_MAX) {
        errors.bio = `Bio must be at most ${BIO_MAX} characters.`;
      } else {
        value.bio = bio === '' ? null : bio; // an empty bio is stored as "no bio"
      }
    }
  }

  if (Object.keys(errors).length === 0 && Object.keys(value).length === 0) {
    errors.body = 'Send at least one of: username, bio.';
  }

  return { value, errors };
}

module.exports = { validateProfileUpdate };
