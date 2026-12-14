const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const { publicUserFields } = require('../utils/userFields');
const { paginate } = require('../utils/pagination');
const parseId = require('../utils/parseId');
const { removeUpload } = require('../middleware/upload');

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

// Builds the handler for PATCH /api/users/:id/promote and /demote (superadmin only).
// promote: USER -> ADMIN. demote: ADMIN -> USER.
function changeRole(fromRole, toRole) {
  return async function (req, res) {
    const id = parseId(req.params.id, 'User');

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

// POST /api/users/me/avatar   (logged in; multipart field "image")
// uploadImage('avatars') has already checked and saved the file; req.file.url is its public URL.
async function uploadAvatar(req, res) {
  const oldUrl = req.user.avatarUrl;
  let user;
  try {
    user = await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl: req.file.url },
      select: publicUserFields,
    });
  } catch (err) {
    await removeUpload(req.file.url); // don't leave an orphan file if saving the URL failed
    throw err;
  }
  await removeUpload(oldUrl); // replacing an avatar deletes the old file
  res.json({ user });
}

const promoteUser = changeRole('USER', 'ADMIN');
const demoteUser = changeRole('ADMIN', 'USER');

module.exports = { getMe, updateMe, listUsers, promoteUser, demoteUser, uploadAvatar };
