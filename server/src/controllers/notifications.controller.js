const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const parseId = require('../utils/parseId');
const { paginate } = require('../utils/pagination');

const EXCERPT_LENGTH = 100;

// What we load for each notification: who did it, and on which post / comment.
const notificationQuery = {
  include: {
    actor: { select: { id: true, username: true, avatarUrl: true } },
    post: { select: { id: true, title: true } },
    comment: { select: { id: true, content: true } },
  },
};

// API shape. type is lowercase like in the database (post_comment, comment_reply, role_change).
function toApiNotification(n) {
  const text = n.comment ? n.comment.content : '';
  return {
    id: n.id,
    type: n.type.toLowerCase(),
    isRead: n.isRead,
    createdAt: n.createdAt,
    actor: n.actor, // null if that user was deleted
    post: n.post, // null for role_change
    comment: n.comment
      ? { id: n.comment.id, excerpt: text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH)}...` : text }
      : null,
  };
}

const countUnread = (userId) => prisma.notification.count({ where: { recipientId: userId, isRead: false } });

// GET /api/notifications?page=&limit=&unread=true   (logged in) - only your own, newest first
async function listNotifications(req, res) {
  const where = { recipientId: req.user.id };
  if (req.query.unread === 'true') where.isRead = false;

  const [result, unreadCount] = await Promise.all([
    paginate(prisma.notification, req.query, {
      ...notificationQuery,
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
    countUnread(req.user.id),
  ]);
  res.json({ ...result, data: result.data.map(toApiNotification), unreadCount });
}

// GET /api/notifications/unread-count   (logged in) - for the bell badge
async function unreadCount(req, res) {
  res.json({ unreadCount: await countUnread(req.user.id) });
}

// PATCH /api/notifications/:id/read   (logged in, own notification only)
async function markRead(req, res) {
  const id = parseId(req.params.id, 'Notification');
  // recipientId is part of the filter, so someone else's notification looks exactly like
  // a missing one (404): nobody can find out which ids exist.
  const { count } = await prisma.notification.updateMany({
    where: { id, recipientId: req.user.id },
    data: { isRead: true },
  });
  if (count === 0) throw new HttpError(404, 'Notification not found.');

  const notification = await prisma.notification.findUnique({ where: { id }, ...notificationQuery });
  res.json({ notification: toApiNotification(notification), unreadCount: await countUnread(req.user.id) });
}

// PATCH /api/notifications/read-all   (logged in)
async function markAllRead(req, res) {
  const { count } = await prisma.notification.updateMany({
    where: { recipientId: req.user.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ updated: count, unreadCount: 0 });
}

module.exports = { listNotifications, unreadCount, markRead, markAllRead };
