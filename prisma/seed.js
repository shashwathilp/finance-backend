// Run with: npx prisma db seed
// ─────────────────────────────────────────────────────────────────────────────

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...\n');

  // ── Clean existing data ───────────────────────────────────────────────────
  // Delete in reverse-dependency order to avoid foreign key violations
  await prisma.transaction.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
  console.log('✓ Cleared existing data');

  // ── Create Users ─────────────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@zorvyn.com',
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  const analyst = await prisma.user.create({
    data: {
      name: 'Priya Sharma',
      email: 'analyst@zorvyn.com',
      password: hashedPassword,
      role: 'ANALYST',
    },
  });

  const viewer = await prisma.user.create({
    data: {
      name: 'Ravi Kumar',
      email: 'viewer@zorvyn.com',
      password: hashedPassword,
      role: 'VIEWER',
    },
  });

  console.log('✓ Created 3 users (1 Admin, 1 Analyst, 1 Viewer)');
  console.log('  📧 admin@zorvyn.com   / password123  [ADMIN]');
  console.log('  📧 analyst@zorvyn.com / password123  [ANALYST]');
  console.log('  📧 viewer@zorvyn.com  / password123  [VIEWER]');

  // ── Create Accounts ───────────────────────────────────────────────────────
  const salaryAccount = await prisma.account.create({
    data: {
      name: 'Primary Salary Account',
      type: 'INCOME',
      description: 'Main salary credit account',
      currency: 'INR',
      ownerId: admin.id,
    },
  });

  const operationsAccount = await prisma.account.create({
    data: {
      name: 'Operations Expense Account',
      type: 'EXPENSE',
      description: 'Day-to-day operational costs',
      currency: 'INR',
      ownerId: admin.id,
    },
  });

  const savingsAccount = await prisma.account.create({
    data: {
      name: 'Company Savings',
      type: 'ASSET',
      description: 'Emergency fund and reserves',
      currency: 'INR',
      ownerId: analyst.id,
    },
  });

  const loanAccount = await prisma.account.create({
    data: {
      name: 'Equipment Loan',
      type: 'LIABILITY',
      description: 'Bank loan for office equipment',
      currency: 'INR',
      ownerId: analyst.id,
    },
  });

  console.log('\n✓ Created 4 accounts');

  // ── Create Transactions (last 6 months of data for trend charts) ───────────
  const now = new Date();

  const transactions = [];

  // Build 6 months of realistic transaction data
  for (let monthsBack = 5; monthsBack >= 0; monthsBack--) {
    const txDate = new Date(now.getFullYear(), now.getMonth() - monthsBack, 15);

    // Monthly salary credit
    transactions.push({
      amount: 85000,
      type: 'CREDIT',
      category: 'Salary',
      description: `Monthly salary - ${txDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}`,
      date: txDate,
      accountId: salaryAccount.id,
      userId: admin.id,
    });

    // Freelance income (some months)
    if (monthsBack % 2 === 0) {
      transactions.push({
        amount: 15000 + monthsBack * 1000,
        type: 'CREDIT',
        category: 'Freelance',
        description: 'Consulting project payment',
        date: new Date(txDate.getFullYear(), txDate.getMonth(), 20),
        accountId: salaryAccount.id,
        userId: analyst.id,
      });
    }

    // Rent expense
    transactions.push({
      amount: 25000,
      type: 'DEBIT',
      category: 'Rent',
      description: 'Office rent payment',
      date: new Date(txDate.getFullYear(), txDate.getMonth(), 1),
      accountId: operationsAccount.id,
      userId: admin.id,
    });

    // Utilities
    transactions.push({
      amount: 3500 + (monthsBack * 200),
      type: 'DEBIT',
      category: 'Utilities',
      description: 'Electricity and internet bill',
      date: new Date(txDate.getFullYear(), txDate.getMonth(), 10),
      accountId: operationsAccount.id,
      userId: analyst.id,
    });

    // Salaries paid to team
    transactions.push({
      amount: 45000,
      type: 'DEBIT',
      category: 'Payroll',
      description: 'Team salary disbursement',
      date: new Date(txDate.getFullYear(), txDate.getMonth(), 30),
      accountId: operationsAccount.id,
      userId: admin.id,
    });

    // Software subscriptions
    transactions.push({
      amount: 8000,
      type: 'DEBIT',
      category: 'Software',
      description: 'SaaS tools subscription (Slack, Notion, Figma)',
      date: new Date(txDate.getFullYear(), txDate.getMonth(), 5),
      accountId: operationsAccount.id,
      userId: analyst.id,
    });

    // Savings deposit (some months)
    if (monthsBack <= 3) {
      transactions.push({
        amount: 10000,
        type: 'CREDIT',
        category: 'Transfer',
        description: 'Monthly savings deposit',
        date: new Date(txDate.getFullYear(), txDate.getMonth(), 25),
        accountId: savingsAccount.id,
        userId: admin.id,
      });
    }

    // Loan repayment
    transactions.push({
      amount: 5000,
      type: 'DEBIT',
      category: 'Loan Repayment',
      description: 'Monthly EMI for equipment loan',
      date: new Date(txDate.getFullYear(), txDate.getMonth(), 7),
      accountId: loanAccount.id,
      userId: analyst.id,
    });
  }

  await prisma.transaction.createMany({ data: transactions });
  console.log(`\n✓ Created ${transactions.length} transactions (6 months of data)`);

  console.log('\n─────────────────────────────────────────────────────');
  console.log('✅ Seed complete! You can now test the API.\n');
  console.log('Quick start:');
  console.log('  1. Login:  POST /api/auth/login');
  console.log('     Body: { "email": "admin@zorvyn.com", "password": "password123" }');
  console.log('  2. Dashboard: GET /api/dashboard (use the token from login)');
  console.log('─────────────────────────────────────────────────────\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
