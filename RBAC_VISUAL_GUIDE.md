# RBAC System - Visual Architecture & Flow Guide

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    RBAC SYSTEM ARCHITECTURE                     │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐         ┌──────────────────────┐
│   FRONTEND (React)   │         │   BACKEND (Node.js)  │
├──────────────────────┤         ├──────────────────────┤
│  AdminSettings.jsx   │◄───────►│   adminRoute.js      │
│  - Display Access    │ HTTP    │   - RBAC Endpoints   │
│    Level            │ Requests │   - Role Validation  │
│                     │          │                      │
│  rbacApi.js         │          │ authorize.js (NEW)   │
│  - API Wrapper      │          │ - 5 Middleware       │
│  - 8 Functions      │          │   Functions          │
└──────────────────────┘         │                      │
                                 │ adminController.js   │
                                 │ - Admin CRUD         │
                                 │ - Permission Logic   │
                                 │                      │
                                 │ Admin.js (Updated)   │
                                 │ - Roles & Permissions│
                                 └──────────────────────┘
                                           │
                                           ▼
                                 ┌──────────────────┐
                                 │    MongoDB       │
                                 │ (Admin Collection)│
                                 │ - role           │
                                 │ - permissions[]  │
                                 │ - accessLevel    │
                                 └──────────────────┘
```

---

## Role Hierarchy & Permission Flow

```
┌────────────────────────────────────────────────────────┐
│                 ROLE HIERARCHY                          │
└────────────────────────────────────────────────────────┘

                     PEAK (100%)
                        │
                    ┌───┴───┐
                    │       │
               SuperAdmin   │
            (15 permissions)│
            Role: SUPER_    │
                   ADMIN    │
                    │       │
                    ▼       ▼
            ┌───────────────────────┐
            │   Admin Roles (Many)   │
            │ - Approval Admin (3)   │
            │ - Financial (5)        │
            │ - Support (4)          │
            │ - View-Only (4)        │
            │ (0-15 permissions)     │
            │ 20-100% access         │
            └───────────────────────┘

PERMISSION BREAKDOWN:
┌──────────────────────────────────────┐
│ 15 Total Permissions Available       │
├──────────────────────────────────────┤
│ CAMPAIGNS (6)                        │
│ ├─ view_campaigns                   │
│ ├─ create_campaign                  │
│ ├─ approve_campaign                 │
│ ├─ reject_campaign                  │
│ ├─ delete_campaign                  │
│ └─ edit_campaign                    │
│                                      │
│ DONATIONS (2)                        │
│ ├─ view_donations                   │
│ └─ manage_donations                 │
│                                      │
│ ADMINS (4)                          │
│ ├─ create_admin                     │
│ ├─ view_admins                      │
│ ├─ edit_admin                       │
│ └─ delete_admin                     │
│                                      │
│ DONORS (2)                          │
│ ├─ view_donors                      │
│ └─ manage_donors                    │
│                                      │
│ CATEGORIES (1)                      │
│ └─ manage_categories                │
│                                      │
│ SYSTEM (2)                          │
│ ├─ view_activity_logs               │
│ └─ manage_system_settings           │
└──────────────────────────────────────┘
```

---

## Request Flow: Admin Operation

```
CLIENT REQUEST
      │
      ▼
┌─────────────────────────┐
│ Send HTTP Request       │
│ + JWT Token in Header   │
│ POST /api/admin/rbac... │
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│ authMiddleware          │
│ - Verify JWT Token      │
│ - Attach req.admin      │
│ - Check Admin Exists    │
└────────────┬────────────┘
             │
    ┌────────┴──────────┐
    │                   │
    ▼                   ▼
 Valid Token      Invalid Token
    │                   │
    │                   ▼
    │            Return 401 Error
    │                   │
    ▼                   │
┌──────────────────┐    │
│ RBAC Middleware  │    │
│ (onlySuperAdmin, │    │
│  hasPermission)  │    │
│ - Check Role     │    │
│ - Check Perm.    │    │
└────────┬─────────┘    │
         │               │
    ┌────┴──────┐        │
    │           │        │
    ▼           ▼        │
 Allowed   Denied        │
    │           │        │
    │           ▼        │
    │      Return 403    │
    │      Forbidden     │
    │                    │
    ▼                    │
