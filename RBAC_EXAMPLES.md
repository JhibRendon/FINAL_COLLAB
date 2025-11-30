# RBAC System - Real-World Examples

## Overview
This document demonstrates practical examples of how to use the RBAC system in various scenarios.

---

## Example 1: Campaign Approval Workflow

### Scenario
A donor submits a campaign. The SuperAdmin wants to:
1. Create an "Approval Admin" who can only view and approve campaigns
2. Restrict deletion and editing to SuperAdmin only

### Implementation

#### Backend - Protect Campaign Approval Endpoint
```javascript
// server/src/routes/campaignRoute.js
import { hasPermission } from "../middleware/authorize.js";
import { PERMISSIONS } from "../models/Admin.js";
import authMiddleware from "../middleware/auth.js";

// Only admins with approve_campaign permission can approve
router.post(
  "/:id/approve",
  authMiddleware,
  hasPermission(PERMISSIONS.APPROVE_CAMPAIGN),
  campaignController.approveCampaign
);

// Delete campaign - SuperAdmin only
router.delete(
  "/:id",
  authMiddleware,
  onlySuperAdmin,
  campaignController.deleteCampaign
);
```

#### SuperAdmin Setup
```javascript
// Create the approval admin
const approvalAdmin = await rbacApi.createAdmin({
  name: "Campaign Approver",
  email: "approver@example.com",
  password: "SecurePass123!",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "approve_campaign",
    "reject_campaign",
    "view_activity_logs"
  ]
});
// Access Level: ~39%
```

#### Result
- ✅ Approver can view all campaigns
- ✅ Approver can approve campaigns
- ✅ Approver can reject campaigns
- ❌ Approver cannot delete campaigns
- ❌ Approver cannot create campaigns
- ✅ Visible access level: 39% (Limited but specific)

---

## Example 2: Financial Administrator

### Scenario
Organization needs someone to:
- View all donations
- Process donations manually
- Generate donation reports
- But NOT approve campaigns or manage admins

### Implementation

#### SuperAdmin Creates Financial Admin
```javascript
const financialAdmin = await rbacApi.createAdmin({
  name: "Financial Manager",
  email: "finance@example.com",
  password: "SecurePass456!",
  role: "Admin",
  permissions: [
    "view_campaigns",      // To see which campaigns money goes to
    "view_donations",      // Essential for their job
    "manage_donations",    // Process donations
    "view_donors",         // See who donated
    "view_activity_logs"   // Audit trail
  ]
});
// Access Level: ~45%
```

#### Backend Protection
```javascript
// Donation management endpoint
router.post(
  "/process",
  authMiddleware,
  hasPermission(PERMISSIONS.MANAGE_DONATIONS),
  donationController.processDonation
);

// Reporting endpoint
router.get(
  "/report",
  authMiddleware,
  hasPermission(PERMISSIONS.VIEW_DONATIONS),
  donationController.generateReport
);
```

#### Result
- ✅ Can view donation history
- ✅ Can process donations
- ✅ Can generate financial reports
- ❌ Cannot approve/reject campaigns
- ❌ Cannot create or delete admins
- ✅ Access Level: 45% (Clear financial authority)

---

## Example 3: Multi-Level Approval System

### Scenario
Organization implements:
1. Donor submits campaign → pending
2. Reviewer checks → approves/rejects
3. Approver finalizes → activates

### Implementation

#### Create Reviewer Role
```javascript
const reviewerAdmin = await rbacApi.createAdmin({
  name: "Campaign Reviewer",
  email: "reviewer@example.com",
  password: "SecurePass789!",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "edit_campaign"  // Can modify campaign details
  ]
});
// Access Level: ~21%
```

#### Create Approver Role
```javascript
const approverAdmin = await rbacApi.createAdmin({
  name: "Campaign Approver",
  email: "approver@example.com",
  password: "SecurePass000!",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "approve_campaign",
    "reject_campaign"
  ]
});
// Access Level: ~39%
```

#### Backend Workflow
```javascript
// Reviewer can edit campaign details
router.put(
  "/:id",
  authMiddleware,
  hasPermission(PERMISSIONS.EDIT_CAMPAIGN),
  campaignController.updateCampaign
);

// Approver finalizes
router.post(
  "/:id/approve",
  authMiddleware,
  hasPermission(PERMISSIONS.APPROVE_CAMPAIGN),
  campaignController.approveCampaign
);
```

