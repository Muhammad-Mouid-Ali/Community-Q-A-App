const HttpError = require('./httpError');

// Turns an :id from the URL into a positive whole number, or throws a 400.
// `label` names the thing in the message, e.g. parseId(req.params.id, 'Post').
function parseId(raw, label = 'Id') {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, `${label} id must be a positive whole number.`);
  }
  return id;
}

module.exports = parseId;