┌───────────────────┐    │
│ Controller Action │    │
│ - Process Request │    │
│ - Update Database │    │
│ - Log Activity    │    │
└────────┬──────────┘    │
         │                │
         ▼                │
┌───────────────────┐    │
│ Calculate Access  │    │
│ Level (if needed) │    │
│ = 20 + (perms/15  │    │
│   × 80)           │    │
└────────┬──────────┘    │
         │                │
         ▼                │
┌───────────────────┐    │
│ Return Response   │    │
│ {                 │    │
│   success: true,  │    │
│   data: {         │    │
│     accessLevel,  │    │
│     ...           │    │
│   }               │    │
│ }                 │    │
└────────┬──────────┘    │
         │                │
         └────┬───────────┘
              │
              ▼
        CLIENT RECEIVES
         RESPONSE & UPDATES UI
```

---

## Admin Creation Flow with Access Level Calculation

```
SuperAdmin clicks "Create Admin"
         │
         ▼
┌──────────────────────────────┐
│ Frontend: rbacApi.createAdmin │
│ {                             │
│   name: "John",               │
│   email: "john@example.com",  │
│   password: "xxx",            │
│   role: "Admin",              │
│   permissions: [              │
│     "view_campaigns",         │
│     "approve_campaign",       │
│     "manage_donations"        │
│   ] (3 permissions)           │
│ }                             │
└──────────────┬────────────────┘
               │
               ▼
    POST /api/admin/rbac/admins
    + JWT Token
               │
               ▼
┌──────────────────────────────┐
│ Backend: adminController      │
│ createAdmin()                 │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Validate Input                │
│ - Email unique?               │
│ - Role valid?                 │
│ - Permissions valid?          │
└──────────────┬────────────────┘
               │ ✓ Valid
               ▼
┌──────────────────────────────┐
│ Hash Password                 │
│ - bcrypt.hash(password, 10)   │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Calculate Access Level        │
│ - Count permissions: 3        │
│ - Formula:                    │
│   20 + (3/15 × 80)            │
│   = 20 + 16                   │
│   = 36%                       │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Save to Database              │
│ {                             │
│   name: "John",               │
│   email: "john@example.com",  │
│   password: "$2b$10$...",     │
│   role: "Admin",              │
│   permissions: [...3 items],  │
│   accessLevel: 36,            │
│   createdBy: superAdminId     │
│ }                             │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Log Activity                  │
│ "ADMIN_CREATED"               │
│ - Action: ADMIN_CREATED       │
│ - Target: John (new admin)    │
│ - By: SuperAdmin              │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Return Response               │
│ {                             │
│   success: true,              │
│   data: {                     │
│     _id: "507f...",           │
│     name: "John",             │
│     email: "john@...",        │
│     role: "Admin",            │
│     permissions: [...],       │
│     accessLevel: 36           │
│   }                           │
│ }                             │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Frontend Displays             │
│ ✅ Admin Created Successfully │
│ John: Admin (36% access)      │
└──────────────────────────────┘
```

---

## Permission Grant Flow

```
SuperAdmin grants "delete_campaign" to John
         │
         ▼
┌──────────────────────────────┐
│ Current State of John:        │
│ Permissions: 3               │
│ - view_campaigns              │
│ - approve_campaign            │
│ - manage_donations            │
│ accessLevel: 36%              │
└──────────────┬────────────────┘
               │
               ▼
POST /api/admin/.../permissions/grant
{
  permissions: ["delete_campaign"]
}
               │
               ▼
┌──────────────────────────────┐
│ Backend: grantPermissions()   │
│ - Find admin: John            │
│ - Add to permissions: [+1]    │
│ - Now: 4 permissions          │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Recalculate Access Level      │
│ = 20 + (4/15 × 80)            │
│ = 20 + 21.33                  │
│ = 41% (rounded)               │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Update Database               │
│ John's new state:             │
│ Permissions: 4 (+1 new)       │
│ accessLevel: 41% (updated)    │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Log Activity                  │
│ "PERMISSIONS_GRANTED"         │
│ - Granted 1 permission        │
│ - To: John                    │
│ - By: SuperAdmin              │
└──────────────┬────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ Return Response               │
│ {                             │
│   success: true,              │
│   data: {                     │
│     name: "John",             │
│     permissions: [+new],      │
│     accessLevel: 41           │
│   }                           │
│ }                             │
└──────────────┬────────────────┘
               │
               ▼