#### Result
- Clear separation of duties
- Each admin has exactly the permissions needed
- Access levels show responsibility level (21% → 39%)
- SuperAdmin can override at any point

---

## Example 4: Graduated Access Levels

### Scenario
Organization wants to hire admins and gradually increase permissions as they prove competent.

#### Onboarding Phase
```javascript
// New hire - observation role
const newHire = await rbacApi.createAdmin({
  name: "New Team Member",
  email: "newhire@example.com",
  password: "SecurePass111!",
  role: "Admin",
  permissions: [
    "view_campaigns",
    "view_donations",
    "view_donors",
    "view_activity_logs"
  ]
});
// Access Level: 32% (View-only, can observe)
```

#### After 1 Month - More Responsibilities
```javascript
// Grant approval permission
await rbacApi.grantPermissions(newHireId, [
  "approve_campaign",
  "reject_campaign"
]);
// Access Level increases to: 45%

// SuperAdmin logs this in activity logs
```

#### After 3 Months - Full Trust
```javascript
// Grant more permissions
await rbacApi.grantPermissions(newHireId, [
  "create_campaign",
  "edit_campaign",
  "manage_donations",
  "manage_donors"
]);
// Access Level increases to: 80%
```

#### Result
- Clear progression path
- Admin can see responsibility growth in access level
- SuperAdmin can revoke if issues arise
- Activity logs show progression history

---

## Example 5: Donor Support Team

### Scenario
Create an admin who helps donors but has no campaign authority.

```javascript
const supportAdmin = await rbacApi.createAdmin({
  name: "Donor Support",
  email: "support@example.com",
  password: "SecurePass222!",
  role: "Admin",
  permissions: [
    "view_donors",      // Look up donor info
    "manage_donors",    // Update donor profile
    "view_donations",   // Check donation history
    "view_activity_logs" // See what happened
  ]
});
// Access Level: 32%
```

#### Backend Implementation
```javascript
// Support can help donors with their profiles
router.put(
  "/donor/:id",
  authMiddleware,
  hasPermission(PERMISSIONS.MANAGE_DONORS),
  donorController.updateDonor
);

// But cannot approve campaigns
router.post(
  "/campaign/:id/approve",
  authMiddleware,
  hasPermission(PERMISSIONS.APPROVE_CAMPAIGN), // Support doesn't have this
  campaignController.approveCampaign // Will get 403 error
);
```

#### Result
- ✅ Can help donors effectively
- ❌ Cannot interfere with campaigns
- ✅ Access Level: 32% (Limited, as intended)

---

## Example 6: Monitoring & Upgrades

### SuperAdmin Monitoring Activity
```javascript
// Get all admins
const allAdmins = await rbacApi.getAllAdmins();

// Show admin with their access level
allAdmins.data.forEach(admin => {
  console.log(`${admin.name}: ${admin.accessLevel}% (${admin.role})`);
  console.log(`  Permissions: ${admin.permissions.length}`);
  if (admin.role === "Admin") {
    console.log(`  Created by: ${admin.createdBy?.name}`);
  }
});

/* Output:
SuperAdmin: 100% (SuperAdmin)
Campaign Approver: 39% (Admin)
  Permissions: 3
  Created by: SuperAdmin
Financial Manager: 45% (Admin)
  Permissions: 5
  Created by: SuperAdmin
Donor Support: 32% (Admin)
  Permissions: 4
  Created by: SuperAdmin
*/
```

### Check Activity Log
```javascript
// View who did what
const logs = await axios.get(
  "http://localhost:5000/api/admin/activity-logs",
  {
    headers: { Authorization: `Bearer ${token}` }
  }
);

// Shows things like:
// - "SuperAdmin created admin 'Campaign Approver'"
// - "SuperAdmin granted 3 permissions to 'Financial Manager'"
// - "SuperAdmin revoked 'delete_campaign' from 'Campaign Approver'"
```

---

## Example 7: Emergency Access Revocation

### Scenario
An admin's account is compromised. SuperAdmin needs to revoke all permissions.

