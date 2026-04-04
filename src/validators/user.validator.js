const { z } = require('zod');

const updateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name cannot exceed 100 characters.')
    .optional(),

  role: z
  .string().refine(val => ['ADMIN', 'ANALYST', 'VIEWER']
    .includes(val),
      { message: 'Role must be one of: ADMIN, ANALYST, VIEWER.' }
    )
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field (name or role) must be provided.' }
);

module.exports = { updateUserSchema };
