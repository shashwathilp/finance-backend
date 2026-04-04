const express = require('express');
const router = express.Router();
const { ROLE_DESCRIPTIONS } = require('../config/permissions');
const { successResponse } = require('../utils/apiResponse');

/**
 * GET /api/roles
 * Public endpoint — no auth required.
 * Returns the full permissions matrix for all roles.
 */
router.get('/', (req, res) => {
  return successResponse(res, ROLE_DESCRIPTIONS, 'Available roles and their permissions.');
});

module.exports = router;