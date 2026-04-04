const prisma = require('../prismaClient');

// ─── FULL DASHBOARD SUMMARY ───────────────────────────────────────────────────

/**
 * Aggregated dashboard data in a single API call.
 * Designed for a frontend dashboard that needs multiple data points at once.
 * This avoids the frontend making 5 separate API calls.
 */
const getFullSummary = async () => {
  // Run all queries in parallel using Promise.all for performance
  // Why parallel? If they ran sequentially, total time = sum of all query times.
  // In parallel, total time = longest single query time.
  const [
    overallSummary,
    categoryBreakdown,
    monthlyTrends,
    recentActivity,
    accountSummary,
    monthComparison,
  ] = await Promise.all([
    _getOverallSummary(),
    _getCategoryBreakdown(),
    _getMonthlyTrends(6),
    _getRecentActivity(10),
    _getAccountSummary(),
    _getMonthComparison(),
  ]);

  return {
    summary: overallSummary,
    categoryBreakdown,
    monthlyTrends,
    recentActivity,
    accountSummary,
    monthComparison,
    generatedAt: new Date().toISOString(),
  };
};

// ─── INDIVIDUAL ENDPOINTS (also exported for granular access) ─────────────────

const getSummary = async () => _getOverallSummary();
const getCategoryBreakdown = async ({ type, months = 3 } = {}) => {
  return _getCategoryBreakdown({ type, months: Number(months) });
};
const getMonthlyTrends = async ({ months = 6 } = {}) => _getMonthlyTrends(Number(months));
const getRecentActivity = async ({ limit = 10 } = {}) => _getRecentActivity(Number(limit));
const getAccountSummary = async () => _getAccountSummary();

// ─── PRIVATE IMPLEMENTATIONS ──────────────────────────────────────────────────

/**
 * Overall financial summary.
 * Returns: total income, total expense, net balance, transaction count.
 */
const _getOverallSummary = async () => {
  const [credits, debits, transactionCount, accountCount] = await Promise.all([
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'CREDIT', isDeleted: false },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'DEBIT', isDeleted: false },
    }),
    prisma.transaction.count({ where: { isDeleted: false } }),
    prisma.account.count({ where: { isActive: true } }),
  ]);

  const totalIncome = credits._sum.amount || 0;
  const totalExpense = debits._sum.amount || 0;
  const netBalance = Math.round((totalIncome - totalExpense) * 100) / 100;

  return {
    totalIncome: Math.round(totalIncome * 100) / 100,
    totalExpense: Math.round(totalExpense * 100) / 100,
    netBalance,
    netStatus: netBalance >= 0 ? 'SURPLUS' : 'DEFICIT',
    totalTransactions: transactionCount,
    totalAccounts: accountCount,
  };
};

/**
 * Spending/income breakdown by category.
 *
 * WHY USEFUL: Shows "where is the money going?" — the most common dashboard widget
 * in any finance app. Category-wise spending is a core FinTech insight.
 *
 * @param {object} options - type ('CREDIT'|'DEBIT'), months (default: 3)
 */
const _getCategoryBreakdown = async ({ type, months = 3 } = {}) => {
  const sinceDate = new Date();
  sinceDate.setMonth(sinceDate.getMonth() - months);

  const where = {
    isDeleted: false,
    date: { gte: sinceDate },
  };
  if (type) where.type = type.toUpperCase();

  // Group transactions by category and sum amounts
  const breakdown = await prisma.transaction.groupBy({
    by: ['category', 'type'],
    where,
    _sum: { amount: true },
    _count: { id: true },
    orderBy: { _sum: { amount: 'desc' } },
  });

  // Separate credits and debits, compute percentage share
  const creditRows = breakdown.filter(r => r.type === 'CREDIT');
  const debitRows = breakdown.filter(r => r.type === 'DEBIT');

  const totalCredit = creditRows.reduce((sum, r) => sum + (r._sum.amount || 0), 0);
  const totalDebit = debitRows.reduce((sum, r) => sum + (r._sum.amount || 0), 0);

  const formatRows = (rows, total) =>
    rows.map(r => ({
      category: r.category,
      amount: Math.round((r._sum.amount || 0) * 100) / 100,
      transactionCount: r._count.id,
      percentage: total > 0
        ? Math.round(((r._sum.amount || 0) / total) * 10000) / 100  // 2 decimal %
        : 0,
    }));

  return {
    periodMonths: months,
    income: {
      categories: formatRows(creditRows, totalCredit),
      total: Math.round(totalCredit * 100) / 100,
    },
    expense: {
      categories: formatRows(debitRows, totalDebit),
      total: Math.round(totalDebit * 100) / 100,
    },
  };
};

/**
 * Monthly income vs expense trend for the last N months.
 *
 * WHY USEFUL: Trend data lets you see if spending is increasing, if income
 * is growing, and whether the business is improving over time.
 * This is the "line chart" data in any finance dashboard.
 *
 * @param {number} months - Number of past months to include (default 6)
 */
