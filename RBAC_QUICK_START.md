# RBAC Quick Start Guide

## What Was Implemented

✅ **Hierarchical RBAC System** with SuperAdmin and Admin roles  
✅ **Granular Permissions** - 15 different permissions for fine-grained control  
✅ **Dynamic Access Levels** - 0-100% calculated based on permissions  
✅ **Admin Management** - Full CRUD for SuperAdmin to manage admins  
✅ **Authorization Middleware** - Multiple middleware options (role, permission, multiple permissions)  
✅ **Activity Logging** - Track all admin actions  
✅ **Secure Password** - Hashed with bcrypt  
✅ **Frontend Integration** - RBAC API wrapper for frontend calls  

---

## Getting Started (3 Steps)

### Step 1: Initialize a SuperAdmin
```bash
cd server
node scripts/initSuperAdmin.js your-admin@example.com
```

This promotes an existing admin to SuperAdmin with 100% access.

### Step 2: Test the System
```bash
npm run dev
# Log in with the SuperAdmin account
# Admin access level should show 100%
```

### Step 3: Create Limited Admins
Use the SuperAdmin to create other admins with specific permissions through the API or frontend interface.

---

## How Access Levels Work

### SuperAdmin
- **Always 100%** access
- Can do everything
- Cannot be limited

### Regular Admin
- **Base 20%** + permissions earned
- Each permission adds ~5-6% to access level
- Example: 5 permissions = ~46%
- Max: 100% (all permissions granted)

### Visual Display
The access level shows in AdminSettings with color coding:
- 🟢 **100%** - Full (SuperAdmin)
- 🔵 **80-99%** - High Access
- 🟡 **60-79%** - Moderate Access  
- 🟠 **0-59%** - Limited Access

---

## Key Files Changed

### Backend
```
server/src/
├── models/Admin.js (updated with roles, permissions, access level)
├── middleware/
│   ├── auth.js (updated to attach admin info)
│   └── authorize.js (NEW - role/permission checks)
├── controllers/adminController.js (NEW - admin CRUD + RBAC)
├── routes/adminRoute.js (updated with RBAC endpoints)
└── scripts/initSuperAdmin.js (NEW - initialize SuperAdmin)
```

### Frontend
```
client/src/
├── api/rbacApi.js (NEW - RBAC API wrapper)
└── pages/AdminSettings.jsx (updated to show dynamic access level)
```

### Documentation
```
RBAC_IMPLEMENTATION.md (detailed guide with examples)
RBAC_QUICK_START.md (this file)
```

---

## Available Permissions

```javascript
Campaigns:     view_campaigns, create_campaign, approve_campaign, 
               reject_campaign, delete_campaign, edit_campaign

Donations:     view_donations, manage_donations

Admins:        create_admin, view_admins, edit_admin, delete_admin

Donors:        view_donors, manage_donors

Categories:    manage_categories

System:        view_activity_logs, manage_system_settings
```

---

## API Quick Reference

### Create Admin (SuperAdmin only)
```javascript
import * as rbacApi from "../api/rbacApi.js";

const newAdmin = await rbacApi.createAdmin({
  name: "John Doe",
  email: "john@example.com",
  password: "securePassword123",
  role: "Admin",
  permissions: ["view_campaigns", "approve_campaign"]
});
```

### Grant Permissions
```javascript
await rbacApi.grantPermissions(adminId, [
  "delete_campaign",
  "manage_donations"
]);
```

### Revoke Permissions
```javascript
await rbacApi.revokePermissions(adminId, [
  "delete_campaign"
]);
```

### Get All Admins
```javascript
const response = await rbacApi.getAllAdmins();
console.log(response.data); // Array with access levels
```

---

## Protecting Routes (Backend)

### SuperAdmin Only
```javascript
import { onlySuperAdmin } from "../middleware/authorize.js";
import authMiddleware from "../middleware/auth.js";

router.post("/admin/create", authMiddleware, onlySuperAdmin, controller);
```

