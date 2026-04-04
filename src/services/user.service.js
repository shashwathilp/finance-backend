const prisma = require('../prismaClient');

/**
 * Get all users with pagination and optional filtering.
 * @param {object} options - page, limit, role, isActive search
 */
const getAll = async ({ page = 1, limit = 10, role, isActive, search } = {}) => {
  const skip = (Number(page) - 1) * Number(limit);
  const where = {};

  if (role) {
    const validRoles = ['ADMIN', 'ANALYST', 'VIEWER'];
    if (!validRoles.includes(role.toUpperCase())) {
      throw new Error(`Invalid role filter. Must be one of: ${validRoles.join(', ')}.`);
    }
    where.role = role.toUpperCase();
  }

  // Filter by active status if specified
  if (isActive !== undefined) {
    where.isActive = isActive === 'true';
  }

  // Search by name or email
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            accounts: true,
            transactions: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
      hasNextPage: skip + Number(limit) < total,
      hasPreviousPage: Number(page) > 1,
    },
  };
};

/**
 * Get a single user by ID.
 */
const getById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id: Number(id) },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { accounts: true, transactions: true },
      },
    },
  });

  if (!user) throw new Error('User not found.');
  return user;
};

/**
 * Update user name or role.
 * Business Rule: An admin cannot downgrade their own role (prevents lockout).
 *
 * @param {number} id - User to update
 * @param {object} updateData - { name?, role? }
 * @param {object} requestingUser - The admin making the request
 */
const update = async (id, updateData, requestingUser) => {
  const user = await prisma.user.findUnique({ where: { id: Number(id) } });
  if (!user) throw new Error('User not found.');

  // Prevent self-demotion: an admin cannot remove their own admin role
  if (
    updateData.role &&
    updateData.role !== 'ADMIN' &&
    requestingUser.id === Number(id)
  ) {
    throw new Error(
      'You cannot change your own role. Ask another administrator to update your role.'
    );
  }

  const updated = await prisma.user.update({
    where: { id: Number(id) },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      updatedAt: true,
    },
  });

  return updated;
};

/**
 * Deactivate a user (soft delete).
 * Business Rule: An admin cannot deactivate themselves.
 * Business Rule: Cannot deactivate a user who is the sole admin.
 */
const deactivate = async (id, requestingUser) => {
  if (requestingUser.id === Number(id)) {
    throw new Error('You cannot deactivate your own account.');
  }

  const user = await prisma.user.findUnique({ where: { id: Number(id) } });
  if (!user) throw new Error('User not found.');
  if (!user.isActive) throw new Error('User is already deactivated.');

  // Prevent deactivating the last admin
  if (user.role === 'ADMIN') {
    const adminCount = await prisma.user.count({
      where: { role: 'ADMIN', isActive: true },
    });
    if (adminCount <= 1) {
      throw new Error(
        'Cannot deactivate the last active administrator. ' +
        'Promote another user to Admin first.'
      );
    }
  }

  await prisma.user.update({
    where: { id: Number(id) },
    data: { isActive: false },
  });

  return {
    message: `User "${user.name}" (${user.email}) has been deactivated. They can no longer login.`,
    userId: user.id,
  };
};

/**
 * Reactivate a previously deactivated user.
 */
const reactivate = async (id) => {
  const user = await prisma.user.findUnique({ where: { id: Number(id) } });
  if (!user) throw new Error('User not found.');
  if (user.isActive) throw new Error('User is already active.');

  const updated = await prisma.user.update({
    where: { id: Number(id) },
    data: { isActive: true },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  return updated;
};

module.exports = { getAll, getById, update, deactivate, reactivate };
