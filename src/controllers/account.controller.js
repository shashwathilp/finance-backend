const { ZodError } = require('zod');
const accountService = require('../services/account.service');
const { createAccountSchema, updateAccountSchema } = require('../validators/account.validator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const getZodMessage = (err) =>
  err.errors?.[0]?.message || 'Validation failed. Please check your input.';

const create = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const validatedData = createAccountSchema.parse(req.body);
    const account = await accountService.create(validatedData, req.user.id);
    return successResponse(res, account, 'Account created successfully.', 201);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    return errorResponse(res, err.message || 'Failed to create account.', 400);
  }
};

const getAll = async (req, res) => {
  try {
    const result = await accountService.getAll(req.query, req.user);
    return successResponse(res, result, 'Accounts retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to retrieve accounts.', 400);
  }
};

const getById = async (req, res) => {
  try {
    const account = await accountService.getById(req.params.id);
    return successResponse(res, account, 'Account retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message || 'Account not found.', 404);
  }
};

const update = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const validatedData = updateAccountSchema.parse(req.body);
    const account = await accountService.update(req.params.id, validatedData, req.user);
    return successResponse(res, account, 'Account updated successfully.');
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    if (err.message?.includes('Access denied')) return errorResponse(res, err.message, 403);
    return errorResponse(res, err.message || 'Failed to update account.', 400);
  }
};

const remove = async (req, res) => {
  try {
    const result = await accountService.remove(req.params.id, req.user);
    return successResponse(res, result, result.message);
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to delete account.', 400);
  }
};

const reactivate = async (req, res) => {
  try {
    const account = await accountService.reactivate(req.params.id);
    return successResponse(res, account, 'Account reactivated successfully.');
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to reactivate account.', 400);
  }
};

module.exports = { create, getAll, getById, update, remove, reactivate };