Admin Updates UI:
John: Admin (41% access) ← Increased!
```

---

## Access Level Visual Scale

```
╔═══════════════════════════════════════════════════════════╗
║           ACCESS LEVEL VISUAL REPRESENTATION              ║
╚═══════════════════════════════════════════════════════════╝

0%                          50%                          100%
│                           │                             │
├───────────────────────────┼──────────────────────────────┤
│ LIMITED 🟠                │ MODERATE 🟡    │ HIGH 🔵    │ FULL 🟢│
│ (0-59%)                   │ (60-79%)       │ (80-99%)  │(100%) │

┌─────────────────────────────────────────────────────────┐
│                    Typical Ranges                        │
├─────────────────────────────────────────────────────────┤
│ View-Only Admin       20-30% 🟠  (read permissions)     │
│ Limited Admin         30-50% 🟠  (a few write perms)    │
│ Standard Admin        50-70% 🟡  (moderate perms)       │
│ Advanced Admin        70-90% 🔵  (most permissions)     │
│ SuperAdmin           100%    🟢  (all permissions)      │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│           Color Coding in AdminSettings UI               │
├─────────────────────────────────────────────────────────┤
│ 🟠 Orange   20% │ 25% │ 30% │ 36% │ 41% │ 50% │ 59%     │
│ 🟡 Yellow   60% │ 65% │ 70% │ 75% │ 79%                 │
│ 🔵 Blue     80% │ 85% │ 90% │ 95% │ 99%                 │
│ 🟢 Green    100%                                        │
└─────────────────────────────────────────────────────────┘
```

---

## Middleware Execution Chain

```
REQUEST
  │
  ├─► authMiddleware
  │   ├─ Verify JWT token
  │   ├─ Find admin in DB
  │   ├─ Attach req.admin
  │   └─ Continue if valid
  │
  ├─► onlySuperAdmin (if needed)
  │   ├─ Check req.admin.role
  │   ├─ Return 403 if not SUPER_ADMIN
  │   └─ Continue if SuperAdmin
  │
  ├─► hasPermission(perm) (if needed)
  │   ├─ Check req.admin.permissions
  │   ├─ Return 403 if permission missing
  │   └─ Continue if permission granted
  │
  └─► Controller Action
      ├─ Process request
      ├─ Update database
      ├─ Log activity
      └─ Return response
```

---

## Database Schema Evolution

```
BEFORE (Original Admin):
┌─────────────┐
│ Admin       │
├─────────────┤
│ _id         │
│ name        │
│ email       │
│ password    │
│ role        │ ← Simple string
│ profileImg  │
│ contact     │
│ address     │
│ avatar      │
│ resetCode   │
│ resetExp    │
│ createdAt   │
└─────────────┘

AFTER (RBAC Enhanced):
┌──────────────────────┐
│ Admin                │
├──────────────────────┤
│ _id                  │
│ name                 │
│ email                │
│ password             │
│ role ✨              │ ← Enum: SuperAdmin|Admin
│ permissions[] ✨     │ ← Array of permission strings
│ accessLevel ✨       │ ← Calculated number (0-100)
│ createdBy ✨         │ ← Reference to creator
│ isActive ✨          │ ← Boolean flag
│ profileImg           │
│ contact              │
│ address              │
│ avatar               │
│ resetCode            │
│ resetExp             │
│ createdAt            │
│ updatedAt ✨         │ ← Timestamp tracking
└──────────────────────┘

