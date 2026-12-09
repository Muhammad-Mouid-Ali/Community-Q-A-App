const HttpError = require('../utils/httpError');

// Runs a validator over req.body before the controller.
// A validator returns { value, errors }:
//   - value:  the cleaned body (only known fields, trimmed/normalised)
//   - errors: { field: 'message' }, empty when the body is valid
// On errors we answer 400 with the per-field messages; otherwise req.body is
// replaced by the cleaned value, so unknown fields (e.g. "role") never reach the controller.
function validate(validator) {
  return (req, res, next) => {
    const { value, errors } = validator(req.body ?? {});
    if (Object.keys(errors).length > 0) {
      return next(new HttpError(400, 'Validation failed', errors));
    }
    req.body = value;
    next();
  };
}

module.exports = validate;
