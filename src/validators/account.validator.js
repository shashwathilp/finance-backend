const { z } = require('zod');

const VALID_ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'INCOME', 'EXPENSE'];

const createAccountSchema = z.object({
  name: z
    .string({ required_error: 'Account name is required.' })
    .trim()
    .min(2, 'Account name must be at least 2 characters.')
    .max(100, 'Account name cannot exceed 100 characters.'),

  type: z
    .string({ required_error: 'Account type is required.' })
    .refine(val => VALID_ACCOUNT_TYPES.includes(val?.toUpperCase()), {
      message: `Account type must be one of: ${VALID_ACCOUNT_TYPES.join(', ')}.`,
    }),

  description: z
    .string()
    .trim()
    .max(500, 'Description cannot exceed 500 characters.')
    .optional(),

  currency: z
    .string()
    .trim()
    .length(3, 'Currency must be a 3-letter code e.g. INR, USD.')
    .optional()
    .default('INR'),
});

const updateAccountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Account name must be at least 2 characters.')
    .max(100, 'Account name cannot exceed 100 characters.')
    .optional(),

  description: z
    .string()
    .trim()
    .max(500, 'Description cannot exceed 500 characters.')
    .optional(),

  currency: z
    .string()
    .trim()
    .length(3, 'Currency must be a 3-letter code e.g. INR, USD.')
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update.' }
);

module.exports = { createAccountSchema, updateAccountSchema };