#### Immediate Action
```javascript
// Revoke all permissions - lock them out
const allPermissions = [
  "create_campaign", "view_campaigns", "approve_campaign",
  "reject_campaign", "delete_campaign", "edit_campaign",
  "view_donations", "manage_donations",
  "create_admin", "view_admins", "edit_admin", "delete_admin",
  "view_donors", "manage_donors",
  "manage_categories",
  "view_activity_logs", "manage_system_settings"
];

await rbacApi.revokePermissions(compromisedAdminId, allPermissions);

// Now access level: 0% (locked out)
```

#### Result
- Admin still exists in system (for audit trail)
- Access level shows 0% (clearly indicates locked out)
- Can be restored by granting permissions again
- Activity log shows revocation

---

## Example 8: Permission-Based Frontend UI

### Conditional Rendering (Frontend)
```javascript
import { getAvailablePermissions } from "../api/rbacApi.js";

const AdminPanel = ({ admin }) => {
  const [permissions, setPermissions] = useState(null);

  useEffect(() => {
    const loadPermissions = async () => {
      const data = await getAvailablePermissions();
      setPermissions(data.data.permissions);
    };
    loadPermissions();
  }, []);

  // Only show campaign approval section if they have permission
  const canApprove = admin?.permissions?.includes(
    permissions?.APPROVE_CAMPAIGN
  );

  return (
    <div>
      {/* Always show dashboard */}
      <Dashboard admin={admin} />

      {/* Only if they can approve */}
      {canApprove && (
        <CampaignApprovalSection />
      )}

      {/* Only if they can manage donations */}
      {admin?.permissions?.includes(permissions?.MANAGE_DONATIONS) && (
        <DonationManagementSection />
      )}

      {/* SuperAdmin only section */}
      {admin?.role === "SuperAdmin" && (
        <AdminManagementPanel />
      )}
    </div>
  );
};
```

---

## Example 9: API Response Parsing

### What You Get From API
```javascript
// After creating an admin with 3 permissions
const response = await rbacApi.createAdmin({
  name: "Reviewer",
  email: "reviewer@example.com",
  password: "pass123",
  role: "Admin",
  permissions: ["view_campaigns", "edit_campaign", "view_donations"]
});

console.log(response);
/* Output:
{
  success: true,
  message: "Admin created successfully",
  data: {
    _id: "507f1f77bcf86cd799439011",
    name: "Reviewer",
    email: "reviewer@example.com",
    role: "Admin",
    permissions: ["view_campaigns", "edit_campaign", "view_donations"],
    accessLevel: 26  // Calculated: 20 + (3/15 * 80) = 26%
  }
}
*/

// You can now display
const { name, role, accessLevel, permissions } = response.data;
console.log(`${name} (${role}) has ${accessLevel}% access with ${permissions.length} permissions`);
// Output: Reviewer (Admin) has 26% access with 3 permissions
```

---

## Example 10: Testing Permission Denial

### Test Case: Admin without permission attempts action
```javascript
// Setup: Create admin without delete permission
const limitedAdmin = await rbacApi.createAdmin({
  name: "Limited",
  email: "limited@example.com",
  password: "pass123",
  role: "Admin",
  permissions: ["view_campaigns"]
});

// Try to delete campaign
try {
  const response = await axios.delete(
    `http://localhost:5000/api/campaigns/123`,
    {
      headers: {
        Authorization: `Bearer ${limitedAdminToken}`
      }
    }
  );
} catch (error) {
  console.log(error.response.status); // 403
  console.log(error.response.data.message);
  // Output: "Permission denied. Required permission: delete_campaign"
}
```

---

## Key Takeaways

1. **Granular Permissions** - Create precise roles for each use case
2. **Access Level as Indicator** - Percentage shows authority level at a glance
3. **Dynamic Updates** - Permissions changes immediately reflected
4. **Audit Trail** - All changes logged and traceable
5. **Flexible System** - Supports many organizational structures
6. **Easy Monitoring** - SuperAdmin can easily track and adjust

---

## Best Practices

✅ **DO:**
- Start with minimal permissions for new admins
- Gradually increase permissions as needed
- Use activity logs to monitor admins
- Revoke permissions that aren't being used
- Maintain one SuperAdmin as fallback
- Document why each permission was granted

❌ **DON'T:**
- Give all permissions to new admins
- Forget to lock out compromised accounts
- Ignore activity logs
- Create multiple SuperAdmins (unless necessary)
- Grant permissions you don't understand
- Delete SuperAdmin accounts without backup

---

**These examples show the flexibility and power of your RBAC system! 🎯**
