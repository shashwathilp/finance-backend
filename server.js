// server on a port. server.js is only used when actually running the app.
require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log('');
  console.log('  ┌─────────────────────────────────────────────────┐');
  console.log('  │   Finance Backend — Zorvyn FinTech Assessment    │');
  console.log('  ├─────────────────────────────────────────────────┤');
  console.log(`  │   Server running at http://localhost:${PORT}         │`);
  console.log(`  │   Environment: ${(process.env.NODE_ENV || 'development').padEnd(32)}│`);
  console.log('  ├─────────────────────────────────────────────────┤');
  console.log('  │   API Index:    GET /api                         │');
  console.log('  │   Health:       GET /health                      │');
  console.log('  │   Dashboard:    GET /api/dashboard               │');
  console.log('  └─────────────────────────────────────────────────┘');
  console.log('');
});
