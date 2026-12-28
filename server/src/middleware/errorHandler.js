// 404 for any route that was not matched
function notFound(req, res, next) {
  const err = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
}

// Central error handler: must keep all four arguments so Express treats it as one
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  // The stack trace shows file paths and code, so it is sent only when NODE_ENV=development
  // is set on purpose. Unset, or anything else, means no stack (it is still logged below).
  const isDev = process.env.NODE_ENV === 'development';

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    error: {
      message: status >= 500 && isProd ? 'Internal server error' : err.message,
      // Per-field messages from validation (400) or conflicts (409), if any
      ...(err.details ? { details: err.details } : {}),
      ...(isDev ? { stack: err.stack } : {}),
    },
  });
}

module.exports = { notFound, errorHandler };
