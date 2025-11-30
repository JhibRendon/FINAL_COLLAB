# SYSTEM API ENDPOINTS - COMPREHENSIVE GUIDE

## 1. PUBLIC/GUEST ENDPOINTS (No Login Required)

### 1.1 Module Description

These endpoints are accessible to any user without authentication. Ideal for visitors exploring campaigns and learning about the donation system.

#### Public Campaign Endpoints
- `GET /api/campaign/explore` - Get all public campaigns (no auth needed)
- `GET /api/campaign/:id` - Get specific campaign details (no auth needed)
- `GET /api/donor/explore` - Explore available campaigns (no auth needed)

#### Public Authentication Endpoints (Register/Login)
- `POST /api/donor/register` - Register new donor account
- `POST /api/donor/login` - Donor login
- `POST /api/admin/register` - Register new admin account
- `POST /api/admin/login` - Admin login
- `POST /api/auth/register` - Manual user registration
- `POST /api/auth/login` - Manual user login
- `POST /api/auth/google` - Google authentication

#### Public Information Endpoints
- `GET /api/admin/categories` - Get all categories (public view)

**Response Codes:**
- `200 OK` - Request successful, data returned
- `201 Created` - Account/resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `404 Not Found` - Campaign or category not found
- `500 Internal Server Error` - Server error

**Note:** Public users attempting to access protected endpoints will receive:
- `401 Unauthorized` - If trying to access endpoints requiring login
- `403 Forbidden` - If trying to access endpoints requiring specific roles/permissions

---

## 2. AUTHENTICATED USER ENDPOINTS

## 2.1 DONOR ENDPOINTS API

### 2.1.1 Module Description

This encompasses individuals who donate to campaigns at Bukidnon State University Dental Clinic. It defines functionalities, access points, and operational workflows that allow donors to manage their donations and explore campaigns. **Requires Donor login.**

#### Authentication Endpoints
- `POST /api/donor/register` - Register new donor account
- `POST /api/donor/login` - Donor login

#### Campaign Endpoints
- `GET /api/donor/explore` - Explore available campaigns
- `GET /api/donor/campaigns/:id` - Get campaign details

#### Donation Endpoints
- `POST /api/donor/donations` - Create new donation
- `GET /api/donor/donations/:donorEmail` - Get donor's donation history

#### Profile Endpoints
- `PUT /api/donor/profile` - Update donor profile (requires authentication)
- `PUT /api/donor/change-password` - Change donor password (requires authentication)
- `GET /api/donor/profile/:id` - Get donor profile by ID (requires authentication)

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed or token expired
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 2.2 ADMIN ENDPOINTS API

### 2.2.1 Module Description

This encompasses faculty and staff members at Bukidnon State University Dental Clinic. It defines functionalities, access points, and operational workflows that allow administrators to manage campaigns, donations, donors, categories, and system operations. **Requires Admin login.**

#### Authentication Endpoints
- `POST /api/admin/register` - Register new admin account
- `POST /api/admin/login` - Admin login
- `GET /api/admin/refresh-admin` - Refresh admin session
- `POST /api/admin/forgot-password` - Request password reset
- `POST /api/admin/verify-otp` - Verify OTP for password reset
- `POST /api/admin/reset-password` - Reset admin password

#### Dashboard & Reports Endpoints
- `GET /api/admin/dashboard/stats` - Get dashboard statistics (Admin only)
- `GET /api/admin/reports/donations` - Get donation reports (Admin only)
- `GET /api/admin/reports/campaigns` - Get campaign reports (Admin only)

#### Campaign Management Endpoints
- `GET /api/admin/campaigns` - Get all campaigns (requires VIEW_CAMPAIGNS permission)
- `GET /api/admin/campaigns/admin/pending` - Get pending campaigns
- `PUT /api/admin/campaigns/:id/approve` - Approve campaign (requires APPROVE_CAMPAIGN permission)
- `PUT /api/admin/campaigns/:id/reject` - Reject campaign (requires REJECT_CAMPAIGN permission)
- `PUT /api/admin/campaigns/:id/archive` - Archive campaign (requires DELETE_CAMPAIGN permission)
- `PUT /api/admin/campaigns/:id/restore` - Restore archived campaign
- `DELETE /api/admin/campaigns/:id` - Delete campaign (requires DELETE_CAMPAIGN permission)

#### Category Management Endpoints
- `GET /api/admin/categories` - Get all categories
- `POST /api/admin/categories` - Create new category (Admin only)
- `PUT /api/admin/categories/:id` - Update category (Admin only)
- `DELETE /api/admin/categories/:id` - Delete category (Admin only)

