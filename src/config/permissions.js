const ROLES = {
  ADMIN: 'ADMIN',
  ANALYST: 'ANALYST',
  VIEWER: 'VIEWER',
};

// Role hierarchy: higher index = more permissions
// Used to check if a role has AT LEAST a certain level
const ROLE_HIERARCHY = [ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN];

/**
 * Central permissions matrix.
 * Each key is an action string. Value is the array of roles allowed.
 *
 * Convention: "resource:operation"
 * This makes it instantly clear what each permission covers.
 */
const PERMISSIONS = {
  // ── User Management (Admin only) ───────────────────────────────────────────
  'users:create':     [ROLES.ADMIN],
  'users:read':       [ROLES.ADMIN],
  'users:update':     [ROLES.ADMIN],
  'users:deactivate': [ROLES.ADMIN],

  // ── Account Management ─────────────────────────────────────────────────────
  'accounts:create':  [ROLES.ADMIN, ROLES.ANALYST],
  'accounts:read':    [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],  // all roles can view
  'accounts:update':  [ROLES.ADMIN, ROLES.ANALYST],   // service layer checks ownership for ANALYST
  'accounts:delete':  [ROLES.ADMIN],                  // only admin can fully delete

  // ── Transaction Management ─────────────────────────────────────────────────
  'transactions:create': [ROLES.ADMIN, ROLES.ANALYST],
  'transactions:read':   [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],
  'transactions:update': [ROLES.ADMIN, ROLES.ANALYST], // service checks ownership for ANALYST
  'transactions:delete': [ROLES.ADMIN],

  // ── Dashboard / Analytics ──────────────────────────────────────────────────
  // Viewers can only access dashboard — this is their core permitted action
  'dashboard:read':   [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],
  'dashboard:export': [ROLES.ADMIN, ROLES.ANALYST],
};

/**
 * Check if a given role has permission for an action.
 * @param {string} role - The user's role (ADMIN, ANALYST, VIEWER)
 * @param {string} action - The permission key e.g. 'transactions:create'
 * @returns {boolean}
 */
const can = (role, action) => {
  const allowedRoles = PERMISSIONS[action];
  if (!allowedRoles) {
    // Unknown action — deny by default (fail-safe)
    return false;
  }
  return allowedRoles.includes(role);
};

/**
 * Get a human-readable description of what each role can do.
 * Useful for documentation and the /api/roles endpoint.
 */
const ROLE_DESCRIPTIONS = {
  [ROLES.ADMIN]: {
    label: 'Administrator',
    description: 'Full access. Can manage users, accounts, transactions, and view all analytics.',
    permissions: Object.keys(PERMISSIONS),
  },
  [ROLES.ANALYST]: {
    label: 'Analyst',
    description: 'Can view records and access insights. Can create/update own accounts and transactions. Cannot manage users.',
    permissions: Object.keys(PERMISSIONS).filter(p => can(ROLES.ANALYST, p)),
  },
  [ROLES.VIEWER]: {
    label: 'Viewer',
    description: 'Read-only access to dashboard and financial summaries. Cannot create or modify any records.',
    permissions: Object.keys(PERMISSIONS).filter(p => can(ROLES.VIEWER, p)),
  },
};

module.exports = { ROLES, ROLE_HIERARCHY, PERMISSIONS, ROLE_DESCRIPTIONS, can };
