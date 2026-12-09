// An Error that carries an HTTP status (and optional per-field details).
// Throw it from any route or middleware; the central error handler turns it
// into a JSON response with that status.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    if (details) this.details = details;
  }
}

module.exports = HttpError;