#### Donor Management Endpoints
- `GET /api/admin/donors` - Get all donors (Admin only)
- `GET /api/admin/donors/:id` - Get donor details (Admin only)
- `PUT /api/admin/donors/:id` - Update donor information (Admin only)

#### Activity Log Endpoints
- `GET /api/admin/activity-logs` - Get system activity logs (Admin only)

#### Admin Profile Endpoints
- `GET /api/admin/profile` - Get admin profile (Admin only)
- `PUT /api/admin/profile` - Update admin profile (Admin only)
- `PUT /api/admin/change-password` - Change admin password (Admin only)

#### RBAC (Role-Based Access Control) Endpoints
- `GET /api/admin/rbac/admins` - Get all admins (SuperAdmin only)
- `GET /api/admin/rbac/admins/:id` - Get admin by ID (SuperAdmin only)
- `POST /api/admin/rbac/admins` - Create new admin (SuperAdmin only)
- `PUT /api/admin/rbac/admins/:id` - Update admin (SuperAdmin only)
- `DELETE /api/admin/rbac/admins/:id` - Delete admin (SuperAdmin only)
- `GET /api/admin/rbac/roles` - Get available roles (SuperAdmin only)
- `GET /api/admin/rbac/permissions` - Get available permissions (SuperAdmin only)
- `GET /api/admin/all-admins` - Get all admins list (SuperAdmin only)
- `PUT /api/admin/update-admin-role/:adminId` - Update admin role (SuperAdmin only)
- `PUT /api/admin/update-admin-permissions/:adminId` - Update admin permissions (SuperAdmin only)
- `GET /api/admin/available-permissions` - Get all available permissions (SuperAdmin only)
- `PUT /api/admin/deactivate-admin/:adminId` - Deactivate admin account (SuperAdmin only)
- `PUT /api/admin/activate-admin/:adminId` - Activate admin account (SuperAdmin only)

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed or token expired
- `403 Forbidden` - Access denied or insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 2.3 SUPERADMIN ENDPOINTS API

### 2.3.1 Module Description

This encompasses the highest level administrator at Bukidnon State University Dental Clinic. It defines functionalities, access points, and operational workflows that allow SuperAdmins to manage system-wide operations, admin accounts, roles, and permissions. **Requires SuperAdmin login.**

#### Authentication Endpoints
- `POST /api/superadmin/login` - SuperAdmin login
- `POST /api/superadmin/register` - Register new SuperAdmin (requires authentication)
- `GET /api/superadmin/profile` - Get SuperAdmin profile (SuperAdmin only)
- `PUT /api/superadmin/profile` - Update SuperAdmin profile (SuperAdmin only)
- `POST /api/superadmin/change-password` - Change SuperAdmin password (SuperAdmin only)

#### Admin Management Endpoints
- `GET /api/superadmin/all` - Get all admin accounts (SuperAdmin only)
- `POST /api/superadmin/deactivate/:id` - Deactivate admin account (SuperAdmin only)
- `POST /api/superadmin/activate/:id` - Activate admin account (SuperAdmin only)
- `POST /api/superadmin/convert-admin` - Convert user to admin (SuperAdmin only)

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed or token expired
- `403 Forbidden` - Access denied (SuperAdmin only)
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 2.4 CAMPAIGN ENDPOINTS API

### 2.4.1 Module Description

This API manages campaign creation, approval, and retrieval across the system. Some endpoints require no authentication (public view), while others require specific roles/permissions.

#### Public Campaign Endpoints (No Auth Required)
- `GET /api/campaign/explore` - Get all public campaigns
- `GET /api/campaign/:id` - Get specific campaign details

#### Campaign Creation Endpoints (Auth Required)
- `POST /api/campaign/create` - Create new campaign (requires Donor or Admin login)

#### Campaign Admin Management Endpoints (Admin/SuperAdmin Only)
- `GET /api/campaign/admin/all` - Get all campaigns (Admin only, requires VIEW_CAMPAIGNS permission)
- `GET /api/campaign/admin/pending` - Get pending campaigns (Admin only, requires VIEW_CAMPAIGNS permission)
- `PATCH /api/campaign/:id/approve` - Approve campaign (requires APPROVE_CAMPAIGN permission)
- `PATCH /api/campaign/:id/reject` - Reject campaign (requires REJECT_CAMPAIGN permission)

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed or missing token
- `403 Forbidden` - Access denied or insufficient permissions
- `404 Not Found` - Campaign not found
- `500 Internal Server Error` - Server error

