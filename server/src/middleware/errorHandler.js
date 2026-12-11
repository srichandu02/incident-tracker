const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

// Express recognises error handlers by their four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    return res.status(400).json({ success: false, message });
  }

  if (err.name === 'CastError') {
    return res
      .status(400)
      .json({ success: false, message: `Invalid value for ${err.path}` });
  }

  // Client errors that carry their own status, e.g. malformed JSON from
  // express.json() or our own 404s. 5xx messages may hold internal details,
  // so those fall through to the generic 500 below.
  if (err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
};

module.exports = { notFound, errorHandler };
