const prisma = require('../config/db');

// GET /api/tags   (public)
// Every tag with how many posts use it, most-used first, for the frontend's tag filter.
async function listTags(req, res) {
  const rows = await prisma.tag.findMany({
    select: { id: true, name: true, _count: { select: { posts: true } } },
    orderBy: [{ posts: { _count: 'desc' } }, { name: 'asc' }],
  });
  res.json({ tags: rows.map((t) => ({ id: t.id, name: t.name, postCount: t._count.posts })) });
}

module.exports = { listTags };
