const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/role.middleware');

// All dashboard routes require login + 'dashboard:read' permission (all roles have this)
const dashboardAccess = [authenticate, requirePermission('dashboard:read')];

router.get('/',           ...dashboardAccess, dashboardController.getFullDashboard);
router.get('/summary',    ...dashboardAccess, dashboardController.getSummary);
router.get('/categories', ...dashboardAccess, dashboardController.getCategoryBreakdown);
router.get('/trends',     ...dashboardAccess, dashboardController.getMonthlyTrends);
router.get('/recent',     ...dashboardAccess, dashboardController.getRecentActivity);
router.get('/accounts',   ...dashboardAccess, dashboardController.getAccountSummary);

module.exports = router;