// Validation rules for the /api/posts routes. They mirror the database:
// posts.title is VARCHAR(200) and must not be blank, posts.content (the body)
// must not be blank, and tag names must match the tags_name_format_chk CHECK.

const TITLE_MIN = 5;
const TITLE_MAX = 200;
const BODY_MAX = 50000; // generous for Markdown, but stops someone posting megabytes
const TAGS_MAX = 5;
const TAG_RE = /^[a-z0-9][a-z0-9+#.-]{0,49}$/; // e.g. react, node.js, c#, c++

function checkTitle(raw, errors) {
  const title = typeof raw === 'string' ? raw.trim() : '';
  if (!title) errors.title = 'Title is required.';
  else if (title.length < TITLE_MIN || title.length > TITLE_MAX) {
    errors.title = `Title must be ${TITLE_MIN}-${TITLE_MAX} characters.`;
  }
  return title;
}

function checkBody(raw, errors) {
  // Only the ends are trimmed: spacing inside Markdown matters.
  const body = typeof raw === 'string' ? raw.trim() : '';
  if (!body) errors.body = 'Body is required.';
  else if (body.length > BODY_MAX) errors.body = `Body must be at most ${BODY_MAX} characters.`;
  return body;
}

// Tags are optional. Each one is trimmed and lowercased, duplicates are dropped,
// and the result must be a list of at most 5 valid names. [] means "no tags".
function checkTags(raw, errors) {
  if (!Array.isArray(raw) || raw.some((t) => typeof t !== 'string')) {
    errors.tags = 'Tags must be a list of names.';
    return [];
  }
  const tags = [...new Set(raw.map((t) => t.trim().toLowerCase()).filter(Boolean))];
  if (tags.length > TAGS_MAX) {
    errors.tags = `A post can have at most ${TAGS_MAX} tags.`;
  } else if (!tags.every((t) => TAG_RE.test(t))) {
    errors.tags = 'Each tag must be 1-50 characters: letters, numbers and + # . - (starting with a letter or number).';
  }
  return tags;
}

// POST /api/posts: title and body are required, tags optional.
function validateCreatePost(body) {
  const errors = {};
  const value = {
    title: checkTitle(body.title, errors),
    body: checkBody(body.body, errors),
    tags: body.tags === undefined ? [] : checkTags(body.tags, errors),
  };
  return { value, errors };
}

// PATCH /api/posts/:id: any of title, body, tags; fields left out stay as they are.
function validateUpdatePost(body) {
  const errors = {};
  const value = {};
  if (body.title !== undefined) value.title = checkTitle(body.title, errors);
  if (body.body !== undefined) value.body = checkBody(body.body, errors);
  if (body.tags !== undefined) value.tags = checkTags(body.tags, errors);
  if (Object.keys(errors).length === 0 && Object.keys(value).length === 0) {
    errors.fields = 'Send at least one of: title, body, tags.';
  }
  return { value, errors };
}

module.exports = { validateCreatePost, validateUpdatePost };
