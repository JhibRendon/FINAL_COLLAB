/**
 * ============================================
 * DYNAMIC RBAC CALCULATOR
 * ============================================
 * 
 * Calculates dynamic roles and access levels based on permission counts
 * Ensures roles are always in sync with permissions
 * Supports unlimited admin tiers based on permission distribution
 */

import { ADMIN_ROLES, PERMISSIONS } from "../models/Admin.js";

/**
 * Calculate dynamic role based on permission count
 * Rules:
 * - 1-5 permissions: Junior Admin
 * - 6-11 permissions: Admin
 * - 12-17 permissions: Senior Admin
 * - 18 permissions (all): SuperAdmin
 * 
 * NOTE: All new admins must have at least 1 permission (default: manage_system_settings)
 * 
 * @param {Array} permissions - Array of permission strings
 * @param {Boolean} forceExplicitSuper - If true, only role=SuperAdmin gets 100% when ALL permissions granted
 * @returns {Object} { role, tier, tierLevel }
 */
export const calculateDynamicRole = (permissions = []) => {
  const maxPermissions = Object.values(PERMISSIONS).length; // 18
  const permissionCount = permissions?.length || 0;

  // If somehow 0 permissions (should not happen with new default), default to JuniorAdmin
  if (permissionCount === 0) {
    return {
      role: ADMIN_ROLES.JUNIOR_ADMIN,
      tier: "Junior Admin",
      tierLevel: 1,
    };
  }

  // All permissions = SuperAdmin
  if (permissionCount === maxPermissions) {
    return {
      role: ADMIN_ROLES.SUPER_ADMIN,
      tier: "Super Admin",
      tierLevel: 4,
    };
  }

  // Senior Admin: 67%+ of permissions (12-17)
  if (permissionCount >= 12) {
    return {
      role: "SeniorAdmin",
      tier: "Senior Admin",
      tierLevel: 3,
    };
  }

  // Admin: 33-66% of permissions (6-11)
  if (permissionCount >= 6) {
    return {
      role: ADMIN_ROLES.ADMIN,
      tier: "Admin",
      tierLevel: 2,
    };
  }

  // Junior Admin: 1-5 permissions (1-33%)
  if (permissionCount >= 1) {
    return {
      role: "JuniorAdmin",
      tier: "Junior Admin",
      tierLevel: 1,
    };
  }

  // Fallback (should never reach here)
  return {
    role: ADMIN_ROLES.JUNIOR_ADMIN,
    tier: "Junior Admin",
    tierLevel: 1,
  };
};

/**
 * Calculate access level percentage (0-100)
 * SuperAdmin: 100%
 * Others: 0 permissions = 0%, scales linearly to 100% with all permissions
 * 
 * @param {Array} permissions - Array of permission strings
 * @param {String} role - Admin role
 * @returns {Number} Access level 0-100
 */
export const calculateAccessLevel = (permissions = [], role = null) => {
  // If role is explicitly SuperAdmin from database, give 100%
  if (role === ADMIN_ROLES.SUPER_ADMIN) {
    return 100;
  }

  const maxPermissions = Object.values(PERMISSIONS).length;
  const permissionCount = permissions?.length || 0;

  // All permissions = 100%
  if (permissionCount === maxPermissions) {
    return 100;
  }

  // No permissions = 0%
  if (permissionCount === 0) {
    return 0;
  }

  // Calculate: (count / max) * 100 = 0-100% linear scale
  // 0 perms = 0%, 9 perms = 50%, 18 perms = 100%
  const calculated = (permissionCount / maxPermissions) * 100;
  const rounded = Math.round(calculated);
  
  console.log(`📊 ACCESS LEVEL CALCULATION: ${permissionCount}/${maxPermissions} perms → ${calculated.toFixed(2)} → rounded: ${rounded}%`);
  return rounded;
};

/**
 * Enrich admin object with calculated role and access level
 * Used for responses to ensure consistency
 * 
 * @param {Object} adminObj - Admin database object
 * @returns {Object} Enriched admin object with role and accessLevel calculated
 */
export const enrichAdminObject = (adminObj) => {
  if (!adminObj) return null;

  const adminData = adminObj.toObject ? adminObj.toObject() : adminObj;
  
  // Recalculate accessLevel based on CURRENT permissions (not stored value)
  // This ensures consistency: same permissions always = same access level
  const currentAccessLevel = calculateAccessLevel(adminObj.permissions, adminObj.role);

  return {
    ...adminData,
    // Display calculated accessLevel based on current permissions
    accessLevel: currentAccessLevel,
    permissionCount: adminObj.permissions?.length || 0,
    maxPermissions: Object.values(PERMISSIONS).length,
  };
};

/**
 * Check if permission changes should trigger role recalculation
 * @param {Array} oldPermissions - Previous permissions
 * @param {Array} newPermissions - New permissions
 * @returns {Boolean} True if role might have changed
 */
export const shouldRecalculateRole = (oldPermissions = [], newPermissions = []) => {
  const oldRole = calculateDynamicRole(oldPermissions);
  const newRole = calculateDynamicRole(newPermissions);
  
  return oldRole.role !== newRole.role;
};

/**
 * Validate permission array
 * @param {Array} permissions - Permissions to validate
 * @returns {Array} Validated and cleaned permissions
 */
export const validateAndCleanPermissions = (permissions = []) => {
  const validPermissions = Object.values(PERMISSIONS);
  
  // Filter to only include valid permissions
  const cleaned = permissions.filter((p) => validPermissions.includes(p));
  
  // Remove duplicates
  return [...new Set(cleaned)];
};

export default {
  calculateDynamicRole,
  calculateAccessLevel,
  enrichAdminObject,
  shouldRecalculateRole,
  validateAndCleanPermissions,
};
