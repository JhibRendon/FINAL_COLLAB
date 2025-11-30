# Admin Role Management UI - Quick Reference Guide

## 🎯 Quick Start

### Access the Page
Navigate to: `http://localhost:5173/admin-role-management`

**Requirements:**
- Must be logged in as SuperAdmin
- Valid JWT token in localStorage
- User must have `role: "SuperAdmin"` in admin object

---

## 📊 Grid View (Default)

### Admin Card Layout
```
┌─────────────────────────────────┐
│ [Avatar] [Status Badge]         │ ← Header (gradient background)
├─────────────────────────────────┤
│ Admin Name                       │
│ admin@example.com               │
│ [Admin Role] [80% Access]      │
│ Created: Nov 30, 2025          │
│ 5 permissions assigned         │
├─────────────────────────────────┤
│ [Edit] [Lock] [Copy] [Delete]  │ ← Action buttons
└─────────────────────────────────┘
```

### Button Functions
- **Edit (✏️)**: Open modal to edit admin
- **Lock/Unlock (🔐/🔓)**: Deactivate/Activate admin
- **Copy (📋)**: Copy admin info to clipboard
- **Delete (🗑️)**: Remove admin with confirmation

---

## 📋 Table View

### Column Headers
| Name | Email | Role | Access | Status | Created | Actions |
|------|-------|------|--------|--------|---------|---------|

### Features
- Click **chevron** (▼) to expand row
- Expandable rows show additional details
- Compact action buttons (Edit, Delete)
- Horizontal scroll on narrow screens

---

## 🔍 Search & Filters

### Search Box
- Located at top of page
- Search by **name** or **email**
- Real-time filtering (no Enter needed)
- Placeholder text: "Search by name or email..."

### Filter Panel (Click Filter Button)
```
┌──────────────────────────────┐
│ Role           │ Status         │
│ ┌────────────┐ │ ┌────────────┐ │
│ │ All Roles ▼│ │ │ All Status ▼│ │
│ └────────────┘ │ └────────────┘ │
├──────────────────────────────┤
│ Sort By        │                 │
│ ┌────────────────────────────┐ │
│ │ Name (A-Z)                ▼│ │
│ └────────────────────────────┘ │
├──────────────────────────────┤
│ [Clear Filters]                │
└──────────────────────────────┘
```

### Filter Options
- **Role**: All, Admin, SuperAdmin, Editor, Viewer
- **Status**: All, Active, Inactive
- **Sort**: Name, Email, Role, Access Level, Newest First

---

## 🎛️ Controls & Actions

### Top Controls
```
[Search Box              ] [Filter] [View: Grid/Table]
[+ Create Admin] [Export CSV] [Refresh]
```

### Stats Bar
Shows:
- Total Admins: X
- Active: Y
- Showing: Z (filtered count)

---

## ✏️ Edit Admin Modal

### Opening Modal
1. Click **Edit** button on any admin card/row
2. Modal appears with admin details

### Modal Sections

#### 1. Role Selection
```
Current Role: [Admin ▼]
├─ Admin
└─ SuperAdmin
```

#### 2. Access Level (Admin only)
```
Access Level: 75%
[●────────────────] ← Slider
0%    50%    100%
```

#### 3. Permissions Grid (Admin only)
```
☑ Create Campaign    ☐ Delete Users
☐ Edit Settings      ☑ View Reports
☐ Manage Admins      ☑ Export Data
```

#### 4. Status Toggle
```
☑ Active (or ☐ Inactive)
```

#### 5. Action Buttons
- **Save Changes** - Save and close modal
- **Cancel** - Close without saving

---

## 🚀 Common Operations

### Create New Admin
1. Click **+ Create Admin** button (top right)
2. Redirects to `/create-admin` page
3. Fill in admin details
4. New admin appears in list after creation

### Edit Admin Role
1. Click **Edit** on admin card
2. Change role from "Admin" to "SuperAdmin" (or vice versa)
3. Update access level if Admin role
4. Select permissions if Admin role
5. Click **Save Changes**
6. Notification shows success/error

### Activate/Deactivate Admin
1. Click **Lock** (activate) or **Unlock** (deactivate) button
2. Status badge updates immediately
3. Admin still visible but marked as inactive

### Delete Admin
1. Click **Delete** button
2. Confirmation dialog appears
3. Click **Yes, delete** to confirm
4. Admin removed from list
5. Success notification shown

### Copy Admin Info
1. Click **Copy** button on admin card
2. Info copied: "Name: ..., Email: ..., Role: ..., Access: ...%"
3. Success notification shows
4. Paste with Ctrl+V (or Cmd+V on Mac)

### Export Admin List
1. Click **Export** button (top right)
2. Filtered list exported as CSV file
3. File name: `admins-2025-11-30.csv`
4. Opens download location

### Refresh Data
1. Click **Refresh** button
2. Loading spinner appears
3. All admins reloaded from server
4. List updated with latest data

---

## 🔔 Notifications

### Types
```
✓ Success: Green border, green icon
✗ Error: Red border, red icon
ℹ Info: Blue border, blue icon
```

### Auto-dismiss
All notifications disappear after 4 seconds

