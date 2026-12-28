// Pagination shared by all list endpoints.
// Usually: res.json(await paginate(prisma.post, req.query, { where, orderBy }))
// For custom queries use getPagination() for skip/take and buildPage() for the response.

const prisma = require('../config/db');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// Turns a query-string value into a whole number >= 1, or returns the fallback.
// "abc", "", "0", "-3" and "2.5" all fall back, so a bad value never breaks a list.
function toPositiveInt(value, fallback) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return fallback;
  const n = Number(value);
  return n >= 1 && Number.isSafeInteger(n) ? n : fallback;
}

// Reads ?page and ?limit from req.query.
// Returns the page/limit actually used, plus skip/take ready for Prisma's findMany.
function getPagination(query = {}) {
  const page = toPositiveInt(query.page, DEFAULT_PAGE);
  const limit = Math.min(toPositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

// Wraps one page of rows in the shape every list endpoint returns.
function buildPage(data, total, { page, limit }) {
  return {
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit), // 0 when there are no rows at all
  };
}

// Runs findMany (this page) and count (all matching rows) together and builds the response.
// `model` is a Prisma delegate such as prisma.post; `args` are normal findMany options.
async function paginate(model, query, args = {}) {
  const p = getPagination(query);
  // Both queries run in one transaction so total matches the rows we returned.
  const [data, total] = await prisma.$transaction([
    model.findMany({ ...args, skip: p.skip, take: p.take }),
    model.count({ where: args.where }),
  ]);
  return buildPage(data, total, p);
}

module.exports = { getPagination, buildPage, paginate, DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT };
