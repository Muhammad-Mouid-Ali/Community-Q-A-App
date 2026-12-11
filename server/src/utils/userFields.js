// The user columns that are safe to send to clients. passwordHash is deliberately
// missing, so any query that uses `select: publicUserFields` can never leak it.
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

module.exports = { publicUserFields };
