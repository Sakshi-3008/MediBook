export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errors(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 11000) {
    const isEmail = Boolean(err.keyPattern?.email) || String(err.message || '').includes('email');
    return res.status(409).json({
      message: isEmail ? 'An account with this email already exists' : 'That record already exists'
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier' });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {})
      .map((item) => item.message)
      .filter(Boolean);
    return res.status(400).json({
      message: messages[0] || 'Invalid input values'
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image must be 4 MB or smaller' });
  }

  if (String(err.code || '').startsWith('LIMIT_')) {
    return res.status(400).json({ message: err.message || 'File upload limit exceeded' });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request payload' });
  }

  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) {
    console.error(err);
    return res.status(500).json({
      message: 'Something went wrong on the server. Please try again.'
    });
  }

  return res.status(status).json({
    message: err.message || 'Request failed'
  });
}
