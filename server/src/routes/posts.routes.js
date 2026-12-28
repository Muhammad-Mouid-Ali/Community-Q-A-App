const express = require('express');
const validate = require('../middleware/validate');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { createPostLimiter, createCommentLimiter } = require('../middleware/rateLimit');
const { validateCreatePost, validateUpdatePost } = require('../utils/postValidators');
const { validateCreateComment } = require('../utils/commentValidators');
const { createComment, listComments } = require('../controllers/comments.controller');
const { validateVote } = require('../utils/voteValidators');
const { votePost } = require('../controllers/votes.controller');
const { uploadImage } = require('../middleware/upload');
const {
  listPosts, getPost, createPost, updatePost, deletePost, requirePostEditor, uploadCover,
} = require('../controllers/posts.controller');

const router = express.Router();

/**
 * @openapi
 * /api/posts:
 *   get:
 *     summary: List posts, newest first
 *     description: Public. With a valid token, each post's myVote shows your own vote.
 *     tags: [Posts]
 *     security: [{}, { bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *       - { in: query, name: tag, schema: { type: string }, example: react, description: Only posts with this tag (case-insensitive). }
 *       - { in: query, name: search, schema: { type: string, maxLength: 100 }, example: prisma, description: "Only posts whose title or body contains this text (case-insensitive). Combines with tag and pagination." }
 *       - { in: query, name: author, schema: { type: string }, example: mouid, description: "Only posts by this username (case-insensitive). Used by the My posts page." }
 *     responses:
 *       200:
 *         description: One page of posts.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { $ref: '#/components/schemas/Post' } }
 *                 page: { type: integer, example: 1 }
 *                 limit: { type: integer, example: 10 }
 *                 total: { type: integer, example: 23 }
 *                 totalPages: { type: integer, example: 3 }
 *   post:
 *     summary: Create a post
 *     description: The author is the logged-in user. Tags are trimmed and lowercased, and new tags are created automatically.
 *     tags: [Posts]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, body]
 *             properties:
 *               title: { type: string, minLength: 5, maxLength: 200, example: "How do I paginate with Prisma?" }
 *               body: { type: string, description: Markdown, example: "I tried `skip` and `take`, but..." }
 *               tags: { type: array, maxItems: 5, items: { type: string }, example: [prisma, postgresql] }
 *     responses:
 *       201:
 *         description: The new post.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 post: { $ref: '#/components/schemas/Post' }
 *       400:
 *         description: Invalid input.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       429:
 *         description: More than 10 posts in a minute by the same user. The RateLimit headers say when you can try again.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               error:
 *                 message: "Too many requests: you can create at most 10 posts per minute. Try again in 42 seconds."
 */
// optionalAuth: public, but a valid token fills in each post's myVote.
router.get('/', optionalAuth, listPosts);
// The limiter runs after authenticate (so it can count per user) and before
// validation (so rejected attempts count too).
router.post('/', authenticate, createPostLimiter, validate(validateCreatePost), createPost);

/**
 * @openapi
 * /api/posts/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer } }
 *   get:
 *     summary: One post
 *     description: Public. With a valid token, myVote shows your own vote.
 *     tags: [Posts]
 *     security: [{}, { bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: The post.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 post: { $ref: '#/components/schemas/Post' }
 *       400: { description: The id is not a positive whole number., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   patch:
 *     summary: Edit a post (author or superadmin)
 *     description: "Send any of title, body and tags. Sending tags replaces the whole list; [] removes them all."
 *     tags: [Posts]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string, minLength: 5, maxLength: 200 }
 *               body: { type: string, description: Markdown }
 *               tags: { type: array, maxItems: 5, items: { type: string } }
 *     responses:
 *       200:
 *         description: The updated post.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 post: { $ref: '#/components/schemas/Post' }
 *       400:
 *         description: Invalid input.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   delete:
 *     summary: Delete a post (author or superadmin)
 *     description: Also deletes the post's comments, votes, tag links and notifications.
 *     tags: [Posts]
 *     responses:
 *       204: { description: Deleted. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.get('/:id', optionalAuth, getPost);
router.patch('/:id', authenticate, validate(validateUpdatePost), updatePost);
router.delete('/:id', authenticate, deletePost);

/**
 * @openapi
 * /api/posts/{id}/cover:
 *   post:
 *     summary: Upload or replace a post's cover image (author or superadmin)
 *     description: |
 *       Send `multipart/form-data` with the image in the field **image**. JPEG, PNG or WebP, up to 2 MB.
 *       The old cover file is deleted. The image is then served at the post's `coverImageUrl`
 *       (e.g. `/uploads/covers/1734512345-ab12cd34ef56ab78.png`).
 *     tags: [Uploads]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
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
 *         description: The post with its new coverImageUrl.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 post: { $ref: '#/components/schemas/Post' }
 *       400: { description: "No file, a file in the wrong field, or not a JPEG/PNG/WebP image.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       413: { description: The image is larger than 2 MB., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
// Permission check first, so a file from someone who may not edit the post is never saved.
router.post('/:id/cover', authenticate, requirePostEditor, uploadImage('covers'), uploadCover);

/**
 * @openapi
 * /api/posts/{id}/comments:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer }, description: The post's id. }
 *   get:
 *     summary: List a post's top-level comments, oldest first
 *     description: Replies are not included; each comment has a replyCount, and GET /api/comments/{id}/replies lists them.
 *     tags: [Comments]
 *     security: [{}, { bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *     responses:
 *       200:
 *         description: One page of comments.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/CommentPage' }
 *       400: { description: The id is not a positive whole number., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   post:
 *     summary: Comment on a post, or reply to a comment
 *     description: Leave parentId out for a top-level comment. To reply, set parentId to a comment on the same post.
 *     tags: [Comments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [body]
 *             properties:
 *               body: { type: string, maxLength: 10000, description: Markdown, example: "Use `skip` and `take` with an `orderBy`." }
 *               parentId: { type: integer, nullable: true, example: null, description: The comment being replied to. }
 *     responses:
 *       201:
 *         description: The new comment.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 comment: { $ref: '#/components/schemas/Comment' }
 *       400:
 *         description: "Blank or too long body, a bad parentId, or a parent comment that is not on this post."
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       429:
 *         description: More than 10 comments in a minute by the same user. Counted separately from posts.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               error:
 *                 message: "Too many requests: you can create at most 10 comments per minute. Try again in 42 seconds."
 */
router.get('/:id/comments', optionalAuth, listComments);
router.post('/:id/comments', authenticate, createCommentLimiter, validate(validateCreateComment), createComment);

/**
 * @openapi
 * /api/posts/{id}/vote:
 *   post:
 *     summary: Upvote or downvote a post
 *     description: |
 *       Send `{ "value": 1 }` to upvote or `{ "value": -1 }` to downvote.
 *       - No vote yet: the vote is added.
 *       - The same value again: your vote is removed (myVote becomes 0).
 *       - The other value: your vote is switched.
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
 *         description: The post's new totals and your vote.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/VoteResult' }
 *       400:
 *         description: value is not 1 or -1, or the id is not a positive whole number.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { description: No post with that id., content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       409: { description: "Two votes from the same user arrived at the same moment (e.g. a double click); the database kept one.", content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.post('/:id/vote', authenticate, validate(validateVote), votePost);

module.exports = router;
