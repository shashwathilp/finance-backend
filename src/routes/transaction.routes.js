const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transaction.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/role.middleware');

// IMPORTANT: Specific paths must be declared BEFORE parameterized paths.
// If /:id came first, Express would match "/summary" as id="summary" and fail.

/**
 * POST /api/transactions
 * Who: ADMIN, ANALYST
 */
router.post(
  '/',
  authenticate,
  requirePermission('transactions:create'),
  transactionController.create
);

/**
 * GET /api/transactions
 * Who: ADMIN, ANALYST, VIEWER
 * Supports filters: ?type=CREDIT&category=Salary&startDate=...&endDate=...&search=...&page=1&limit=10
 */
router.get(
  '/',
  authenticate,
  requirePermission('transactions:read'),
  transactionController.getAll
);

/**
 * GET /api/transactions/:id
 * Who: ADMIN, ANALYST, VIEWER
 */
router.get(
  '/:id',
  authenticate,
  requirePermission('transactions:read'),
  transactionController.getById
);

/**
 * PUT /api/transactions/:id
 * Who: ADMIN (any), ANALYST (own only — enforced in service)
 * Note: Only category, description, and date are updatable.
 * Amount and type are immutable after creation (financial integrity).
 */
router.put(
  '/:id',
  authenticate,
  requirePermission('transactions:update'),
  transactionController.update
);

/**
 * DELETE /api/transactions/:id
 * Who: ADMIN only
 * Performs soft delete — record is preserved for audit.
 */
router.delete(
  '/:id',
  authenticate,
  requirePermission('transactions:delete'),
  transactionController.remove
);

module.exports = router;
