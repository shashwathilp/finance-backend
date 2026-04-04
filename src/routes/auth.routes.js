const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/role.middleware');

// Public: self-registration (always creates VIEWER)
router.post('/register', authController.register);

// Admin only: register a user with a specific role
router.post(
  '/admin/register',
  authenticate,
  requirePermission('users:create'),
  authController.register
);

// Public: login
router.post('/login', authController.login);

// Protected: get own profile
router.get('/me', authenticate, authController.me);

module.exports = router;
