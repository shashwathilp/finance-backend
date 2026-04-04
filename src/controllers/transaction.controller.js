const { ZodError } = require('zod');
const transactionService = require('../services/transaction.service');
const { createTransactionSchema, updateTransactionSchema } = require('../validators/transaction.validator');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const getZodMessage = (err) =>
  err.errors?.[0]?.message || 'Validation failed. Please check your input.';

const create = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const body = {
      ...req.body,
      amount:    Number(req.body.amount),
      accountId: Number(req.body.accountId),
    };
    const validated = createTransactionSchema.parse(body);
    const transaction = await transactionService.create(validated, req.user.id);
    return successResponse(res, transaction, 'Transaction created successfully.', 201);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    return errorResponse(res, err.message || 'Failed to create transaction.', 400);
  }
};

const getAll = async (req, res) => {
  try {
    const result = await transactionService.getAll(req.query);
    return successResponse(res, result, 'Transactions retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to retrieve transactions.', 400);
  }
};

const getById = async (req, res) => {
  try {
    const transaction = await transactionService.getById(req.params.id);
    return successResponse(res, transaction, 'Transaction retrieved.');
  } catch (err) {
    return errorResponse(res, err.message || 'Transaction not found.', 404);
  }
};

const update = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const validated = updateTransactionSchema.parse(req.body);
    const transaction = await transactionService.update(req.params.id, validated, req.user);
    return successResponse(res, transaction, 'Transaction updated successfully.');
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    if (err.message?.includes('Access denied')) return errorResponse(res, err.message, 403);
    return errorResponse(res, err.message || 'Failed to update transaction.', 400);
  }
};

const remove = async (req, res) => {
  try {
    const result = await transactionService.remove(req.params.id);
    return successResponse(res, result, result.message);
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to delete transaction.', 400);
  }
};

module.exports = { create, getAll, getById, update, remove };
