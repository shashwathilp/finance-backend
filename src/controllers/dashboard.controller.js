const dashboardService = require('../services/dashboard.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * GET /api/dashboard
 * Full dashboard — all data in one call (summary + trends + activity + accounts).
 * This is the main endpoint a frontend dashboard would call on page load.
 */
const getFullDashboard = async (req, res) => {
  try {
    const data = await dashboardService.getFullSummary();
    return successResponse(res, data, 'Dashboard data retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message);
  }
};

/**
 * GET /api/dashboard/summary
 * Just the high-level totals: total income, expense, net balance.
 */
const getSummary = async (req, res) => {
  try {
    const summary = await dashboardService.getSummary();
    return successResponse(res, summary, 'Financial summary retrieved.');
  } catch (err) {
    return errorResponse(res, err.message);
  }
};

/**
 * GET /api/dashboard/categories
 * Category-wise breakdown. Supports: ?type=DEBIT&months=3
 */
const getCategoryBreakdown = async (req, res) => {
  try {
    const data = await dashboardService.getCategoryBreakdown(req.query);
    return successResponse(res, data, 'Category breakdown retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

/**
 * GET /api/dashboard/trends
 * Monthly income vs expense trend. Supports: ?months=6
 */
const getMonthlyTrends = async (req, res) => {
  try {
    const data = await dashboardService.getMonthlyTrends(req.query);
    return successResponse(res, data, 'Monthly trends retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

/**
 * GET /api/dashboard/recent
 * Recent activity feed. Supports: ?limit=10
 */
const getRecentActivity = async (req, res) => {
  try {
    const data = await dashboardService.getRecentActivity(req.query);
    return successResponse(res, data, 'Recent activity retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

/**
 * GET /api/dashboard/accounts
 * Account-wise balance summary.
 */
const getAccountSummary = async (req, res) => {
  try {
    const data = await dashboardService.getAccountSummary();
    return successResponse(res, data, 'Account summary retrieved.');
  } catch (err) {
    return errorResponse(res, err.message);
  }
};

module.exports = {
  getFullDashboard,
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentActivity,
  getAccountSummary,
};
