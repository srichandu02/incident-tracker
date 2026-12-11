const mongoose = require('mongoose');

// Rejects ids that are not 24-character hex strings. (isValidObjectId would
// also accept any 12-character string, such as "aaaaaaaaaaaa".)
const validateObjectId = (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid incident ID' });
  }
  next();
};

module.exports = validateObjectId;
