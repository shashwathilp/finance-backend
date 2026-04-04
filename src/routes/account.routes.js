const express = require('express');
const router = express.Router();
const accountController = require('../controllers/account.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/role.middleware');

/**
 * POST /api/accounts
 * Who can: ADMIN, ANALYST
 * Why not VIEWER: Viewers are read-only — they cannot create financial records.
 */
router.post(
  '/',
  authenticate,
  requirePermission('accounts:create'),
  accountController.create
);

/**
 * GET /api/accounts
 * Who can: ADMIN, ANALYST, VIEWER
 * Why all roles: All roles need visibility into accounts to understand the financial picture.
 */
router.get(
  '/',
  authenticate,
  requirePermission('accounts:read'),
  accountController.getAll
);

/**
 * GET /api/accounts/:id
 * Who can: ADMIN, ANALYST, VIEWER
 */
router.get(
  '/:id',
  authenticate,
  requirePermission('accounts:read'),
  accountController.getById
);

/**
 * PUT /api/accounts/:id
 * Who can: ADMIN (any), ANALYST (own only — checked inside service)
 * Why not VIEWER: Read-only role.
 */
router.put(
  '/:id',
  authenticate,
  requirePermission('accounts:update'),
  accountController.update
);

/**
 * DELETE /api/accounts/:id
 * Who can: ADMIN only
 * Why not ANALYST: Deletion is a destructive operation. Only Admins should
 * be able to remove financial accounts from the system.
 */
router.delete(
  '/:id',
  authenticate,
  requirePermission('accounts:delete'),
  accountController.remove
);

/**
 * PATCH /api/accounts/:id/reactivate
 * Who can: ADMIN only
 * Restores a soft-deleted account back to active status.
 */
router.patch(
  '/:id/reactivate',
  authenticate,
  requirePermission('accounts:delete'), // reuse admin-level permission
  accountController.reactivate
);

module.exports = router;
