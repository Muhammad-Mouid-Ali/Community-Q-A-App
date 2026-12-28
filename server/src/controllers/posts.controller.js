const prisma = require('../config/db');
const HttpError = require('../utils/httpError');
const parseId = require('../utils/parseId');
const { paginate } = require('../utils/pagination');
const { removeUpload } = require('../middleware/upload');
const { getScores, getMyVotes, myVoteFor } = require('../utils/votes');

// What we load for every post. The author is public information, so only
// non-private fields are selected (no email, no passwordHash).
const postQuery = {
  include: {
    author: { select: { id: true, username: true, avatarUrl: true, role: true } },
    tags: { select: { tag: { select: { name: true } } } },
    _count: { select: { comments: true, votes: true } },
  },
};

// Turns a Prisma post row into the shape the API returns.
// The database column is `content`; the API calls it `body`.
// scores = { postId: score }; myVotes = { postId: 1|-1 }, or null for a visitor.
function toApiPost(post, scores, myVotes) {
  return {
    id: post.id,
    title: post.title,
    body: post.content,
    coverImageUrl: post.coverImageUrl,
    author: post.author,
    tags: post.tags.map((t) => t.tag.name),
    score: scores[post.id] ?? 0, // upvotes minus downvotes
    voteCount: post._count.votes, // how many votes in total
    myVote: myVoteFor(myVotes, post.id), // 1, -1 or 0 for the logged-in user; null for a visitor
    commentCount: post._count.comments,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

// Loads one post in API shape, or throws 404. userId (optional) fills in myVote.
async function loadPost(id, userId) {
  const post = await prisma.post.findUnique({ where: { id }, ...postQuery });
  if (!post) throw new HttpError(404, 'Post not found.');
  const [scores, myVotes] = await Promise.all([getScores('postId', [id]), getMyVotes('postId', userId, [id])]);
  return toApiPost(post, scores, myVotes);
}

// Prisma nested write that links tag names to a post, creating any tag that doesn't exist yet.
function tagLinks(names) {
  return names.map((name) => ({
    tag: { connectOrCreate: { where: { name }, create: { name } } },
  }));
}

// GET /api/posts?page=&limit=&tag=&search=&author=   (public)
async function listPosts(req, res) {
  const where = {};

  // ?search=prisma matches the words anywhere in the title or the body, ignoring case.
  // Prisma turns `contains` + `mode: 'insensitive'` into ILIKE '%prisma%', which the
  // trigram indexes on posts.title and posts.content keep fast. The term is cut to
  // 100 characters so a huge query string can't make the search slow.
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  if (search) {
    // In ILIKE, % means "any text" and _ means "any one character". Prisma passes them
    // through, so ?search=% would match every post. A backslash in front makes Postgres
    // treat them (and a backslash itself) as plain characters.
    const term = search.replace(/[\\%_]/g, '\\$&');
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { content: { contains: term, mode: 'insensitive' } },
    ];
  }

  // ?tag=react keeps only posts linked to that tag. The name is cleaned the same
  // way as when tags are saved, so ?tag=React or ?tag=%20react%20 work too.
  // An unknown tag simply gives an empty list.
  const tag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : '';
  if (tag) where.tags = { some: { tag: { name: tag } } };

  // ?author=mouid keeps only that user's posts (usernames are stored lowercase).
  // An unknown username simply gives an empty list.
  const author = typeof req.query.author === 'string' ? req.query.author.trim().toLowerCase() : '';
  if (author) where.author = { username: author };

  // paginate passes `where` to both findMany and count, so total respects the filter.
  const result = await paginate(prisma.post, req.query, {
    ...postQuery,
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], // newest first; id breaks ties
  });
  const ids = result.data.map((p) => p.id);
  const [scores, myVotes] = await Promise.all([getScores('postId', ids), getMyVotes('postId', req.user?.id, ids)]);
  res.json({ ...result, data: result.data.map((p) => toApiPost(p, scores, myVotes)) });
}

