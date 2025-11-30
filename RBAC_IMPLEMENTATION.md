# Role-Based Access Control (RBAC) Implementation Guide

## Overview

This document explains the hierarchical RBAC system implemented in the Student Donation Drive Management System.

## Architecture

### Role Hierarchy

```
SuperAdmin (100% access)
    ├── Full access to all features
    ├── Can create, edit, and delete other admins
    ├── Can assign/revoke permissions
    └── Can modify admin access levels
    
Admin (20-100% access based on permissions)
    ├── Limited access based on granted permissions
    ├── Cannot modify other admins
    └── Access level increases with more permissions
```

## Roles

### SuperAdmin
- **Default Access Level**: 100%
- **Capabilities**:
  - Full access to all system features
  - Manage other admins (create, edit, delete)
  - Grant/revoke permissions to other admins
  - View all activity logs
  - Access all campaigns, donations, and donor data

### Admin
- **Default Access Level**: 60% (with default permissions)
- **Capabilities**: 
  - View and create campaigns
  - View donations and donors
  - View activity logs
  - Manage donations (if permission granted)
  - Approve/reject campaigns (if permission granted)
  - Delete campaigns (if permission granted)
  - Manage donors (if permission granted)
  - Manage categories (if permission granted)
  - System settings access (if permission granted)

## Permissions

The system defines granular permissions that can be assigned to admins:

### Campaign Management
- `create_campaign` - Create new campaigns
- `view_campaigns` - View campaigns
- `approve_campaign` - Approve pending campaigns
- `reject_campaign` - Reject campaigns
- `delete_campaign` - Delete campaigns
- `edit_campaign` - Edit campaign details

### Donation Management
- `view_donations` - View all donations
- `manage_donations` - Create, edit, delete donations

### Admin Management
- `create_admin` - Create new admin accounts
- `view_admins` - View all admins
- `edit_admin` - Edit admin information
- `delete_admin` - Delete admin accounts

### Donor Management
- `view_donors` - View all donors
- `manage_donors` - Create, edit, delete donors

### Category Management
- `manage_categories` - Create, edit, delete categories

### System Management
- `view_activity_logs` - View activity logs
- `manage_system_settings` - Access system settings

## Access Level Calculation

Access levels are calculated as a percentage:

```
SuperAdmin:     100%
Admin:
- 20% (base level) + (permissions_count / 15 * 80%)
- Example: 5 permissions = 20 + (5/15 * 80) = 46.67%
- Max: 100% (all permissions)
```

### Visual Indicators
- **100%** (Green) - Full Access (SuperAdmin)
- **80-99%** (Blue) - High Access
- **60-79%** (Yellow) - Moderate Access
- **0-59%** (Orange) - Limited Access

## API Endpoints

All RBAC endpoints require authentication and SuperAdmin role.

### Admin Management

#### Get All Admins
```
GET /api/admin/rbac/admins
Headers: Authorization: Bearer <token>
Response: { success: true, data: [...] }
```

#### Get Admin by ID
```
GET /api/admin/rbac/admins/:id
Headers: Authorization: Bearer <token>
Response: { success: true, data: {...} }
```

#### Create New Admin
```
POST /api/admin/rbac/admins
Headers: Authorization: Bearer <token>
Body: {
  "name": "string",
  "email": "string",
  "password": "string",
  "role": "Admin" | "SuperAdmin",
  "permissions": ["permission1", "permission2", ...]
}
Response: { success: true, data: {...} }
```

#### Update Admin
```
PUT /api/admin/rbac/admins/:id
Headers: Authorization: Bearer <token>
Body: {
  "name": "string",
  "email": "string",
  "role": "Admin" | "SuperAdmin",
  "permissions": ["permission1", "permission2", ...]
}
Response: { success: true, data: {...} }
```

#### Delete Admin
```
DELETE /api/admin/rbac/admins/:id
Headers: Authorization: Bearer <token>
Response: { success: true, message: "Admin deleted successfully" }
```

### Permission Management

#### Grant Permissions
```
POST /api/admin/rbac/admins/:id/permissions/grant
Headers: Authorization: Bearer <token>
Body: {
  "permissions": ["permission1", "permission2", ...]
}
Response: { success: true, data: {...} }
```

#### Revoke Permissions
```
POST /api/admin/rbac/admins/:id/permissions/revoke
Headers: Authorization: Bearer <token>
Body: {
  "permissions": ["permission1", "permission2", ...]
}
Response: { success: true, data: {...} }
```

#### Get Available Permissions
```
GET /api/admin/rbac/permissions
Headers: Authorization: Bearer <token>
Response: {
  "success": true,
  "data": {
    "permissions": {...},
    "roles": {...},
    "rolePermissions": {...}
  }
}
```

## Setup Instructions

### 1. Initialize SuperAdmin

Use the provided script to convert an existing admin to SuperAdmin:

```bash
# From server directory
node scripts/initSuperAdmin.js admin@example.com
```

