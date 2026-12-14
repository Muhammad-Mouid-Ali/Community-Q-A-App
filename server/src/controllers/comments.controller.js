const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const parseId = require('../utils/parseId');
const { paginate } = require('../utils/pagination');

// What we load for every comment: public author fields only, plus counts.
const commentQuery = {
  include: {
    author: { select: { id: true, username: true, avatarUrl: true, role: true } },
    _count: { select: { replies: true } },
  },
};

// Adds up the +1/-1 votes of each comment in one query: { commentId: score }.
async function getScores(commentIds) {
  if (commentIds.length === 0) return {};
  const rows = await prisma.vote.groupBy({
    by: ['commentId'],
    where: { commentId: { in: commentIds } },
    _sum: { value: true },
  });
  return Object.fromEntries(rows.map((r) => [r.commentId, r._sum.value ?? 0]));
}

// Turns a Prisma comment row into the API shape. The column is `content`; the API calls it `body`.
function toApiComment(comment, scores) {
  return {
    id: comment.id,
    postId: comment.postId,
    parentId: comment.parentId, // null for a top-level comment
    body: comment.content,
    author: comment.author,
    score: scores[comment.id] ?? 0,
    replyCount: comment._count.replies,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

// Runs paginate on comments and converts the page to API shape.
async function pageOfComments(req, where) {
  const result = await paginate(prisma.comment, req.query, {
    ...commentQuery,
    where,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], // oldest first, like a conversation
  });
  const scores = await getScores(result.data.map((c) => c.id));
  return { ...result, data: result.data.map((c) => toApiComment(c, scores)) };
}

async function ensurePostExists(postId) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw new HttpError(404, 'Post not found.');
}

// POST /api/posts/:id/comments   (logged in) - req.body is { body, parentId } from validateCreateComment
async function createComment(req, res) {
  const postId = parseId(req.params.id, 'Post');
  const { body, parentId } = req.body;
  await ensurePostExists(postId);

  if (parentId !== null) {
    // A reply must point at a comment on the same post. The database enforces this too
    // (composite foreign key), but checking first gives a clear message.
    const parent = await prisma.comment.findUnique({ where: { id: parentId }, select: { postId: true } });
    if (!parent || parent.postId !== postId) {
      throw new HttpError(400, 'Validation failed', { parentId: 'The comment you are replying to is not on this post.' });
    }
  }

  let created;
  try {
    created = await prisma.comment.create({
      data: { postId, parentId, content: body, authorId: req.user.id }, // author is always the logged-in user
      ...commentQuery,
    });
  } catch (err) {
    // P2003 = foreign key failed: the post or the parent was deleted a moment ago.
    if (err.code === 'P2003') throw new HttpError(404, 'The post or the comment you are replying to no longer exists.');
    throw err;
  }
  res.status(201).json({ comment: toApiComment(created, {}) }); // a new comment has no votes yet
}

// GET /api/posts/:id/comments?page=&limit=   (public) - top-level comments only
async function listComments(req, res) {
  const postId = parseId(req.params.id, 'Post');
  await ensurePostExists(postId);
  res.json(await pageOfComments(req, { postId, parentId: null }));
}

// GET /api/comments/:id/replies?page=&limit=   (public) - direct replies to one comment
async function listReplies(req, res) {
  const id = parseId(req.params.id, 'Comment');
  const comment = await prisma.comment.findUnique({ where: { id }, select: { id: true } });
  if (!comment) throw new HttpError(404, 'Comment not found.');
  res.json(await pageOfComments(req, { parentId: id }));
}

// DELETE /api/comments/:id   (owner, admin or superadmin)
async function deleteComment(req, res) {
  const id = parseId(req.params.id, 'Comment');
  const comment = await prisma.comment.findUnique({ where: { id }, select: { authorId: true } });
  if (!comment) throw new HttpError(404, 'Comment not found.');
  const isModerator = req.user.role === 'ADMIN' || req.user.role === 'SUPERADMIN';
  if (comment.authorId !== req.user.id && !isModerator) {
    throw new HttpError(403, 'Only the author, an admin or the superadmin can delete this comment.');
  }

  // The database cascades the delete to the comment's replies (and theirs), votes and notifications.
  await prisma.comment.deleteMany({ where: { id } });
  res.status(204).end();
}

module.exports = { createComment, listComments, listReplies, deleteComment };