// GET /api/posts/:id   (public; myVote is filled in when a valid token is sent)
async function getPost(req, res) {
  const post = await loadPost(parseId(req.params.id, 'Post'), req.user?.id);
  res.json({ post });
}

// POST /api/posts   (logged in) - req.body is { title, body, tags } from validateCreatePost
async function createPost(req, res) {
  const { title, body, tags } = req.body;
  const created = await prisma.post.create({
    data: {
      title,
      content: body,
      authorId: req.user.id, // always the logged-in user, never taken from the body
      tags: { create: tagLinks(tags) },
    },
    select: { id: true },
  });
  res.status(201).json({ post: await loadPost(created.id, req.user.id) });
}

// Finds the post's author and cover, or 404. Used by the permission checks below.
async function findPostOwner(id) {
  const post = await prisma.post.findUnique({ where: { id }, select: { authorId: true, coverImageUrl: true } });
  if (!post) throw new HttpError(404, 'Post not found.');
  return post;
}
async function findAuthorId(id) {
  return (await findPostOwner(id)).authorId;
}

// PATCH /api/posts/:id   (owner or superadmin) - req.body has any of { title, body, tags }
async function updatePost(req, res) {
  const id = parseId(req.params.id, 'Post');
  const authorId = await findAuthorId(id);
  if (authorId !== req.user.id && req.user.role !== 'SUPERADMIN') {
    throw new HttpError(403, 'Only the author or the superadmin can edit this post.');
  }

  const { title, body, tags } = req.body;
  const data = {};
  if (title !== undefined) data.title = title;
  if (body !== undefined) data.content = body;
  // Replacing tags: remove every current link, then link the new list.
  if (tags !== undefined) data.tags = { deleteMany: {}, create: tagLinks(tags) };

  await prisma.post.update({ where: { id }, data });
  res.json({ post: await loadPost(id, req.user.id) });
}

// DELETE /api/posts/:id   (owner or superadmin)
// Role table: users and admins delete their own posts only; the superadmin any post.
// (Admins can still delete any comment, see comments.controller.js.)
async function deletePost(req, res) {
  const id = parseId(req.params.id, 'Post');
  const { authorId, coverImageUrl } = await findPostOwner(id);
  if (authorId !== req.user.id && req.user.role !== 'SUPERADMIN') {
    throw new HttpError(403, 'Only the author or the superadmin can delete this post.');
  }

  // The database cascades the delete to the post's comments, votes, post_tags and notifications.
  // deleteMany doesn't throw if someone else deleted it a moment ago.
  await prisma.post.deleteMany({ where: { id } });
  await removeUpload(coverImageUrl); // the cover image file goes too
  res.status(204).end();
}

// Middleware for POST /api/posts/:id/cover: the cover is part of editing a post, so the
// same people may change it: the post's author or the superadmin.
// It runs BEFORE the upload, so nobody else's file is ever written to disk.
async function requirePostEditor(req, res, next) {
  const id = parseId(req.params.id, 'Post');
  const post = await findPostOwner(id);
  if (post.authorId !== req.user.id && req.user.role !== 'SUPERADMIN') {
    throw new HttpError(403, 'Only the author or the superadmin can change this post\'s cover image.');
  }
  req.post = { id, ...post };
  next();
}

// POST /api/posts/:id/cover   (author or superadmin; multipart field "image")
async function uploadCover(req, res) {
  const { id, coverImageUrl: oldUrl } = req.post;
  try {
    await prisma.post.update({ where: { id }, data: { coverImageUrl: req.file.url } });
  } catch (err) {
    await removeUpload(req.file.url); // don't leave an orphan file if saving the URL failed
    throw err;
  }
  await removeUpload(oldUrl); // replacing a cover deletes the old file
  res.json({ post: await loadPost(id, req.user.id) });
}

module.exports = { listPosts, getPost, createPost, updatePost, deletePost, requirePostEditor, uploadCover };
