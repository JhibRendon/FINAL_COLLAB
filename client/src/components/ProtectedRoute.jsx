import React from 'react';
import { Navigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { getSuperAdminData, getAdminData, getCurrentUserToken, clearAdminStorage, clearSuperAdminStorage } from '../utils/storageHelper.js';

/**
 * TIER LEVELS FOR DYNAMIC RBAC
 * Roles are now calculated based on permission count
 * TierLevel: 4=SuperAdmin, 3=SeniorAdmin, 2=Admin, 1=JuniorAdmin, 0=Locked
 */
const TIER_HIERARCHY = {
  SUPER_ADMIN: 4,
  SENIOR_ADMIN: 3,
  ADMIN: 2,
  JUNIOR_ADMIN: 1,
  LOCKED: 0,
};

/**
 * Calculate tier level based on permission count (for client-side validation)
 * @param {Array} permissions - User permissions
 * @returns {Number} Tier level (0-4)
 */
const calculateClientTierLevel = (permissions = []) => {
  const count = permissions.length;
  if (count === 0) return TIER_HIERARCHY.LOCKED;
  if (count >= 17) return TIER_HIERARCHY.SUPER_ADMIN;      // 17 perms = Tier 4 (SuperAdmin)
  if (count >= 12) return TIER_HIERARCHY.SENIOR_ADMIN;     // 12-16 perms = Tier 3
  if (count >= 6) return TIER_HIERARCHY.ADMIN;             // 6-11 perms = Tier 2
  if (count >= 1) return TIER_HIERARCHY.JUNIOR_ADMIN;      // 1-5 perms = Tier 1
  return TIER_HIERARCHY.LOCKED;                            // 0 perms = Tier 0 (Locked)
};

/**
 * ProtectedRoute component for SuperAdmin-only pages
 * Now supports dynamic role checking with tier levels
 * 
 * Usage: <SuperAdminRoute><SuperAdminDashboard /></SuperAdminRoute>
 *        <SuperAdminRoute minTierLevel={4}><SuperAdminDashboard /></SuperAdminRoute>
 */
export const SuperAdminRoute = ({ children, minTierLevel = TIER_HIERARCHY.SUPER_ADMIN }) => {
  // Check for SuperAdmin data (stored during SuperAdmin login)
  const superAdminData = getSuperAdminData();
  const adminData = getAdminData();
  const token = getCurrentUserToken();
  
  console.log('SuperAdminRoute - Checking access:');
  console.log('  Token:', token ? '✓ Present' : '✗ Missing');
  console.log('  SuperAdmin data:', superAdminData ? '✓ Present' : '✗ Missing');
  console.log('  Admin data:', adminData ? '✓ Present' : '✗ Missing');
  
  // Check 1: Has token and user data
  if (!token || (!superAdminData && !adminData)) {
    console.error('SuperAdminRoute - Not authenticated');
    Swal.fire({
      title: 'Not Authenticated',
      text: 'Please login as SuperAdmin first',
      icon: 'error',
      confirmButtonText: 'Go to Login',
      allowOutsideClick: false,
    }).then(() => {
      clearSuperAdminStorage();
      clearAdminStorage();
    });
    return <Navigate to="/superadmin-login" replace />;
  }

  // Check 2: Verify it's a valid SuperAdmin with tier level check
  const admin = superAdminData || adminData;
  const adminTierLevel = calculateClientTierLevel(admin?.permissions || []);
  
  if (!admin || adminTierLevel < minTierLevel) {
    console.error('SuperAdminRoute - User tier insufficient. Tier:', adminTierLevel, 'Required:', minTierLevel);
    Swal.fire({
      title: 'Access Denied',
      text: `Insufficient tier level. Your tier: ${adminTierLevel}, Required: ${minTierLevel}`,
      icon: 'error',
      confirmButtonText: 'Go to Dashboard',
      allowOutsideClick: false,
    });
    return <Navigate to="/admin-dashboard" replace />;
  }

  console.log('SuperAdminRoute - Access granted for:', admin.name, '| Tier:', adminTierLevel);
  return children;
};

/**
 * ProtectedRoute component for Admin pages
 * Now supports dynamic tier levels and permission-based access
 * 
 * Usage: <AdminRoute><AdminDashboard /></AdminRoute>
 *        <AdminRoute minTierLevel={2}><AdminDashboard /></AdminRoute>
 */
export const AdminRoute = ({ children, minTierLevel = TIER_HIERARCHY.ADMIN }) => {
  const adminData = getAdminData();
  const superAdminData = getSuperAdminData();
  const token = getCurrentUserToken();
  
  console.log('AdminRoute - Checking access:');
  console.log('  Token:', token ? '✓ Present' : '✗ Missing');
  console.log('  Admin data:', adminData ? '✓ Present' : '✗ Missing');
  console.log('  SuperAdmin data:', superAdminData ? '✓ Present' : '✗ Missing');
  
  // Check 1: Has token and user data
  if (!token || !adminData) {
    console.error('AdminRoute - Not authenticated');
    Swal.fire({
      title: 'Not Authenticated',
      text: 'Please login first',
      icon: 'error',
      confirmButtonText: 'Go to Login',
      allowOutsideClick: false,
    }).then(() => {
      clearAdminStorage();
      clearSuperAdminStorage();
    });
    return <Navigate to="/admin-login" replace />;
  }

  const admin = adminData;

  // Check 2: Prevent SuperAdmin from accessing Admin routes (they should use SuperAdminRoute)
  if (superAdminData) {
    console.warn('AdminRoute - SuperAdmin trying to access admin route');
    return <Navigate to="/superadmin-dashboard" replace />;
  }

  // Check 3: Verify admin has minimum tier level
  const adminTierLevel = calculateClientTierLevel(admin?.permissions || []);
  if (adminTierLevel < minTierLevel) {
    console.error('AdminRoute - Insufficient tier level. Current:', adminTierLevel, 'Required:', minTierLevel);
    Swal.fire({
      title: 'Access Denied',
      text: `Your tier level (${adminTierLevel}) is insufficient. Required: ${minTierLevel}`,
      icon: 'error',
      confirmButtonText: 'Go to Dashboard',
    });
    return <Navigate to="/admin-dashboard" replace />;
  }

  console.log('AdminRoute - Access granted for:', admin.name, '| Tier:', adminTierLevel);
  return children;
};

/**
 * PermissionRoute with granular permission checking
 * NOW ENHANCED: Also validates tier level if needed
 * 
 * Usage: <PermissionRoute requiredPermission="create_campaign"><CreateCampaign /></PermissionRoute>
 *        <PermissionRoute requiredPermission="approve_campaign" minTierLevel={3}><ApproveCampaign /></PermissionRoute>
 */
export const PermissionRoute = ({ children, requiredPermission, minTierLevel }) => {
  const adminData = getAdminData();
  const superAdminData = getSuperAdminData();
  const token = getCurrentUserToken();
  
  console.log('PermissionRoute - Checking permission:', requiredPermission);
  console.log('  Token:', token ? '✓ Present' : '✗ Missing');
  console.log('  Admin data:', adminData ? '✓ Present' : '✗ Missing');
  
  // Check 1: Authentication
  if (!token || !adminData) {
    console.error('PermissionRoute - Not authenticated');
    return <Navigate to="/admin-login" replace />;
  }

  const admin = adminData;
  const adminTierLevel = calculateClientTierLevel(admin?.permissions || []);

  // Check 2: SuperAdmin has all permissions
  if (admin.role === 'SuperAdmin' || superAdminData) {
    console.log('PermissionRoute - SuperAdmin has all permissions');
    return children;
  }

  // Check 3: Check tier level if specified
  if (minTierLevel !== undefined && adminTierLevel < minTierLevel) {
    console.error('PermissionRoute - Insufficient tier. Current:', adminTierLevel, 'Required:', minTierLevel);
    Swal.fire({
      title: 'Access Denied',
      text: `Your tier level is insufficient for this action`,
      icon: 'error',
      confirmButtonText: 'Go Back',
    }).then(() => {
      window.history.back();
    });
    return null;
  }

  // Check 4: Regular admin - check specific permission
  if (admin.permissions && Array.isArray(admin.permissions) && admin.permissions.includes(requiredPermission)) {
    console.log('PermissionRoute - Permission granted:', requiredPermission, '| Tier:', adminTierLevel);
    return children;
  }

  console.error('PermissionRoute - Permission denied:', requiredPermission);
  Swal.fire({
    title: 'Permission Denied',
    text: `You don't have permission to access this resource (${requiredPermission})`,
    icon: 'error',
    confirmButtonText: 'Go Back',
  }).then(() => {
    window.history.back();
  });

  return null;
};

export default SuperAdminRoute;