### Specific Permission Required
```javascript
import { hasPermission } from "../middleware/authorize.js";
import { PERMISSIONS } from "../models/Admin.js";

router.post(
  "/campaigns/approve",
  authMiddleware,
  hasPermission(PERMISSIONS.APPROVE_CAMPAIGN),
  controller
);
```

### Any of Multiple Permissions
```javascript
import { hasAnyPermission } from "../middleware/authorize.js";

router.post(
  "/campaigns/action",
  authMiddleware,
  hasAnyPermission([
    PERMISSIONS.APPROVE_CAMPAIGN,
    PERMISSIONS.REJECT_CAMPAIGN
  ]),
  controller
);
```

---

## Testing the System

### Test 1: Create a Limited Admin
```bash
# As SuperAdmin
curl -X POST http://localhost:5000/api/admin/rbac/admins \
  -H "Authorization: Bearer <super_admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Limited Admin",
    "email": "limited@example.com",
    "password": "password123",
    "role": "Admin",
    "permissions": ["view_campaigns"]
  }'
```

### Test 2: Check Access Level
- Log in with the limited admin
- Go to AdminSettings
- Access Level should show ~25% (low access)

### Test 3: Grant More Permissions
```bash
# As SuperAdmin
curl -X POST http://localhost:5000/api/admin/rbac/admins/<admin_id>/permissions/grant \
  -H "Authorization: Bearer <super_admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "permissions": ["approve_campaign", "manage_donations"]
  }'
```

After this, log in again - access level should increase to ~46%

---

## Common Scenarios

### Scenario 1: Approval Admin
Create an admin that can only approve/reject campaigns:
```javascript
const approvalAdmin = await rbacApi.createAdmin({
  name: "Approval Manager",
  email: "approval@example.com",
  password: "password123",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "approve_campaign",
    "reject_campaign"
  ]
});
```
**Access Level**: ~45%

### Scenario 2: Full Admin (except deletion)
Create a powerful admin that can't delete:
```javascript
const powerAdmin = await rbacApi.createAdmin({
  name: "Power Admin",
  email: "power@example.com",
  password: "password123",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "create_campaign",
    "approve_campaign",
    "reject_campaign",
    "edit_campaign",
    "view_donations",
    "manage_donations",
    "view_donors",
    "manage_donors",
    "view_activity_logs"
  ]
});
```
**Access Level**: ~80%

### Scenario 3: View-Only Admin
Create a read-only admin for reporting:
```javascript
const reportAdmin = await rbacApi.createAdmin({
  name: "Report Admin",
  email: "reports@example.com",
  password: "password123",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "view_donations",
    "view_donors",
    "view_activity_logs"
  ]
});
```
**Access Level**: ~32%

---

## Monitoring & Activity Logs

All admin actions are automatically logged:
- Create admin
- Update admin
- Delete admin
- Grant permissions
- Revoke permissions

Check activity logs endpoint:
```javascript
GET /api/admin/activity-logs
```

---

## Troubleshooting

### "Only SuperAdmin can perform this action"
- Check if the logged-in admin is actually SuperAdmin
- Verify token hasn't expired
- Ensure you initialized a SuperAdmin with the script

### "Permission denied"
- Check if admin has the required permission
- Verify permission name matches exactly
- Try granting the permission again

### Access level stuck at old value
- Clear browser cache/localStorage
- Log out and log back in
- Check that permission grant/revoke succeeded

---

## Next Steps

1. ✅ **Now**: Use SuperAdmin to create limited admins
2. **Soon**: Build frontend UI for admin management
3. **Later**: Implement permission assignment UI
4. **Future**: Add role templates and audit dashboards

---

## Need Help?

Refer to `RBAC_IMPLEMENTATION.md` for:
- Complete API documentation
- Code examples
- Security considerations
- Advanced usage patterns

---

**Happy Admin Management! 🎉**
