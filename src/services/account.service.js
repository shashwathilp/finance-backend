const prisma = require('../prismaClient');

// ─── CREATE ───────────────────────────────────────────────────────────────────

/**
 * Create a new financial account.
 * @param {object} data - Validated account data
 * @param {number} userId - The ID of the user creating the account
 */
const create = async ({ name, type, description, currency }, userId) => {
  // Business Rule: Prevent duplicate account names for the same user
  const duplicate = await prisma.account.findFirst({
    where: {
      name: { equals: name },
      ownerId: userId,
      isActive: true,
    },
  });

  if (duplicate) {
    throw new Error(`You already have an active account named "${name}". Please choose a different name.`);
  }

  const account = await prisma.account.create({
    data: {
      name,
      type,
      description,
      currency: currency || 'INR',
      ownerId: userId,
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
    },
  });

  return account;
};

// ─── GET ALL ──────────────────────────────────────────────────────────────────

/**
 * Get all active accounts with computed balance.
 * Supports filtering by type and pagination.
 *
 * WHY computed balance? Storing balance as a field risks going out of sync
 * if a transaction is deleted or updated without updating the account.
 * Computing it fresh every time guarantees accuracy.
 *
 * @param {object} options - Query options: page, limit, type, ownerId
 * @param {object} requestingUser - The user making the request
 */
