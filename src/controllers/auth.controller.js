const { ZodError } = require('zod');
const authService = require('../services/auth.service');
const { registerSchema, loginSchema } = require('../validators/auth.validator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const getZodMessage = (err) =>
  err.errors?.[0]?.message || 'Validation failed. Please check your input.';

const register = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const validatedData = registerSchema.parse(req.body);
    const requestingRole = req.user ? req.user.role : 'public';
    const user = await authService.register(validatedData, requestingRole);
    return successResponse(res, user, 'Account created successfully.', 201);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    return errorResponse(res, err.message || 'Registration failed.', 400);
  }
};

const login = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return errorResponse(res, 'Request body is missing or not valid JSON.', 400);
    }
    const validatedData = loginSchema.parse(req.body);
    const result = await authService.login(validatedData);
    return successResponse(res, result, 'Login successful.');
  } catch (err) {
    if (err instanceof ZodError) return errorResponse(res, getZodMessage(err), 400);
    return errorResponse(res, err.message || 'Login failed.', 401);
  }
};

const me = async (req, res) => {
  try {
    const profile = await authService.getProfile(req.user.id);
    return successResponse(res, profile, 'Profile retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 404);
  }
};

module.exports = { register, login, me };
