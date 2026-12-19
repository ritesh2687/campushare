const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively detects MongoDB operator injection keys ('$'), null bytes,
 * and prototype-pollution keys in objects and arrays before validation.
 */
function hasUnsafeKeys(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasUnsafeKeys);
  }

  for (const key of Object.getOwnPropertyNames(value)) {
    if (key.startsWith('$') || key.includes('\0') || BLOCKED_KEYS.has(key)) {
      return true;
    }
    if (hasUnsafeKeys(value[key])) {
      return true;
    }
  }

  return false;
}

/**
 * Reusable Zod validation middleware for 'body' or 'query'.
 * Rejects MongoDB '$' operator injection and returns clean field-level 400 errors.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const payload = source === 'query' ? req.query : req.body;

    if (hasUnsafeKeys(payload)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid characters or operator syntax detected in request.',
        errors: [
          {
            field: source,
            message: 'Unsafe object keys are not allowed.',
          },
        ],
      });
    }

    const result = schema.safeParse(payload ?? {});

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : source,
        message: issue.message,
      }));

      return res.status(400).json({
        success: false,
        message: errors[0]?.message || 'Validation failed.',
        errors,
      });
    }

    if (source === 'query') {
      // Express 5 defines req.query as a read-only getter; store parsed query separately.
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }

    return next();
  };
}