const _getMonthlyTrends = async (months = 6) => {
  const sinceDate = new Date();
  sinceDate.setMonth(sinceDate.getMonth() - months);
  sinceDate.setDate(1); // Start from the 1st of that month
  sinceDate.setHours(0, 0, 0, 0);

  const transactions = await prisma.transaction.findMany({
    where: {
      isDeleted: false,
      date: { gte: sinceDate },
    },
    select: { amount: true, type: true, date: true },
  });

  // Group by YYYY-MM manually (SQLite doesn't have native date_trunc)
  const monthMap = {};

  for (const tx of transactions) {
    const d = new Date(tx.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    if (!monthMap[key]) {
      monthMap[key] = { month: key, income: 0, expense: 0, net: 0 };
    }

    if (tx.type === 'CREDIT') {
      monthMap[key].income += tx.amount;
    } else {
      monthMap[key].expense += tx.amount;
    }
  }

  // Fill in months with zero activity so the chart doesn't have gaps
  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = d.toLocaleString('en-IN', { month: 'short', year: 'numeric' });

    const existing = monthMap[key] || { income: 0, expense: 0 };
    result.push({
      month: key,
      label: monthLabel,
      income: Math.round((existing.income || 0) * 100) / 100,
      expense: Math.round((existing.expense || 0) * 100) / 100,
      net: Math.round(((existing.income || 0) - (existing.expense || 0)) * 100) / 100,
    });
  }

  return result;
};

/**
 * Most recent N transactions — the "activity feed" on any dashboard.
 * @param {number} limit - Number of recent transactions
 */
const _getRecentActivity = async (limit = 10) => {
  const transactions = await prisma.transaction.findMany({
    where: { isDeleted: false },
    orderBy: { date: 'desc' },
    take: limit,
    select: {
      id: true,
      amount: true,
      type: true,
      category: true,
      description: true,
      date: true,
      account: { select: { id: true, name: true, type: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });

  return transactions;
};

/**
 * Balance summary for each active account.
 * Shows at a glance which accounts have positive or negative balances.
 */
const _getAccountSummary = async () => {
  const accounts = await prisma.account.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      type: true,
      currency: true,
      owner: { select: { name: true } },
      transactions: {
        where: { isDeleted: false },
        select: { amount: true, type: true },
      },
    },
  });

  return accounts.map(account => {
    let credits = 0, debits = 0;
    for (const tx of account.transactions) {
      if (tx.type === 'CREDIT') credits += tx.amount;
      else debits += tx.amount;
    }
    const balance = Math.round((credits - debits) * 100) / 100;

    return {
      id: account.id,
      name: account.name,
      type: account.type,
      currency: account.currency,
      owner: account.owner.name,
      balance,
      balanceStatus: balance >= 0 ? 'POSITIVE' : 'NEGATIVE',
      transactionCount: account.transactions.length,
    };
  });
};

/**
 * Compare this month's activity vs last month.
 * Gives a quick "is this month better or worse than last month?" snapshot.
 */
const _getMonthComparison = async () => {
  const now = new Date();

  // This month: 1st of current month to now
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Last month: 1st to last day of previous month
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

  const [thisMonth, lastMonth] = await Promise.all([
    _getMonthStats(thisMonthStart, now),
    _getMonthStats(lastMonthStart, lastMonthEnd),
  ]);

  // Calculate change percentages
  const incomeChange = lastMonth.income > 0
    ? Math.round(((thisMonth.income - lastMonth.income) / lastMonth.income) * 10000) / 100
    : null;

  const expenseChange = lastMonth.expense > 0
    ? Math.round(((thisMonth.expense - lastMonth.expense) / lastMonth.expense) * 10000) / 100
    : null;

  return {
    thisMonth: {
      label: now.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      ...thisMonth,
    },
    lastMonth: {
      label: new Date(lastMonthStart).toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      ...lastMonth,
    },
    changes: {
      incomeChangePercent: incomeChange,
      expenseChangePercent: expenseChange,
      incomeTrend: incomeChange === null ? 'NO_DATA' : incomeChange >= 0 ? 'UP' : 'DOWN',
      expenseTrend: expenseChange === null ? 'NO_DATA' : expenseChange >= 0 ? 'UP' : 'DOWN',
    },
  };
};

const _getMonthStats = async (from, to) => {
  const [credits, debits, count] = await Promise.all([
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'CREDIT', isDeleted: false, date: { gte: from, lte: to } },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'DEBIT', isDeleted: false, date: { gte: from, lte: to } },
    }),
    prisma.transaction.count({
      where: { isDeleted: false, date: { gte: from, lte: to } },
    }),
  ]);

  const income = Math.round((credits._sum.amount || 0) * 100) / 100;
  const expense = Math.round((debits._sum.amount || 0) * 100) / 100;

  return {
    income,
    expense,
    net: Math.round((income - expense) * 100) / 100,
    transactionCount: count,
  };
};

module.exports = {
  getFullSummary,
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentActivity,
  getAccountSummary,
};
