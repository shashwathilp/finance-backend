const { z } = require('zod');

const VALID_TYPES = ['CREDIT', 'DEBIT'];

const createTransactionSchema = z.object({
  amount: z
    .number({ required_error: 'Amount is required.', invalid_type_error: 'Amount must be a number.' })
    .positive('Amount must be a positive number greater than 0.'),

  type: z
    .string({ required_error: 'Type is required.' })
    .refine(val => VALID_TYPES.includes(val?.toUpperCase()), {
      message: `Type must be one of: ${VALID_TYPES.join(', ')}.`,
    }),

  category: z
    .string({ required_error: 'Category is required.' })
    .trim()
    .min(1, 'Category cannot be empty.')
    .max(50, 'Category cannot exceed 50 characters.'),

  description: z
    .string()
    .trim()
    .max(500, 'Description cannot exceed 500 characters.')
    .optional(),

  accountId: z
    .number({ required_error: 'Account ID is required.', invalid_type_error: 'Account ID must be a number.' })
    .int('Account ID must be an integer.')
    .positive('Account ID must be a positive integer.'),

  date: z
    .string({ required_error: 'Date is required.' })
    .min(1, 'Date is required.'),
});

const updateTransactionSchema = z.object({
  category: z.string().trim().min(1).max(50).optional(),
  description: z.string().trim().max(500).optional(),
  date: z.string().min(1).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update.' }
);

module.exports = { createTransactionSchema, updateTransactionSchema };