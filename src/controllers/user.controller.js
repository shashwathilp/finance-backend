const { ZodError } = require('zod');
const userService = require('../services/user.service');
const { updateUserSchema } = require('../validators/user.validator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const getZodMessage = (err) =>
  err.errors?.[0]?.message || 'Validation failed. Please check your input.';

const getAll = async (req, res) => {
  try {
    const result = await userService.getAll(req.query);
    return successResponse(res, result, 'Users retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to retrieve users.', 400);
  }
};

const getById = async (req, res) => {
  try {
    const user = await userService.getById(req.params.id);
    return successResponse(res, user);
  } catch (err) {
    return errorResponse(res, err.message || 'User not found.', 404);
  }
};

const update = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const validatedData = updateUserSchema.parse(req.body);
    const user = await userService.update(req.params.id, validatedData, req.user);
    return successResponse(res, user, 'User updated successfully.');
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    return errorResponse(res, err.message || 'Failed to update user.', 400);
  }
};

const deactivate = async (req, res) => {
  try {
    const result = await userService.deactivate(req.params.id, req.user);
    return successResponse(res, result, result.message);
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to deactivate user.', 400);
  }
};

const reactivate = async (req, res) => {
  try {
    const result = await userService.reactivate(req.params.id);
    return successResponse(res, result, 'User reactivated successfully.');
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to reactivate user.', 400);
  }
};

module.exports = { getAll, getById, update, deactivate, reactivate };
