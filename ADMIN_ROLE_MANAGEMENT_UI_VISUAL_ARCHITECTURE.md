# Admin Role Management UI - Visual Architecture Guide

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    USER INTERFACE LAYER                     │
├─────────────────────────────────────────────────────────────┤
│                  AdminRoleManagement.jsx                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Header (Title + Action Buttons)                     │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ Controls (Search + Filter + View Mode)              │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ Filters Panel (Optional)                            │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ Stats Bar (Total, Active, Showing)                  │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ Content Area:                                       │   │
│  │  ├─ Grid View (Cards)  or  Table View              │   │
│  │  └─ Modal (Edit Admin)                             │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
           ⬇️ (Uses Axios + localStorage)
┌─────────────────────────────────────────────────────────────┐
│                    API INTEGRATION LAYER                    │
├─────────────────────────────────────────────────────────────┤
│ axios.get/put/delete + JWT Authorization Header            │
└─────────────────────────────────────────────────────────────┘
           ⬇️ (HTTP Requests)
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND API LAYER                        │
├─────────────────────────────────────────────────────────────┤
│ GET    /api/admin/rbac/admins           - Fetch all admins  │
│ GET    /api/admin/rbac/roles            - Get roles         │
│ GET    /api/admin/rbac/permissions      - Get permissions   │
│ PUT    /api/admin/rbac/admins/:id       - Update admin      │
│ DELETE /api/admin/rbac/admins/:id       - Delete admin      │
│ PATCH  /api/admin/rbac/admins/:id/*     - Toggle status     │
└─────────────────────────────────────────────────────────────┘
           ⬇️ (Database Operations)
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE LAYER                           │
├─────────────────────────────────────────────────────────────┤
│ MongoDB: Admin collection with role, permissions, status   │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Component Structure

```
AdminRoleManagement.jsx
│
├── 🔐 Authentication Check (useEffect)
│   ├─ Verify JWT token exists
│   ├─ Check SuperAdmin role
│   └─ Redirect if unauthorized
│
├── 📦 Data Fetching (fetchAllData)
│   ├─ GET /api/admin/rbac/admins
│   ├─ GET /api/admin/rbac/roles
│   └─ GET /api/admin/rbac/permissions
│
├── 🎨 UI Rendering
│   ├─ Page Header
│   │  ├─ Title + Icon
│   │  └─ Action Buttons (Create, Export, Refresh)
│   │
│   ├─ Page Controls
│   │  ├─ Search Box
│   │  ├─ Filter Toggle
│   │  └─ View Mode Selector
│   │
│   ├─ Filters Panel (Optional)
│   │  ├─ Role Filter
│   │  ├─ Status Filter
│   │  ├─ Sort Options
│   │  └─ Clear Filters Button
│   │
│   ├─ Stats Bar
│   │  ├─ Total Admins
│   │  ├─ Active Count
│   │  └─ Filtered Count
│   │
│   └─ Content Area
│      ├─ Grid View (if viewMode === "grid")
│      │  └─ Admin Cards (map through filtered admins)
│      │     └─ [Edit] [Lock] [Copy] [Delete] buttons
│      │
│      └─ Table View (if viewMode === "table")
│         └─ Table with rows
│            └─ Expandable rows with actions
│
├── 🔄 State Management
│   ├─ Admin data (filtered, sorted)
│   ├─ UI state (search, filters, view mode)
│   ├─ Edit modal state
│   └─ Notification state
│
├── 🔐 CRUD Operations
│   ├─ handleEditAdmin (GET + open modal)
│   ├─ handleSaveChanges (PUT)
│   ├─ handleDeleteAdmin (DELETE + confirm)
│   ├─ handleToggleStatus (PATCH activate/deactivate)
│   └─ handleResetPermissions (PUT with defaults)
│
└── 🎛️ Utility Functions
    ├─ getFilteredAdmins (filter + sort)
    ├─ getRoleColor (UI helper)
    ├─ getAccessLevelBadge (UI helper)
    ├─ formatDate (format helper)
    ├─ showNotification (toast helper)
    └─ handleExportAdmins (CSV export)
```

---

## 🔄 Data Flow Diagram

```
User Interaction
    ⬇️
Browser Event (click, input, etc)
    ⬇️
Event Handler (onClick, onChange)
    ⬇️
State Update (setState)
    ⬇️
Re-render Component
    ⬇️
Display Updated UI
    ⬇️
API Call (if needed)
    ⬇️
Backend Processing
    ⬇️
Database Update
    ⬇️
Response to Frontend
    ⬇️
Update State with New Data
    ⬇️
Re-render with New Data
    ⬇️
Show Notification
    ⬇️
✅ Complete
```

---

## 🎛️ State Management Diagram

```
┌─ Authentication State
│  ├─ admin (current logged-in admin)
│  └─ loading (initial load)
│
├─ Data State
│  ├─ admins (all admins)
│  ├─ availableRoles (list of roles)
│  └─ availablePermissions (list of permissions)
│
├─ UI State
│  ├─ searchTerm (search input)
│  ├─ filterRole (selected role filter)
│  ├─ filterStatus (selected status filter)
│  ├─ sortBy (selected sort option)
│  ├─ viewMode (grid or table)
│  ├─ expandedAdmin (expanded table row)
│  └─ showFilters (filter panel visibility)
│
├─ Edit Modal State
│  ├─ isEditingModal (modal visibility)
│  ├─ editingAdmin (admin being edited)
│  ├─ editFormData (form values)
│  ├─ isSaving (save operation in progress)
│  │  ├─ role
│  │  ├─ permissions
│  │  ├─ accessLevel
│  │  └─ isActive
│  │
│  └─ Notification State
│     ├─ title
│     ├─ message
│     └─ type (success/error/info)
```

---

## 🎯 User Interaction Flows

### Flow 1: View Admins (Default)
```
Page Loads
    ⬇️
Check Auth (JWT + SuperAdmin role)
    ⬇️
Fetch Data (admins, roles, permissions)
    ⬇️
Render Grid View with Admin Cards
    ⬇️
User Sees List of All Admins
```

### Flow 2: Search Admins
```
User Types in Search Box
    ⬇️
Search Input Updates State
    ⬇️
getFilteredAdmins() Recalculates
    ⬇️
Grid/Table Re-renders with Filtered Results
    ⬇️
Display Matches in Real-time
```

### Flow 3: Edit Admin
```
User Clicks Edit Button on Card
    ⬇️
handleEditAdmin(admin) Called
    ⬇️
Set editingAdmin State
    ⬇️
Populate Form with Admin Data
    ⬇️
Open Edit Modal
    ⬇️
User Updates Fields
    ⬇️
User Clicks Save Changes
    ⬇️
handleSaveChanges() Called
    ⬇️
PUT /api/admin/rbac/admins/:id
    ⬇️
Backend Validates & Updates
    ⬇️
Response with Updated Admin
    ⬇️
Update State with New Data
    ⬇️
Show Success Notification
    ⬇️
Close Modal
```

### Flow 4: Delete Admin
```
User Clicks Delete Button
    ⬇️
Confirmation Dialog Shows
    ⬇️
User Confirms Delete
    ⬇️
handleDeleteAdmin() Called
    ⬇️
DELETE /api/admin/rbac/admins/:id
    ⬇️
Backend Removes Admin
    ⬇️
Response Confirms Deletion
    ⬇️
Update State (remove from list)
    ⬇️
Show Success Notification
    ⬇️
Display Updated List
```

---

## 🎨 Visual Layout Breakdown

### Header Section
```
┌─────────────────────────────────────────────────────────┐
│ 🔐 Admin Role Management                                │
│ Manage admin accounts, roles, and permissions           │
│                                          [+ Create] [Export] [Refresh]
└─────────────────────────────────────────────────────────┘
```

### Controls Section
```
┌─────────────────────────────────────────────────────────┐
│ 🔍 [Search by name or email...]   [Filter] [Grid ▼]    │
└─────────────────────────────────────────────────────────┘
```

### Filters Panel (When Opened)
```
┌─────────────────────────────────────────────────────────┐
│ Role: [All Roles ▼] | Status: [All Statuses ▼]         │
│ Sort By: [Name (A-Z) ▼] | [Clear Filters]              │
└─────────────────────────────────────────────────────────┘
```

### Stats Bar
```
┌─────────────────────────────────────────────────────────┐
│ Total Admins: 5  │ Active: 4  │ Showing: 3              │
└─────────────────────────────────────────────────────────┘
```

### Grid View (3 Columns)
```
┌──────────────┬──────────────┬──────────────┐
│   CARD 1     │   CARD 2     │   CARD 3     │
├──────────────┼──────────────┼──────────────┤
│   CARD 4     │   CARD 5     │              │
└──────────────┴──────────────┴──────────────┘
```

### Single Card Structure
```
┌─────────────────────────────────────┐
│ [A] [ACTIVE]                        │  ← Header with avatar & status
├─────────────────────────────────────┤
│ John Doe                            │  ← Name
│ john@example.com                    │  ← Email
│ [Admin] [80%]                       │  ← Badges
│ Created: Nov 30, 2025               │
│ 5 permissions                       │
├─────────────────────────────────────┤
│ [Edit] [Lock] [Copy] [Delete]       │  ← Actions
└─────────────────────────────────────┘
```

### Table View Structure
```
┌───────┬──────────────┬──────────┬────────┬──────────┬──────────┬─────────┐
│ Name  │ Email        │ Role     │Access  │ Status   │ Created  │Actions  │
├───────┼──────────────┼──────────┼────────┼──────────┼──────────┼─────────┤
│ John  │ john@ex.com  │ Admin    │80%     │ Active   │ Nov 30   │ ✏️ 🗑️  │
├───────┼──────────────┼──────────┼────────┼──────────┼──────────┼─────────┤
│ Jane  │ jane@ex.com  │ Admin    │60%     │ Inactive │ Nov 29   │ ✏️ 🗑️  │
└───────┴──────────────┴──────────┴────────┴──────────┴──────────┴─────────┘
```

### Edit Modal Structure
```
┌─────────────────────────────────────┐
│ Edit Admin: John Doe           [✕]  │  ← Header with close
├─────────────────────────────────────┤
│ Role: [Admin ▼]                     │  ← Role selector
│ Access Level: 80%                   │
│ [●────────────────] 0%  50%  100%   │  ← Slider
│ Permissions: (checkboxes)           │
│ ☑ Create Campaign                   │
│ ☐ Delete Users                      │
│ ✓ Active                            │  ← Status toggle
├─────────────────────────────────────┤
│ [Cancel] [Save Changes]             │  ← Actions
└─────────────────────────────────────┘
```

---

## 🔐 Security Architecture

```
┌─ Frontend Security
│  ├─ Check JWT Token Existence
│  ├─ Verify SuperAdmin Role
│  ├─ Store Token Securely (localStorage)
│  └─ Include Token in All Requests
│
└─ Backend Security (Expected)
   ├─ Verify JWT Token
   ├─ Check Authorization (SuperAdmin)
   ├─ Validate Input Data
   ├─ Sanitize Database Queries
   └─ Log All Changes
```

---

## 📱 Responsive Breakpoints

```
┌─ Small Mobile (< 480px)
│  └─ Single column, full-width
│
├─ Mobile (480-768px)
│  └─ 1 column, stacked buttons
│
├─ Tablet (768-1024px)
│  └─ 2 columns, inline controls
│
├─ Desktop (1024-1440px)
│  └─ 3 columns, expanded layout
│
└─ Large Desktop (> 1440px)
   └─ 4 columns, full featured
```

---

## 🎨 CSS Architecture

```
AdminRoleManagement.css
├─ CSS Variables (Colors, Sizes)
├─ Main Container Styles
├─ Notification Styles
├─ Page Header Styles
├─ Button Styles
├─ Controls & Search Styles
├─ Filters Panel Styles
├─ Stats Bar Styles
├─ Grid View Styles
│  ├─ Admin Card
│  ├─ Card Header
│  ├─ Card Content
│  └─ Card Actions
├─ Table View Styles
│  ├─ Table Structure
│  ├─ Row Styling
│  └─ Action Buttons
├─ Modal Styles
│  ├─ Modal Overlay
│  ├─ Modal Content
│  ├─ Modal Header
│  ├─ Modal Body
│  └─ Modal Footer
├─ Form Styles
│  ├─ Form Groups
│  ├─ Input Controls
│  ├─ Sliders
│  ├─ Checkboxes
│  └─ Selects
├─ Badge & Label Styles
├─ Responsive Design
│  ├─ Tablet Breakpoints
│  ├─ Mobile Breakpoints
│  └─ Small Mobile Breakpoints
└─ Animations & Transitions
```

---

## 🔄 Component Lifecycle

```
1. MOUNTING
   ├─ Component Renders
   ├─ useEffect: Check Auth
   ├─ Verify JWT + SuperAdmin
   └─ Fetch Data
            ⬇️
2. LOADING
   ├─ Show Loading Spinner
   ├─ Fetch all data concurrently
   └─ Set State with Data
            ⬇️
3. MOUNTED
   ├─ Render Full UI
   ├─ Display Admins
   └─ Ready for Interaction
            ⬇️
4. INTERACTION
   ├─ User Actions
   ├─ State Updates
   ├─ Re-renders
   └─ API Calls
            ⬇️
5. UPDATES
   ├─ Show Loading
   ├─ Make API Request
   ├─ Update State
   ├─ Show Notification
   └─ Re-render
            ⬇️
6. UNMOUNTING (Optional)
   └─ Cleanup (if needed)
```

---

## 🎯 Feature Decision Tree

```
User Lands on Page
    ⬇️
    ├─ Is User Authenticated?
    │  ├─ NO → Redirect to Login
    │  └─ YES → Continue
    │
    ├─ Is User SuperAdmin?
    │  ├─ NO → Redirect to Dashboard
    │  └─ YES → Continue
    │
    └─ Display Admin Management UI
       ⬇️
       ├─ Which View Mode?
       │  ├─ Grid View → Display Cards
       │  └─ Table View → Display Table
       │
       ├─ Apply Filters?
       │  ├─ Search → Filter by Name/Email
       │  ├─ Role Filter → Filter by Role
       │  ├─ Status Filter → Filter by Status
       │  └─ Sort By → Sort Results
       │
       └─ Which Action?
          ├─ Edit → Open Edit Modal
          ├─ Toggle → Activate/Deactivate
          ├─ Copy → Copy to Clipboard
          ├─ Delete → Show Confirmation
          ├─ Export → Download CSV
          ├─ Refresh → Reload Data
          └─ Create → Go to Create Page
```

---

## 📊 Data Flow Example: Edit Admin

```
User Interface
    │
    └─→ User clicks "Edit"
        │
        ├─→ handleEditAdmin(admin)
        │   ├─ setEditingAdmin(admin)
        │   ├─ setEditFormData(admin data)
        │   └─ setIsEditingModal(true)
        │
        └─→ Edit Modal Renders
            │
            └─→ User modifies fields:
                ├─ Changes role to SuperAdmin
                ├─ Adjusts access level to 90%
                └─ Adds/removes permissions
                    │
                    └─→ User clicks "Save Changes"
                        │
                        ├─→ handleSaveChanges()
                        │   ├─ setIsSaving(true)
                        │   ├─ Build request payload
                        │   │  ├─ role: "SuperAdmin"
                        │   │  ├─ permissions: [...]
                        │   │  └─ accessLevel: 90
                        │   │
                        │   └─→ axios.put(...) ← API Call
                        │       │
                        │       ├─→ Backend
                        │       │   ├─ Verify Auth
                        │       │   ├─ Validate Input
                        │       │   ├─ Update Database
                        │       │   └─ Return Updated Admin
                        │       │
                        │       └─→ Response Received
                        │           ├─ Update admin in state
                        │           ├─ showNotification("Success")
                        │           ├─ setIsEditingModal(false)
                        │           └─ Grid Re-renders
                        │               └─ Display Updated Card
                        │
                        └─→ ✅ Complete
```

---

## 🎓 Key Integration Points

```
1. Authentication
   └─ localStorage.getItem("admin") + localStorage.getItem("token")

2. API Endpoints
   └─ http://localhost:5000/api/admin/rbac/*

3. Protected Routes
   └─ <SuperAdminRoute> wrapper

4. Router
   └─ /admin-role-management path

5. Notifications
   └─ Toast notifications (auto-dismiss)

6. State Management
   └─ React hooks (useState, useEffect, useCallback)

7. Styling
   └─ CSS variables + responsive media queries
```

---

**Architecture Overview Complete ✅**

This visual guide should help you understand how the Admin Role Management UI is structured, how data flows through the system, and how all the pieces fit together.
