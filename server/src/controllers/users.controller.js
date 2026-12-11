const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const { publicUserFields } = require('../utils/userFields');
const { paginate } = require('../utils/pagination');

// GET /api/users/me
// authenticate has already loaded the logged-in user (without passwordHash) into req.user.
function getMe(req, res) {
  res.json({ user: req.user });
}

// PATCH /api/users/me
// req.body is validated by validateProfileUpdate: only { username?, bio? } get here.
async function updateMe(req, res) {
  const changes = req.body;

  // If the username changes, make sure nobody else already has it.
  if (changes.username && changes.username !== req.user.username) {
    const taken = await prisma.user.findUnique({ where: { username: changes.username }, select: { id: true } });
    if (taken) {
      throw new HttpError(409, 'Username is already taken.', { username: 'Username is already taken.' });
    }
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: changes,
      select: publicUserFields,
    });
    res.json({ user });
  } catch (err) {
    // Someone else took the username between the check above and this update.
    if (err.code === 'P2002') {
      throw new HttpError(409, 'Username is already taken.', { username: 'Username is already taken.' });
    }
    throw err;
  }
}

const ROLE_FILTERS = { user: 'USER', admin: 'ADMIN', superadmin: 'SUPERADMIN' };

// GET /api/users?page=&limit=&search=&role=   (admin and superadmin only)
async function listUsers(req, res) {
  const where = {};

  // ?search= matches part of the username or email, ignoring case.
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    where.OR = [
      { username: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  // ?role=user|admin|superadmin narrows the list; any other value is ignored.
  const role = typeof req.query.role === 'string' ? ROLE_FILTERS[req.query.role.toLowerCase()] : undefined;
  if (role) where.role = role;

  const result = await paginate(prisma.user, req.query, {
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], // id breaks ties so pages never overlap
    select: publicUserFields,
  });
  res.json(result);
}

// Turns the :id in the URL into a number, or answers 400.
function parseUserId(raw) {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, 'User id must be a positive whole number.');
  }
  return id;
}

// Builds the handler for PATCH /api/users/:id/promote and /demote (superadmin only).
// promote: USER -> ADMIN. demote: ADMIN -> USER.
function changeRole(fromRole, toRole) {
  return async function (req, res) {
    const id = parseUserId(req.params.id);

    if (id === req.user.id) {
      throw new HttpError(403, 'You cannot change your own role.');
    }

    // Read, check and update inside one transaction, so the role can't change
    // between our check and our update.
    const user = await prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { id }, select: { id: true, role: true } });
      if (!target) {
        throw new HttpError(404, 'User not found.');
      }
      if (target.role === 'SUPERADMIN') {
        throw new HttpError(403, "The superadmin's role cannot be changed.");
      }
      if (target.role !== fromRole) {
        throw new HttpError(409, `User is already ${target.role.toLowerCase()}.`);
      }

      const updated = await tx.user.update({
        where: { id },
        data: { role: toRole },
        select: publicUserFields,
      });

      // Tell the user their role changed. The actor is the superadmin who did it.
      await tx.notification.create({
        data: { recipientId: id, actorId: req.user.id, type: 'ROLE_CHANGE' },
      });

      return updated;
    });

    res.json({ user });
  };
}

const promoteUser = changeRole('USER', 'ADMIN');
const demoteUser = changeRole('ADMIN', 'USER');

module.exports = { getMe, updateMe, listUsers, promoteUser, demoteUser };