Example output:
```
🔧 SuperAdmin Initialization Script
=====================================
📧 Target Email: admin@example.com
⏳ Connecting to MongoDB...
✅ Connected to MongoDB
🔍 Looking for admin...
✅ Found admin: Admin Name (admin@example.com)
🔄 Updating to SuperAdmin...
✅ Successfully promoted to SuperAdmin

📊 Updated Profile:
   Name: Admin Name
   Email: admin@example.com
   Role: SuperAdmin
   Permissions: 15 (all permissions granted)
   Access Level: 100%

✨ SuperAdmin initialization complete!
```

### 2. Using the Frontend

After initializing a SuperAdmin:

1. Log in with the SuperAdmin account
2. Navigate to Admin Settings (if available)
3. Create new admin accounts with specific permissions
4. Grant/revoke permissions as needed

## Code Examples

### Backend - Protecting Routes with RBAC

```javascript
import { onlySuperAdmin, hasPermission } from "../middleware/authorize.js";
import authMiddleware from "../middleware/auth.js";

// Only SuperAdmin can access
router.post(
  "/rbac/admins",
  authMiddleware,
  onlySuperAdmin,
  adminController.createAdmin
);

// Only admins with specific permission
router.post(
  "/campaigns/:id/approve",
  authMiddleware,
  hasPermission(PERMISSIONS.APPROVE_CAMPAIGN),
  campaignController.approveCampaign
);

// Multiple permissions required (ANY)
router.post(
  "/campaigns/:id/action",
  authMiddleware,
  hasAnyPermission([PERMISSIONS.APPROVE_CAMPAIGN, PERMISSIONS.REJECT_CAMPAIGN]),
  campaignController.actionCampaign
);

// Multiple permissions required (ALL)
router.post(
  "/campaigns/:id/complete",
  authMiddleware,
  hasAllPermissions([
    PERMISSIONS.VIEW_CAMPAIGNS,
    PERMISSIONS.APPROVE_CAMPAIGN,
    PERMISSIONS.MANAGE_CAMPAIGNS
  ]),
  campaignController.completeCampaign
);
```

### Frontend - Using RBAC API

```javascript
import * as rbacApi from "../api/rbacApi.js";

// Get all admins
const response = await rbacApi.getAllAdmins();
console.log(response.data); // Array of admin objects with access levels

// Create new admin with permissions
const newAdmin = await rbacApi.createAdmin({
  name: "John Doe",
  email: "john@example.com",
  password: "securePassword123",
  role: "Admin",
  permissions: ["view_campaigns", "approve_campaign"]
});

// Grant additional permissions
await rbacApi.grantPermissions(adminId, [
  "delete_campaign",
  "manage_donations"
]);

// Revoke permissions
await rbacApi.revokePermissions(adminId, [
  "delete_campaign"
]);
```

## Security Considerations

1. **Password Security**: All admin passwords are hashed with bcrypt
2. **JWT Tokens**: 7-day expiration for admin sessions
3. **Role Validation**: Backend validates admin role on every protected request
4. **Permission Checks**: Permissions are verified before allowing actions
5. **Activity Logging**: All admin actions are logged (create, edit, delete, grant/revoke)
6. **Audit Trail**: SuperAdmins can view activity logs to track changes

## Testing the RBAC System

### 1. Test SuperAdmin Access
```bash
# Initialize a SuperAdmin
node server/scripts/initSuperAdmin.js test@example.com

# Log in and verify access to admin management endpoints
```

### 2. Test Permission-Based Access
```javascript
// Create admin with limited permissions
const admin = await rbacApi.createAdmin({
  name: "Limited Admin",
  email: "limited@example.com",
  password: "password123",
  role: "Admin",
  permissions: ["view_campaigns"]
});

// Attempt to approve campaign (should fail)
// Only SuperAdmin or admin with approve_campaign permission can do this
```

### 3. Test Access Level Changes
```javascript
// Check initial access level
const admin = await rbacApi.getAdminById(adminId);
console.log(admin.data.accessLevel); // Initial level

// Grant more permissions
await rbacApi.grantPermissions(adminId, ["approve_campaign", "manage_donations"]);

// Check updated access level
const updatedAdmin = await rbacApi.getAdminById(adminId);
console.log(updatedAdmin.data.accessLevel); // Higher percentage
```

## Troubleshooting

### SuperAdmin Script Not Finding Admin
- Ensure MongoDB is running
- Verify `MONGODB_URL` in `.env`
- Check admin email exists in database
- Verify correct email spelling

### Permission Denied Errors
- Check user role with: `console.log(admin.role)`
- Verify user has required permission
- Ensure token is not expired

### Access Level Not Updating
- Clear browser localStorage
- Log in again to refresh admin data
- Check backend calculated access level matches

## Future Enhancements

1. **Dashboard for SuperAdmin**
   - Visual admin management interface
   - Permission assignment UI
   - Access level monitoring charts

2. **Role Templates**
   - Pre-defined role templates
   - Quick-assign templates to new admins

3. **Activity Dashboard**
   - Real-time admin activity tracking
   - Audit logs visualization

4. **Two-Factor Authentication**
   - Enhanced security for SuperAdmin
   - OTP-based verification

5. **Permission Inheritance**
   - Sub-role hierarchy
   - Cascading permissions
