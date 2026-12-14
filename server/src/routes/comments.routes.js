const express = require('express');
const validate = require('../middleware/validate');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { listReplies, deleteComment } = require('../controllers/comments.controller');
const { validateVote } = require('../utils/voteValidators');
const { voteComment } = require('../controllers/votes.controller');

// Routes on one comment. Adding and listing a post's comments live in posts.routes.js
// (/api/posts/:id/comments), because they belong to a post.
const router = express.Router();

/**
 * @openapi
 * /api/comments/{id}/replies:
 *   get:
 *     summary: List the direct replies to a comment, oldest first
 *     tags: [Comments]
 *     security: [{}, { bearerAuth: [] }]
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
router.get('/:id/replies', optionalAuth, listReplies);

/**
 * @openapi
 * /api/comments/{id}/vote:
 *   post:
 *     summary: Upvote or downvote a comment
 *     description: Works exactly like voting on a post. The same value again removes your vote; the other value switches it.
 *     tags: [Votes]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/VoteRequest' }
 *     responses:
 *       200:
 *         description: The comment's new totals and your vote.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/VoteResult' }
 *       400:
 *         description: value is not 1 or -1, or the id is not a positive whole number.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { description: No comment with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       409: { description: "Two votes from the same user arrived at the same moment; the database kept one.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.post('/:id/vote', authenticate, validate(validateVote), voteComment);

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
