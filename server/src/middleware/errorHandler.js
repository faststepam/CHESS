export function errorHandler(error, req, res, next) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  const status = Number.isInteger(error?.status) ? error.status : 500;
  const payload = {
    message: status >= 500 ? 'Internal server error.' : error?.message || 'Request failed.'
  };

  if (Array.isArray(error?.errors) && error.errors.length > 0) {
    payload.errors = error.errors;
  }

  return res.status(status).json(payload);
}