const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'pathpilot_super_secret_jwt_key_2026';

/**
 * JWT Authentication Middleware
 * Enforces valid Bearer JWT on protected API Gateway routes.
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access denied. Bearer token missing in Authorization header.',
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Invalid or expired access token.',
        details: err.message,
      });
    }

    req.user = user;
    next();
  });
}

/**
 * Optional Authentication Middleware
 * Populates req.user if token is present and valid, but does not block unauthenticated requests.
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (!err && user) {
      req.user = user;
    } else {
      req.user = null;
    }
    next();
  });
}

module.exports = {
  authenticateToken,
  optionalAuth,
};

