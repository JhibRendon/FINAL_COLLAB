# RBAC & SuperAdmin Separation - Implementation Guide

## Overview
This guide explains the new separation between SuperAdmin and Admin dashboards, with proper role-based access control and database integrity.

## Changes Made

### 1. **New SuperAdmin Pages**
- `SuperAdminRBACManagement.jsx` - Dedicated page for managing admin roles and permissions
  - View all admins
  - Grant/revoke permissions to admins
  - Delete admin accounts
  - Create new admins

### 2. **Protected Routes**
Created `ProtectedRoute.jsx` with three types of protection:
- `<SuperAdminRoute>` - Only SuperAdmin can access
- `<AdminRoute>` - Any logged-in admin can access
- `<PermissionRoute>` - Permission-based access

### 3. **Database Cleanup Script**
- `cleanupDatabase.js` - Removes duplicate SuperAdmin accounts and ensures database integrity

### 4. **Updated Routing**
- New route: `/superadmin/rbac-management` - Protected SuperAdmin RBAC page
- All SuperAdmin routes are now protected

---

## Setup Instructions

### Step 1: Cleanup Database

Run this script to remove duplicate SuperAdmin accounts:

```bash
cd server
node scripts/cleanupDatabase.js
```

This script will:
- ✅ Find and remove duplicate SuperAdmin accounts
- ✅ Keep only one SuperAdmin
- ✅ Fix any Admin accounts with invalid roles
- ✅ Create a default SuperAdmin if none exists

### Step 2: Create SuperAdmin Account (if needed)

If you need to create a new SuperAdmin:

```bash
cd server
node scripts/initSuperAdmin.js
```

This will create a SuperAdmin with:
- Email: `superadmin@donation.com`
- Password: `SuperAdmin@2025`
- All permissions granted

### Step 3: Test the System

1. **Start both servers**:
   ```bash
   # Terminal 1 - Backend
   cd server && npm run dev
   
   # Terminal 2 - Frontend
   cd client && npm run dev
   ```

2. **Test SuperAdmin Access**:
   - Login with SuperAdmin credentials
   - Navigate to `/super-admin-dashboard`
   - Access `/superadmin/rbac-management` to manage admin roles

3. **Test Admin Access**:
   - Login with regular Admin credentials
   - Regular admins cannot access `/super-admin-dashboard`
   - They see `/admin-dashboard` instead

4. **Test Permission-Based Access**:
   - SuperAdmin can view all admin accounts
   - SuperAdmin can grant/revoke permissions
   - SuperAdmin can delete admin accounts
   - Regular admins see permission denied

---

## Architecture

### Role Hierarchy
```
SuperAdmin (Full Access)
   ├─ Can manage all admins
   ├─ Can grant/revoke permissions
   ├─ Can create new admins
   └─ Can access all features

Admin (Limited Access)
   ├─ Can view campaigns
   ├─ Can manage campaigns (if permitted)
   ├─ Can view donations
   └─ Cannot access admin management
```

### Permission Categories

**Campaign Permissions:**
- `view_campaigns`
- `create_campaign`
- `approve_campaign`
- `reject_campaign`
- `delete_campaign`
- `edit_campaign`

**Admin Management Permissions:**
- `create_admin`
- `view_admins`
- `edit_admin`
- `delete_admin`

**Donor Management Permissions:**
- `view_donors`
- `manage_donors`

**System Permissions:**
- `view_activity_logs`
- `manage_system_settings`

---

## Database Structure

### Admin Model Fields

```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hashed),
  role: "SuperAdmin" | "Admin",
  permissions: [String], // Array of permission strings
  accessLevel: Number (0-100),
  createdAt: Date,
  updatedAt: Date
}
```

---

## Important Notes

⚠️ **Password Security:**
- Change default SuperAdmin password (`SuperAdmin@2025`) after first login
- Use strong passwords for all admin accounts
- Never share SuperAdmin credentials

⚠️ **Database Consistency:**
- Run `cleanupDatabase.js` before deploying
- Ensure only ONE SuperAdmin account exists
- All admins should have a valid role

⚠️ **Access Control:**
- SuperAdmin routes are protected on frontend
- Backend middleware also validates permissions
- Always verify admin role before granting access

---

## Troubleshooting

### Issue: Can't login to SuperAdmin
**Solution:** 
1. Run `cleanupDatabase.js` to check/create SuperAdmin
2. Verify email in console output
3. Check password is correct

### Issue: Admin can access SuperAdmin pages
**Solution:**
1. Clear browser localStorage: `localStorage.clear()`
2. Log out and log back in
3. Check admin role in database

### Issue: Duplicate SuperAdmin accounts
**Solution:**
1. Run `cleanupDatabase.js` to remove duplicates
2. Keep only the primary SuperAdmin
3. Assign other admins to "Admin" role

---

## Future Enhancements

- [ ] Add audit logging for admin actions
- [ ] Implement two-factor authentication
- [ ] Add role templates (Editor, Reviewer, etc.)
- [ ] Add permission groups for easier management
- [ ] Add session management and timeouts

---

## Support

For issues or questions:
1. Check console error messages
2. Verify database connection
3. Ensure both servers are running
4. Check network tab in DevTools for API errors