---

## 2.5 NOTIFICATION ENDPOINTS API

### 2.5.1 Module Description

This API manages notifications for donors and system users. **Requires authentication.**

#### Notification Management (Auth Required)
- `GET /api/notification/:donorId` - Get notifications for a donor
- `POST /api/notification` - Create new notification
- `PUT /api/notification/:notificationId/read` - Mark notification as read
- `DELETE /api/notification/:notificationId` - Delete specific notification
- `DELETE /api/notification/donor/:donorId` - Delete all notifications for a donor

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Notification created
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Authentication required
- `404 Not Found` - Notification not found
- `500 Internal Server Error` - Server error

---

## 2.6 AUTHENTICATION ROUTES API

### 2.6.1 Module Description

This API handles various authentication methods including manual authentication and Google OAuth. These are public endpoints for registration and login.

#### Manual Authentication (Public)
- `POST /api/auth/register` - Manual user registration
- `POST /api/auth/login` - Manual user login

#### Google OAuth Authentication (Public)
- `POST /api/auth/google` - Google authentication endpoint

#### Password Reset (Public)
- `POST /api/auth/send-code` - Send password reset code
- `POST /api/auth/verify-code` - Verify password reset code
- `POST /api/auth/reset-password` - Reset password with verified code

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Account created
- `400 Bad Request` - Invalid input or missing fields
- `401 Unauthorized` - Authentication failed
- `404 Not Found` - User not found
- `500 Internal Server Error` - Server error

---

## 2.7 ROLE MANAGEMENT ENDPOINTS API

### 2.7.1 Module Description

This API manages role-based access control and permissions within the system. **SuperAdmin only.**

#### Role Management (SuperAdmin Only)
- `GET /api/rolemanagement/roles` - Get all available roles
- `GET /api/rolemanagement/roles/:roleId` - Get specific role details
- `PUT /api/rolemanagement/roles/:roleId` - Update role

#### Permission Management (SuperAdmin Only)
- `GET /api/rolemanagement/permissions` - Get all available permissions
- `GET /api/rolemanagement/permissions/:permissionId` - Get specific permission details

**Response codes of this API:**
- `200 OK` - Request successful
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Insufficient permissions (non-SuperAdmin access)
- `404 Not Found` - Role or permission not found
- `500 Internal Server Error` - Server error

---

## 3. HTTP STATUS CODES SUMMARY

| Code | Meaning | When It Appears |
|------|---------|-----------------|
| **200** | OK | Request successful, resource in message body |
| **201** | Created | Request successful, new resource created |
| **400** | Bad Request | Validation error, invalid input, missing required fields |
| **401** | Unauthorized | Invalid token, token expired, authentication failed, missing login |
| **403** | Forbidden | Access denied, insufficient permissions for the requested action |
| **404** | Not Found | Resource does not exist (campaign, user, notification, etc.) |
| **500** | Internal Server Error | Server encountered an error |

---

## 4. AUTHENTICATION FLOW

### 4.1 Public User (No Login)
```
GET /api/campaign/explore → 200 (Success) or 500 (Error)
GET /api/campaign/:id → 200 (Success), 404 (Not found), or 500 (Error)
POST /api/donor/login → 200 (Success), 400 (Invalid), 401 (Failed), or 500 (Error)
```

### 4.2 Authenticated Donor
```
Login: POST /api/donor/login → 200 (Get token)
Protected: GET /api/donor/profile/:id → 200 (Success), 401 (Token invalid), 404 (Not found), or 500 (Error)
```

### 4.3 Authenticated Admin
```
Login: POST /api/admin/login → 200 (Get token)
Protected: GET /api/admin/campaigns → 200 (Success), 401 (Token invalid), 403 (No permission), or 500 (Error)
```

### 4.4 Authenticated SuperAdmin
```
Login: POST /api/superadmin/login → 200 (Get token)
Protected: GET /api/admin/all-admins → 200 (Success), 401 (Token invalid), 403 (Not SuperAdmin), or 500 (Error)
```

---

## 5. ERROR HANDLING BEST PRACTICES

**For Developers:**
- Always check response `code` and `message` in client
- Handle 401 errors by redirecting to appropriate login page
- Handle 403 errors by showing "Access Denied" message
- Handle 404 errors by showing "Resource Not Found" message
- Handle 400 errors by validating form inputs again

**For API Consumers:**
- Public endpoints accessible without headers
- Protected endpoints require `Authorization: Bearer <token>` header
- Always include Content-Type: application/json in requests with body
