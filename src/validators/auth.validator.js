const { z } = require('zod');

const VALID_ROLES = ['ADMIN', 'ANALYST', 'VIEWER'];

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name cannot exceed 100 characters.'),

  email: z
    .string({ required_error: 'Email is required.' })
    .email('Please provide a valid email address.'),

  password: z
    .string({ required_error: 'Password is required.' })
    .min(6, 'Password must be at least 6 characters.'),

  role: z
    .string()
    .refine(val => VALID_ROLES.includes(val), {
      message: 'Role must be one of: ADMIN, ANALYST, VIEWER.',
    })
    .optional(),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required.' })
    .email('Please provide a valid email address.'),

  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password cannot be empty.'),
});

module.exports = { registerSchema, loginSchema };