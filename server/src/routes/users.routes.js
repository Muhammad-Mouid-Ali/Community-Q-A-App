const express = require('express');
const validate = require('../middleware/validate');
const { authenticate, isAdmin, isSuperadmin } = require('../middleware/auth');
const { validateProfileUpdate } = require('../utils/userValidators');
const { uploadImage } = require('../middleware/upload');
const { getMe, updateMe, listUsers, promoteUser, demoteUser, uploadAvatar } = require('../controllers/users.controller');

const router = express.Router();

// Every route in this file needs a logged-in user.
router.use(authenticate);

/**
 * @openapi
 * /api/users/me:
 *   get:
 *     summary: Your own profile
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: The logged-in user.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *   patch:
 *     summary: Update your own profile
 *     description: |
 *       Send any of `username` and `bio`; fields you leave out stay as they are.
 *       `bio: null` or `""` clears the bio. Other fields (such as `role` or `email`) are ignored.
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username: { type: string, pattern: '^[A-Za-z0-9_]{3,30}$', example: alice_dev }
 *               bio: { type: string, maxLength: 500, nullable: true, example: "Frontend dev, React fan." }
 *     responses:
 *       200:
 *         description: The updated user.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *       400:
 *         description: Invalid input, or no field to change.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409:
 *         description: The username is taken.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 */
router.get('/me', getMe);
router.patch('/me', validate(validateProfileUpdate), updateMe);

/**
 * @openapi
 * /api/users/me/avatar:
 *   post:
 *     summary: Upload or replace your profile picture
 *     description: |
 *       Send `multipart/form-data` with the image in the field **image**. JPEG, PNG or WebP, up to 2 MB.
 *       Your old picture file is deleted. The image is then served at your `avatarUrl`
 *       (e.g. `/uploads/avatars/1734512345-ab12cd34ef56ab78.jpg`).
 *     tags: [Uploads]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, format: binary, description: "JPEG, PNG or WebP, max 2 MB" }
 *     responses:
 *       200:
 *         description: You, with the new avatarUrl.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *       400: { description: "No file, a file in the wrong field, or not a JPEG/PNG/WebP image.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       413: { description: The image is larger than 2 MB., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.post('/me/avatar', uploadImage('avatars'), uploadAvatar);

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: List users (admin and superadmin)
 *     tags: [Users]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *       - { in: query, name: search, schema: { type: string }, description: Part of a username or email (case-insensitive). }
 *       - { in: query, name: role, schema: { type: string, enum: [user, admin, superadmin] } }
 *     responses:
 *       200:
 *         description: One page of users, newest first.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { $ref: '#/components/schemas/User' } }
 *                 page: { type: integer, example: 1 }
 *                 limit: { type: integer, example: 10 }
 *                 total: { type: integer, example: 23 }
 *                 totalPages: { type: integer, example: 3 }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */
router.get('/', isAdmin, listUsers);

/**
 * @openapi
 * /api/users/{id}/promote:
 *   patch:
 *     summary: Make a user an admin (superadmin only)
 *     description: Changes the role from user to admin and sends the user a `role_change` notification.
 *     tags: [Users]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The updated user.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *       400: { description: The id is not a positive whole number., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: "Not a superadmin, your own account, or the superadmin's account.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       404: { description: No user with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       409: { description: The user is already an admin., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 * /api/users/{id}/demote:
 *   patch:
 *     summary: Make an admin a regular user (superadmin only)
 *     description: Changes the role from admin to user and sends the user a `role_change` notification.
 *     tags: [Users]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The updated user.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *       400: { description: The id is not a positive whole number., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: "Not a superadmin, your own account, or the superadmin's account.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       404: { description: No user with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       409: { description: The user is already a regular user., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.patch('/:id/promote', isSuperadmin, promoteUser);
router.patch('/:id/demote', isSuperadmin, demoteUser);

module.exports = router;
