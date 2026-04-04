const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prismaClient');

/**
 * Register a new user.
 * @param {object} data - { name, email, password, role? }
 * @param {string} requestingRole - Role of the user making the request ('public' if unauthenticated)
 */
const register = async ({ name, email, password, role }, requestingRole = 'public') => {
  // Check for duplicate email
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  // Role protection: only Admins can assign non-VIEWER roles
  let assignedRole = 'VIEWER'; // Default — least privilege
  if (role && role !== 'VIEWER') {
    if (requestingRole !== 'ADMIN') {
      throw new Error(
        `Only administrators can assign the "${role}" role. ` +
        `Your account will be created as VIEWER. Contact an admin to change your role.`
      );
    }
    assignedRole = role;
  } else if (role === 'VIEWER') {
    assignedRole = 'VIEWER';
  }

  // Hash the password — NEVER store plain text passwords
  // bcrypt salt rounds = 10: a good balance of security and performance
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email, password: hashedPassword, role: assignedRole },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    // Note: password is excluded via `select` — never returned to client
  });

  return user;
};

/**
 * Login and return a JWT token.
 * @param {object} credentials - { email, password }
 */
const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });

  // Generic error message — don't reveal whether the email exists
  const invalidCredentialsMsg = 'Invalid email or password.';

  if (!user) throw new Error(invalidCredentialsMsg);

  if (!user.isActive) {
    throw new Error(
      'Your account has been deactivated. Please contact an administrator.'
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) throw new Error(invalidCredentialsMsg);

  // Sign JWT — payload contains only what downstream code needs
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  return {
    token,
    expiresIn: '24h',
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Get current user's full profile.
 * @param {number} userId
 */
const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { accounts: true, transactions: true } },
    },
  });

  if (!user) throw new Error('User not found.');
  return user;
};

module.exports = { register, login, getProfile };
