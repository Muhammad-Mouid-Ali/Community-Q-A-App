const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const HttpError = require('../utils/httpError');

// Builds a per-user rate limiter. Put it AFTER authenticate, so req.user is set:
// each logged-in user gets their own allowance (key "user:<id>"). If there is no
// user, it falls back to the client's IP address (key "ip:<address>").
//
// `action` is used in the 429 message, e.g. "posts" -> "You can create at most 10 posts per minute."
//
// Counts live in memory, so they reset when the server restarts, and each server
// process counts separately. That's fine for one server; several servers would need
// a shared store such as Redis.
function createUserRateLimiter({ limit, windowMs = 60 * 1000, action }) {
  const windowText = windowMs === 60 * 1000 ? 'minute' : `${Math.round(windowMs / 1000)} seconds`;

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8', // sends RateLimit / RateLimit-Policy headers so clients can see what's left
    legacyHeaders: false,
    // ipKeyGenerator groups IPv6 addresses by network, so one user can't dodge
    // the limit by rotating through the many addresses their provider gives them.
    keyGenerator: (req) => (req.user ? `user:${req.user.id}` : `ip:${ipKeyGenerator(req.ip)}`),
    // Send the 429 through the central error handler, so it has the same JSON shape as every other error.
    handler: (req, res, next, options) => {
      const resetTime = req.rateLimit && req.rateLimit.resetTime;
      const seconds = resetTime ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000)) : Math.ceil(options.windowMs / 1000);
      next(new HttpError(429, `Too many requests: you can create at most ${limit} ${action} per ${windowText}. Try again in ${seconds} seconds.`));
    },
  });
}

// POST /api/posts: 10 new posts per minute per user. Comments will get their own limiter from the same factory.
const createPostLimiter = createUserRateLimiter({ limit: 10, action: 'posts' });

// Each limiter keeps its own counters, so comments don't use up the posts allowance.
const createCommentLimiter = createUserRateLimiter({ limit: 10, action: 'comments' });

module.exports = { createUserRateLimiter, createPostLimiter, createCommentLimiter };