### Examples
- "✓ Admin role updated successfully"
- "✗ Failed to update admin"
- "✓ Admin info copied to clipboard"
- "✓ Admin list exported successfully"

---

## 💡 Tips & Tricks

### Pro Tips
1. **Use Table View for Bulk Operations**
   - Better overview of multiple admins
   - Easier to compare access levels

2. **Use Grid View for Detail Viewing**
   - See all info at a glance
   - Better visual hierarchy

3. **Filter Before Export**
   - Export only filtered results
   - Creates smaller CSV files

4. **Copy Admin Info**
   - Share admin details quickly
   - No need to type info manually

5. **Set Access Level**
   - 100%: Full access
   - 80%+: High access
   - 60-80%: Medium access
   - <60%: Limited access

---

## ⚠️ Important Notes

### SuperAdmin Privileges
- Only SuperAdmins can access this page
- SuperAdmins cannot edit other SuperAdmins
- SuperAdmins have 100% access level always

### Admin Permissions
- Individual permissions only apply to "Admin" role
- SuperAdmin role automatically gets all permissions
- Permissions affect what features admin can access

### Deactivated Admins
- Can still log in but with limited access
- Should be reactivated if needed again
- Consider deletion for permanent removal

---

## 🐛 Troubleshooting

### Problem: "Access Denied" Message
**Solution:**
- Ensure you're logged in as SuperAdmin
- Check browser console for errors
- Verify JWT token is valid
- Try logging out and back in

### Problem: Admins List Not Loading
**Solution:**
- Click **Refresh** button
- Check network tab in DevTools
- Verify backend server is running
- Look for API error messages

### Problem: Edit Modal Not Opening
**Solution:**
- Try refreshing the page
- Clear browser cache
- Check if admin is deleted from another tab
- Try clicking Edit again

### Problem: Changes Not Saving
**Solution:**
- Check form for validation errors
- Verify all required fields are filled
- Look for error notification
- Check network tab for API errors

---

## 📊 Data Display Reference

### Badge Colors
```
Role Badges:
🟨 SuperAdmin - Gold gradient
🔵 Admin - Blue
🟦 Editor - Info blue
🟧 Viewer - Orange

Access Badges:
🟢 100% - Full Access (green)
🔵 80%+ - High Access (blue)
🟡 60-80% - Medium Access (orange)
🔴 <60% - Limited Access (red)

Status Badges:
🟢 Active - Green
🔴 Inactive - Red
```

---

## 🎓 Understanding Admin Roles

### Admin Role
- Limited permissions
- Access level controlled by slider (0-100%)
- Can have specific permissions assigned
- Can be deactivated without deletion
- Suitable for regular staff

### SuperAdmin Role
- Full permissions (all features)
- 100% access level (always)
- Cannot be edited by other users
- Complete system access
- Use sparingly for security

---

## 📱 Mobile Usage

### Mobile View
- Single column grid
- Stacked buttons
- Full-width search box
- Bottom filter controls
- Readable font sizes

### Best Practices
- Use table view with minimal columns
- Filter to reduce scrolling
- Use landscape mode for better view
- Tap twice for expanded details

---

## 🔐 Security Best Practices

### Do's ✅
- Regularly audit admin roles
- Use strong passwords for admins
- Deactivate unused accounts
- Monitor role changes
- Keep superadmin count minimal

### Don'ts ❌
- Don't share admin credentials
- Don't give unnecessary permissions
- Don't leave admins inactive too long
- Don't delete active admins without backup
- Don't allow unauthorized role changes

---

## 📞 Support Commands

### View Logs
```javascript
// Open browser console (F12)
// View recent actions
console.log("Last action:", lastAction);
```

### Force Refresh
```javascript
// Hard refresh page
Ctrl+Shift+R (Windows)
Cmd+Shift+R (Mac)
```

### Clear Cache
```javascript
// Clear localStorage if needed
localStorage.clear(); // ⚠️ Clears all data
```

---

## 🎯 Workflow Examples

### Example 1: Create & Configure New Admin
1. Click **+ Create Admin**
2. Fill in: Name, Email, Password
3. Admin created with default "Admin" role
4. Click **Edit** on new admin
5. Set Access Level to 80%
6. Select permissions: Edit Campaigns, View Reports
7. Click **Save Changes**
8. New admin ready to use

### Example 2: Bulk Update Permissions
1. Filter by Role: "Admin"
2. For each admin:
   - Click **Edit**
   - Update permissions
   - Click **Save Changes**
3. All admins updated with new permissions

### Example 3: Export Report
1. Filter by Status: "Active"
2. Filter by Role: "Admin"
3. Click **Export**
4. CSV file downloads
5. Open in Excel/Sheets
6. Generate reports or share with team

---

## 📈 Performance Notes

### Large Admin Lists
- Use table view for scrolling
- Filter to reduce rendered items
- Sorting doesn't affect loading
- Search is real-time (may be slow with many items)

### Optimization Tips
- Clear filters regularly
- Use specific search terms
- Limit displayed admins with filters
- Close modals when done

---

**Last Updated:** November 30, 2025
**Version:** 1.0.0
