const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/apiResponse');

/**
 * Verify the JWT token and attach the decoded user to req.user.
 * Must run before any route that requires authentication.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  // Token must be in format: "Bearer <token>"
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.split(' ')[1]
    : null;

  if (!token) {
    return errorResponse(
      res,
      'Authentication required. Please include a Bearer token in the Authorization header.',
      401
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded contains: { id, email, role, iat, exp }
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return errorResponse(res, 'Your session has expired. Please login again.', 401);
    }
    return errorResponse(res, 'Invalid token. Please login again.', 403);
  }
};

module.exports = { authenticate };
