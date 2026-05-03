function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const err = new Error(result.error.issues.map((i) => i.message).join(", "));
      err.statusCode = 400;
      return next(err);
    }
    req.body = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const err = new Error(result.error.issues.map((i) => i.message).join(", "));
      err.statusCode = 400;
      return next(err);
    }
    req.query = result.data;
    return next();
  };
}

module.exports = { validateBody, validateQuery };

