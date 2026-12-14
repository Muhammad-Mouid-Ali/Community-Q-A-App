// Vote helpers shared by posts and comments. `field` is 'postId' or 'commentId'.
const prisma = require('../config/db');

// Adds up the +1/-1 votes of each item in one query: { id: score }.
async function getScores(field, ids) {
  if (ids.length === 0) return {};
  const rows = await prisma.vote.groupBy({
    by: [field],
    where: { [field]: { in: ids } },
    _sum: { value: true },
  });
  return Object.fromEntries(rows.map((r) => [r[field], r._sum.value ?? 0]));
}

// The logged-in user's own vote on each item: { id: 1 | -1 }. Items they didn't vote on are missing.
// Returns null when nobody is logged in, so the API can say "unknown" instead of "no vote".
async function getMyVotes(field, userId, ids) {
  if (!userId) return null;
  if (ids.length === 0) return {};
  const rows = await prisma.vote.findMany({
    where: { userId, [field]: { in: ids } },
    select: { [field]: true, value: true },
  });
  return Object.fromEntries(rows.map((r) => [r[field], r.value]));
}

// What the API shows as myVote: 1, -1 or 0 when logged in; null for a visitor.
function myVoteFor(myVotes, id) {
  return myVotes ? (myVotes[id] ?? 0) : null;
}

module.exports = { getScores, getMyVotes, myVoteFor };
