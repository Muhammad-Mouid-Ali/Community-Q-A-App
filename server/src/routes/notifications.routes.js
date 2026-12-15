const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listNotifications, unreadCount, markRead, markAllRead } = require('../controllers/notifications.controller');

// Every notifications route is about the logged-in user's own notifications.
const router = express.Router();
router.use(authenticate);

/**
 * @openapi
 * /api/notifications:
 *   get:
 *     summary: Your notifications, newest first
 *     description: |
 *       Created automatically: **post_comment** when someone comments on your post,
 *       **comment_reply** when someone replies to your comment, **role_change** when the
 *       superadmin promotes or demotes you. You are never notified about your own actions.
 *     tags: [Notifications]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *       - { in: query, name: unread, schema: { type: string, enum: ['true'] }, description: "unread=true lists only unread notifications." }
 *     responses:
 *       200:
 *         description: One page of notifications, plus how many are unread in total.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { $ref: '#/components/schemas/Notification' } }
 *                 page: { type: integer, example: 1 }
 *                 limit: { type: integer, example: 10 }
 *                 total: { type: integer, example: 3 }
 *                 totalPages: { type: integer, example: 1 }
 *                 unreadCount: { type: integer, example: 2 }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/', listNotifications);

/**
 * @openapi
 * /api/notifications/unread-count:
 *   get:
 *     summary: How many of your notifications are unread (for the bell badge)
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: The count.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 unreadCount: { type: integer, example: 2 }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/unread-count', unreadCount);

/**
 * @openapi
 * /api/notifications/read-all:
 *   patch:
 *     summary: Mark all your notifications as read
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: How many were changed.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 updated: { type: integer, example: 2 }
 *                 unreadCount: { type: integer, example: 0 }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
// Declared before /:id/read so "read-all" is never read as an id.
router.patch('/read-all', markAllRead);

/**
 * @openapi
 * /api/notifications/{id}/read:
 *   patch:
 *     summary: Mark one of your notifications as read
 *     description: Marking it again is fine. Someone else's notification gives 404, the same as one that doesn't exist.
 *     tags: [Notifications]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The notification, and how many are still unread.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 notification: { $ref: '#/components/schemas/Notification' }
 *                 unreadCount: { type: integer, example: 1 }
 *       400: { description: The id is not a positive whole number., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { description: "No notification with that id, or it isn't yours.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.patch('/:id/read', markRead);

module.exports = router;
