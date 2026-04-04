const { can, ROLE_DESCRIPTIONS } = require('../config/permissions');
const { errorResponse } = require('../utils/apiResponse');

/**
 * Middleware: Allow only specific roles.
 * Usage: router.post('/accounts', authenticate, authorize('ADMIN', 'ANALYST'), controller.create)
 *
 * @param {...string} allowedRoles - Role names that are permitted
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required. Please login first.', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(
        res,
        `Access denied. This action requires one of the following roles: ${allowedRoles.join(', ')}. Your current role is: ${req.user.role}.`,
        403
      );
    }

    next();
  };
};

/**
 * Middleware: Use the central permissions matrix.
 * This is the PREFERRED approach — it ties route protection to the
 * permissions.js config, keeping everything in sync.
 *
 * Usage: router.post('/accounts', authenticate, requirePermission('accounts:create'), controller.create)
 *
 * @param {string} action - The permission key from permissions.js e.g. 'accounts:create'
 */
const requirePermission = (action) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required. Please login first.', 401);
    }

    if (!can(req.user.role, action)) {
      return errorResponse(
        res,
        `Access denied. Your role (${req.user.role}) does not have permission for: "${action}". ` +
        `Contact an administrator if you need access.`,
        403
      );
    }

    next();
  };
};

/**
 * Middleware: Ensure the requesting user is operating on their own resource
 * OR is an Admin (who can access everything).
 *
 * Usage: For routes where Analysts can only edit their own records.
 * The route handler must set req.resourceOwnerId before this middleware,
 * OR this can be called from within the service layer.
 *
 * @param {Function} getOwnerId - Async function that receives (req) and returns the resource owner's userId
 */
const requireOwnershipOrAdmin = (getOwnerId) => {
  return async (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required.', 401);
    }

    // Admins bypass ownership check
    if (req.user.role === 'ADMIN') {
      return next();
    }

    try {
      const ownerId = await getOwnerId(req);

      if (ownerId !== req.user.id) {
        return errorResponse(
          res,
          'Access denied. You can only modify resources you created.',
          403
        );
      }

      next();
    } catch (err) {
      return errorResponse(res, err.message, 404);
    }
  };
};

module.exports = { authorize, requirePermission, requireOwnershipOrAdmin };