✨ = New/Enhanced fields
```

---

## API Response Examples

### Create Admin Response
```json
{
  "success": true,
  "message": "Admin created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "Admin",
    "permissions": [
      "view_campaigns",
      "approve_campaign",
      "manage_donations"
    ],
    "accessLevel": 36
  }
}
```

### Get All Admins Response
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439010",
      "name": "SuperAdmin",
      "email": "super@example.com",
      "role": "SuperAdmin",
      "permissions": [15 total],
      "accessLevel": 100,
      "createdAt": "2025-11-28T..."
    },
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "Admin",
      "permissions": [3 total],
      "accessLevel": 36,
      "createdBy": "507f1f77bcf86cd799439010",
      "createdAt": "2025-11-28T..."
    }
  ]
}
```

### Grant Permissions Response
```json
{
  "success": true,
  "message": "Permissions granted successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "permissions": [4 total],
    "accessLevel": 41
  }
}
```

---

## Frontend UI Components

```
AdminSettings Page
┌─────────────────────────────────────────────┐
│ Profile Overview                            │
├─────────────────────────────────────────────┤
│ Profile Complete: 100%                      │
│                                             │
│ Access Level: 41% (Limited)  ← DYNAMIC!    │
│ • Color: Yellow 🟡                         │
│ • Updates automatically                    │
│ • Based on permissions granted             │
│                                             │
├─────────────────────────────────────────────┤
│ Admin Role: Admin                           │
│ Current Permissions: 4                      │
│                                             │
│ Created By: SuperAdmin                      │
│ Created At: 2025-11-28                      │
└─────────────────────────────────────────────┘
```

---

## Security Flow

```
┌─────────────────────────────────────────────┐
│         SECURITY IMPLEMENTATION             │
└─────────────────────────────────────────────┘

User Password
      │
      ▼
bcrypt.hash(password, 10)
      │
      ▼
Stored in Database (Hashed)
      │
      ▼
Login Attempt
      │
      ├─► bcrypt.compare(inputPassword, hashedPassword)
      │
      ├─ Match? ✓
      │   │
      │   ▼
      │   Generate JWT Token
      │   - Expires: 7 days
      │   - Payload: { id, role }
      │   - Signed with: JWT_SECRET
      │   │
      │   ▼
      │   Return Token to Client
      │
      └─ No Match?
          │
          ▼
          Return 401 Unauthorized


Protected Route Access:
      │
      ├─► Verify JWT Signature
      │   (Using JWT_SECRET)
      │
      ├─► Check Expiration
      │   (7-day limit)
      │
      ├─► Find Admin in Database
      │   (Using ID from token)
      │
      ├─► Check Role/Permissions
      │   (Middleware validation)
      │
      └─► Execute Controller
          (If all checks pass)
```

---

## Summary: The Complete Picture

```
┌─────────────────────────────────────────────────────────┐
│         RBAC SYSTEM - COMPLETE ARCHITECTURE             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. AUTHENTICATION                                     │
│     ├─ Password hashing with bcrypt                    │
│     ├─ JWT token generation (7-day expiration)         │
│     └─ Token verification on each request              │
│                                                         │
│  2. ROLE MANAGEMENT                                    │
│     ├─ SuperAdmin (100% access, all permissions)      │
│     └─ Admin (variable 0-100% based on permissions)   │
│                                                         │
│  3. PERMISSION SYSTEM                                  │
│     ├─ 15 granular permissions                        │
│     ├─ Grant/revoke any combination                   │
│     └─ Validate on every protected action             │
│                                                         │
│  4. ACCESS LEVEL CALCULATION                           │
│     ├─ SuperAdmin: Always 100%                        │
│     ├─ Admin: 20% + (perms/15 × 80%)                  │
│     └─ Displayed with color coding in UI              │
│                                                         │
│  5. ACTIVITY LOGGING                                   │
│     ├─ Track all admin actions                        │
│     ├─ Audit trail for compliance                     │
│     └─ Retrievable by SuperAdmin                      │
│                                                         │
│  6. API ENDPOINTS                                      │
│     ├─ 8 RBAC endpoints for admin management           │
│     ├─ All protected with authentication               │
│     └─ Role/permission validated                      │
│                                                         │
│  7. FRONTEND INTEGRATION                               │
│     ├─ Dynamic access level display                   │
│     ├─ Color-coded UI indicators                      │
│     └─ Permission-gated features                      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

**This visual guide helps you understand the complete RBAC system flow! 🎨**
