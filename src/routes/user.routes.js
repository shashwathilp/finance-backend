const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/role.middleware');

// All user management routes require ADMIN role
router.get('/',    authenticate, requirePermission('users:read'),       userController.getAll);
router.get('/:id', authenticate, requirePermission('users:read'),       userController.getById);
router.put('/:id', authenticate, requirePermission('users:update'),     userController.update);
router.patch('/:id/deactivate',  authenticate, requirePermission('users:deactivate'), userController.deactivate);
router.patch('/:id/reactivate',  authenticate, requirePermission('users:deactivate'), userController.reactivate);

module.exports = router;
