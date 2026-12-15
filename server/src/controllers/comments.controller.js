const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const parseId = require('../utils/parseId');
const { paginate } = require('../utils/pagination');
const { getScores, getMyVotes, myVoteFor } = require('../utils/votes');

// What we load for every comment: public author fields only, plus counts.
const commentQuery = {
  include: {
    author: { select: { id: true, username: true, avatarUrl: true, role: true } },
    _count: { select: { replies: true } },
  },
};

// Turns a Prisma comment row into the API shape. The column is `content`; the API calls it `body`.
// scores = { commentId: score }; myVotes = { commentId: 1|-1 }, or null for a visitor.
function toApiComment(comment, scores, myVotes) {
  return {
    id: comment.id,
    postId: comment.postId,
    parentId: comment.parentId, // null for a top-level comment
    body: comment.content,
    author: comment.author,
    score: scores[comment.id] ?? 0,
    myVote: myVoteFor(myVotes, comment.id), // 1, -1 or 0 for the logged-in user; null for a visitor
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
  const ids = result.data.map((c) => c.id);
  const [scores, myVotes] = await Promise.all([getScores('commentId', ids), getMyVotes('commentId', req.user?.id, ids)]);
  return { ...result, data: result.data.map((c) => toApiComment(c, scores, myVotes)) };
}

// Returns the post's author id, or throws 404.
async function ensurePostExists(postId) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { authorId: true } });
  if (!post) throw new HttpError(404, 'Post not found.');
  return post.authorId;
}

// Who to notify about a new comment, without duplicates and never the commenter:
//   - a reply notifies the author of the comment being replied to (COMMENT_REPLY);
//   - the post's author is notified too (POST_COMMENT), unless they already got the
//     COMMENT_REPLY for this same comment.
function notificationsFor({ commenterId, postAuthorId, parentAuthorId, postId, commentId }) {
  const list = [];
  if (parentAuthorId && parentAuthorId !== commenterId) {
    list.push({ recipientId: parentAuthorId, type: 'COMMENT_REPLY' });
  }
  if (postAuthorId !== commenterId && postAuthorId !== parentAuthorId) {
    list.push({ recipientId: postAuthorId, type: 'POST_COMMENT' });
  }
  return list.map((n) => ({ ...n, actorId: commenterId, postId, commentId }));
}

// POST /api/posts/:id/comments   (logged in) - req.body is { body, parentId } from validateCreateComment
async function createComment(req, res) {
  const postId = parseId(req.params.id, 'Post');
  const { body, parentId } = req.body;
  const postAuthorId = await ensurePostExists(postId);

  let parentAuthorId = null;
  if (parentId !== null) {
    // A reply must point at a comment on the same post. The database enforces this too
    // (composite foreign key), but checking first gives a clear message.
    const parent = await prisma.comment.findUnique({ where: { id: parentId }, select: { postId: true, authorId: true } });
    if (!parent || parent.postId !== postId) {
      throw new HttpError(400, 'Validation failed', { parentId: 'The comment you are replying to is not on this post.' });
    }
    parentAuthorId = parent.authorId;
  }

  let created;
  try {
    // The comment and its notifications are saved in one transaction: both or neither.
    created = await prisma.$transaction(async (tx) => {
      const comment = await tx.comment.create({
        data: { postId, parentId, content: body, authorId: req.user.id }, // author is always the logged-in user
        ...commentQuery,
      });
      const notifications = notificationsFor({
        commenterId: req.user.id, postAuthorId, parentAuthorId, postId, commentId: comment.id,
      });
      if (notifications.length > 0) await tx.notification.createMany({ data: notifications });
      return comment;
    });
  } catch (err) {
    // P2003 = foreign key failed: the post or the parent was deleted a moment ago.
    if (err.code === 'P2003') throw new HttpError(404, 'The post or the comment you are replying to no longer exists.');
    throw err;
  }
  res.status(201).json({ comment: toApiComment(created, {}, {}) }); // a new comment has no votes yet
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