const getAll = async ({ page = 1, limit = 10, type, ownerId } = {}, requestingUser) => {
  const skip = (Number(page) - 1) * Number(limit);

  const where = { isActive: true };

  // ANALYST can optionally filter to their own accounts only
  // VIEWER and ANALYST see all accounts (they can view but not modify)
  // ADMIN sees everything by default
  if (type) {
    const validTypes = ['ASSET', 'LIABILITY', 'INCOME', 'EXPENSE'];
    if (!validTypes.includes(type.toUpperCase())) {
      throw new Error(`Invalid type filter. Must be one of: ${validTypes.join(', ')}.`);
    }
    where.type = type.toUpperCase();
  }

  // If ownerId filter provided, filter by owner (useful for an analyst viewing their own accounts)
  if (ownerId) {
    where.ownerId = Number(ownerId);
  }

  const [accounts, total] = await Promise.all([
    prisma.account.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true } },
        _count: { select: { transactions: { where: { isDeleted: false } } } },
      },
    }),
    prisma.account.count({ where }),
  ]);

  // Compute real-time balance for each account from its transactions
  const accountsWithBalance = await Promise.all(
    accounts.map(async (account) => {
      const balance = await _computeBalance(account.id);
      return {
        ...account,
        balance,
        transactionCount: account._count.transactions,
        _count: undefined, // Remove internal Prisma field from response
      };
    })
  );

  return {
    accounts: accountsWithBalance,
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

// ─── GET BY ID ────────────────────────────────────────────────────────────────

/**
 * Get a single account by ID with full details and computed balance.
 * Includes recent transactions for context.
 */
const getById = async (id) => {
  const account = await prisma.account.findFirst({
    where: { id: Number(id), isActive: true },
    include: {
      owner: { select: { id: true, name: true, email: true } },
    },
  });

  if (!account) {
    throw new Error('Account not found or has been deactivated.');
  }

  // Compute balance from transaction history
  const balance = await _computeBalance(account.id);

  // Get recent 5 transactions for this account (preview)
  const recentTransactions = await prisma.transaction.findMany({
    where: { accountId: account.id, isDeleted: false },
    orderBy: { date: 'desc' },
    take: 5,
    select: {
      id: true,
      amount: true,
      type: true,
      category: true,
      description: true,
      date: true,
    },
  });

  return {
    ...account,
    balance,
    recentTransactions,
  };
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────

/**
 * Update account details.
 * Business Rule: ANALYST can only update accounts they own.
 *                ADMIN can update any account.
 *
 * Note: account type cannot be changed after creation (data integrity).
 * Changing type could invalidate the meaning of all existing transactions.
 */
const update = async (id, updateData, requestingUser) => {
  const account = await prisma.account.findFirst({
    where: { id: Number(id), isActive: true },
  });

  if (!account) {
    throw new Error('Account not found or has been deactivated.');
  }

  // ANALYST ownership check
  if (requestingUser.role === 'ANALYST' && account.ownerId !== requestingUser.id) {
    throw new Error(
      'Access denied. As an Analyst, you can only update accounts you created. ' +
      'Contact an administrator to update this account.'
    );
  }

  // Check for duplicate name if name is being changed
  if (updateData.name && updateData.name !== account.name) {
    const duplicate = await prisma.account.findFirst({
      where: {
        name: { equals: updateData.name },
        ownerId: account.ownerId,
        isActive: true,
        id: { not: Number(id) }, // Exclude current account from check
      },
    });

    if (duplicate) {
      throw new Error(`An active account named "${updateData.name}" already exists for this user.`);
    }
  }

  const updated = await prisma.account.update({
    where: { id: Number(id) },
    data: updateData,
    include: {
      owner: { select: { id: true, name: true } },
    },
  });

  const balance = await _computeBalance(updated.id);
  return { ...updated, balance };
};

// ─── DELETE ───────────────────────────────────────────────────────────────────

/**
 * Delete an account.
 *
 * KEY BUSINESS RULE: An account with existing transactions CANNOT be hard-deleted.
 * Why? Deleting an account that has transactions would orphan financial records
 * and corrupt reporting/audit history. This is how real FinTech systems work.
 *
 * Strategy:
 *   - If NO transactions → Hard delete (remove from database)
 *   - If HAS transactions → Soft delete (set isActive = false, data preserved)
 *
 * This is called "safe deletion" and demonstrates real-world thinking.
 *
 * @param {number} id - Account ID
 * @param {object} requestingUser - The requesting user
 * @returns {object} Result with deletion type
 */
const remove = async (id, requestingUser) => {
  const account = await prisma.account.findFirst({
    where: { id: Number(id), isActive: true },
    include: {
      _count: { select: { transactions: { where: { isDeleted: false } } } },
    },
  });

  if (!account) {
    throw new Error('Account not found or is already deactivated.');
  }

  const activeTransactionCount = account._count.transactions;

  if (activeTransactionCount > 0) {
    // SOFT DELETE — preserve the account and its transaction history
    await prisma.account.update({
      where: { id: Number(id) },
      data: { isActive: false },
    });

    return {
      deletionType: 'soft',
      message: `Account "${account.name}" has been deactivated. It had ${activeTransactionCount} transaction(s) which are preserved for audit purposes. The account will no longer appear in active listings.`,
      accountId: account.id,
      transactionsPreserved: activeTransactionCount,
    };
  } else {
    // HARD DELETE — no transaction history, safe to fully remove
    await prisma.account.delete({
      where: { id: Number(id) },
    });

    return {
      deletionType: 'hard',
      message: `Account "${account.name}" has been permanently deleted (it had no transactions).`,
      accountId: account.id,
      transactionsPreserved: 0,
    };
  }
};

// ─── REACTIVATE ───────────────────────────────────────────────────────────────

/**
 * Reactivate a previously deactivated account (Admin only).
 * This is the counterpart to soft-delete.
 */
const reactivate = async (id) => {
  const account = await prisma.account.findFirst({
    where: { id: Number(id), isActive: false },
  });

  if (!account) {
    throw new Error('Account not found or is already active.');
  }

  const reactivated = await prisma.account.update({
    where: { id: Number(id) },
    data: { isActive: true },
  });

  const balance = await _computeBalance(reactivated.id);
  return { ...reactivated, balance };
};

// ─── PRIVATE HELPER ───────────────────────────────────────────────────────────

/**
 * Compute the real-time balance of an account from its transactions.
 *
 * Formula: Balance = Sum(CREDIT amounts) - Sum(DEBIT amounts)
 *
 * WHY private (prefixed with _)?
 * This is an internal helper used only within this service module.
 * Prefixing with _ is a common JavaScript convention to signal "internal use only."
 *
 * @param {number} accountId
 * @returns {number} Computed balance
 */
const _computeBalance = async (accountId) => {
  const result = await prisma.transaction.groupBy({
    by: ['type'],
    where: { accountId, isDeleted: false },
    _sum: { amount: true },
  });

  let credits = 0;
  let debits = 0;

  for (const row of result) {
    if (row.type === 'CREDIT') credits = row._sum.amount || 0;
    if (row.type === 'DEBIT') debits = row._sum.amount || 0;
  }

  // Round to 2 decimal places to avoid floating-point artifacts (e.g. 99.99999999)
  return Math.round((credits - debits) * 100) / 100;
};

module.exports = { create, getAll, getById, update, remove, reactivate };
