const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const parseId = require('../utils/parseId');

// Casts, removes or switches the logged-in user's vote on one post or comment.
//   field: 'postId' or 'commentId'    value: 1 or -1
//   - no vote yet           -> create it
//   - same value again      -> remove it (clicking the arrow a second time undoes it)
//   - the opposite value    -> switch it
// Returns { score, voteCount, myVote } for the item after the change.
async function applyVote(field, id, userId, value) {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.vote.findFirst({ where: { userId, [field]: id }, select: { id: true, value: true } });

      let myVote;
      if (!existing) {
        // The unique index (user_id, post_id) / (user_id, comment_id) guarantees one row per user per item.
        await tx.vote.create({ data: { userId, [field]: id, value } });
        myVote = value;
      } else if (existing.value === value) {
        await tx.vote.deleteMany({ where: { id: existing.id } });
        myVote = 0;
      } else {
        await tx.vote.updateMany({ where: { id: existing.id }, data: { value } });
        myVote = value;
      }

      // The new totals, read inside the same transaction so they include this change.
      const totals = await tx.vote.aggregate({ where: { [field]: id }, _sum: { value: true }, _count: true });
      return { score: totals._sum.value ?? 0, voteCount: totals._count, myVote };
    });
  } catch (err) {
    // P2002 = unique constraint failed: a second request (e.g. a double click) created the
    // same vote at the same moment. The database refused the duplicate row; tell the client.
    if (err.code === 'P2002') throw new HttpError(409, 'Your vote is already being saved. Refresh and try again.');
    // P2003 = foreign key failed: the post or comment was deleted a moment ago.
    if (err.code === 'P2003') throw new HttpError(404, field === 'postId' ? 'Post not found.' : 'Comment not found.');
    throw err;
  }
}

// POST /api/posts/:id/vote   (logged in) - req.body is { value } from validateVote
async function votePost(req, res) {
  const id = parseId(req.params.id, 'Post');
  const post = await prisma.post.findUnique({ where: { id }, select: { id: true } });
  if (!post) throw new HttpError(404, 'Post not found.');
  res.json(await applyVote('postId', id, req.user.id, req.body.value));
}

// POST /api/comments/:id/vote   (logged in)
async function voteComment(req, res) {
  const id = parseId(req.params.id, 'Comment');
  const comment = await prisma.comment.findUnique({ where: { id }, select: { id: true } });
  if (!comment) throw new HttpError(404, 'Comment not found.');
  res.json(await applyVote('commentId', id, req.user.id, req.body.value));
}

module.exports = { votePost, voteComment };
