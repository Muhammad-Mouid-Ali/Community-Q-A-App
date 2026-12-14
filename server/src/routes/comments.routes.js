const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listReplies, deleteComment } = require('../controllers/comments.controller');

// Routes on one comment. Adding and listing a post's comments live in posts.routes.js
// (/api/posts/:id/comments), because they belong to a post.
const router = express.Router();

/**
 * @openapi
 * /api/comments/{id}/replies:
 *   get:
 *     summary: List the direct replies to a comment, oldest first
 *     tags: [Comments]
 *     security: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *     responses:
 *       200:
 *         description: One page of replies.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/CommentPage' }
 *       400: { description: The id is not a positive whole number., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       404: { description: No comment with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.get('/:id/replies', listReplies);

/**
 * @openapi
 * /api/comments/{id}:
 *   delete:
 *     summary: Delete a comment (author, admin or superadmin)
 *     description: Also deletes all its replies, their replies, and their votes.
 *     tags: [Comments]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Deleted. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { description: No comment with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.delete('/:id', authenticate, deleteComment);

module.exports = router;
