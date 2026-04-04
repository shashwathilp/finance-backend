const express = require('express');
require('dotenv').config();

// ── Route Imports ─────────────────────────────────────────────────────────────
const authRoutes        = require('./routes/auth.routes');
const userRoutes        = require('./routes/user.routes');
const accountRoutes     = require('./routes/account.routes');
const transactionRoutes = require('./routes/transaction.routes');
const dashboardRoutes   = require('./routes/dashboard.routes');
const rolesRoutes       = require('./routes/roles.routes');

const app = express();

// ── Global Middleware ─────────────────────────────────────────────────────────

// Parse JSON request bodies.
// Without this, req.body would be undefined for POST/PUT requests.
app.use(express.json());

// Add request timestamp to all requests (useful for debugging)
app.use((req, res, next) => {
  req.requestTime = new Date().toISOString();
  next();
});

// ── Route Mounting ────────────────────────────────────────────────────────────

app.use('/api/auth',         authRoutes);
app.use('/api/users',        userRoutes);
app.use('/api/accounts',     accountRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard',    dashboardRoutes);
app.use('/api/roles',        rolesRoutes);

// ── Health Check ──────────────────────────────────────────────────────────────
// A simple endpoint to verify the server is running.
// Used by deployment systems and monitoring tools.
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Finance Data Processing & Access Control Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ── API Index ─────────────────────────────────────────────────────────────────
// A helpful endpoint listing all available routes.
app.get('/api', (req, res) => {
  res.status(200).json({
    message: 'Finance Backend API — Zorvyn FinTech Assessment',
    version: '1.0.0',
    endpoints: {
      auth:         '/api/auth       — Register, login, profile',
      users:        '/api/users      — User management (Admin only)',
      accounts:     '/api/accounts   — Financial account management',
      transactions: '/api/transactions — Transaction management',
      dashboard:    '/api/dashboard  — Summary, trends, analytics',
      roles:        '/api/roles      — Role permissions reference',
      health:       '/health         — Server health check',
    },
    documentation: 'See README.md for full API documentation',
  });
});

// ── 404 Handler ───────────────────────────────────────────────────────────────
// Catches any request to a route that doesn't exist.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    hint: 'Visit /api for a list of available endpoints.',
  });
});

// ── Global Error Handler ──────────────────────────────────────────────────────
// Catches any unhandled errors thrown inside route handlers.
// The 4-parameter signature (err, req, res, next) is required by Express.
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.stack}`);
  res.status(500).json({
    success: false,
    message: 'An unexpected internal error occurred. Please try again.',
  });
});

module.exports = app;
