// POST /api/posts/:id/vote and /api/comments/:id/vote: { value: 1 } or { value: -1 }.
// Mirrors the votes_value_chk CHECK in the database.
function validateVote(body) {
  const errors = {};
  if (body.value !== 1 && body.value !== -1) {
    errors.value = 'value must be 1 (upvote) or -1 (downvote).';
  }
  return { value: { value: body.value }, errors };
}

module.exports = { validateVote };
