// Validation rules for adding a comment. They mirror the database:
// comments.content (the body) must not be blank (comments_content_not_blank_chk).

const BODY_MAX = 10000; // plenty for an answer in Markdown

// POST /api/posts/:id/comments: { body, parentId? }
// parentId is left out (or null) for a top-level comment, and set to reply to a comment.
function validateCreateComment(body) {
  const errors = {};

  // Only the ends are trimmed: spacing inside Markdown matters.
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  if (!text) errors.body = 'Body is required.';
  else if (text.length > BODY_MAX) errors.body = `Body must be at most ${BODY_MAX} characters.`;

  // Accepts 5 or "5"; anything else that isn't null/undefined is an error.
  let parentId = null;
  if (body.parentId !== undefined && body.parentId !== null) {
    const n = typeof body.parentId === 'string' && /^\d+$/.test(body.parentId) ? Number(body.parentId) : body.parentId;
    if (!Number.isSafeInteger(n) || n < 1) errors.parentId = 'parentId must be a positive whole number.';
    else parentId = n;
  }

  return { value: { body: text, parentId }, errors };
}

module.exports = { validateCreateComment, COMMENT_BODY_MAX: BODY_MAX };
