# SYSTEM API ENDPOINTS

## 2.1 DONOR ENDPOINTS API

### 2.1.1 Module Description

This encompasses individuals who donate to campaigns at Bukidnon State University Dental Clinic. It defines functionalities, access points, and operational workflows that allow donors to manage their donations and explore campaigns.

The API have the following endpoints:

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
- `PUT /api/donor/profile` - Update donor profile
- `PUT /api/donor/change-password` - Change donor password
- `GET /api/donor/profile/:id` - Get donor profile by ID

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 2.2 ADMIN ENDPOINTS API

### 2.2.1 Module Description

This encompasses faculty and staff members at Bukidnon State University Dental Clinic. It defines functionalities, access points, and operational workflows that allow administrators to manage campaigns, donations, donors, categories, and system operations.

The API have the following endpoints:

#### Authentication Endpoints
- `POST /api/admin/register` - Register new admin account
- `POST /api/admin/login` - Admin login
- `GET /api/admin/refresh-admin` - Refresh admin session
- `POST /api/admin/forgot-password` - Request password reset
- `POST /api/admin/verify-otp` - Verify OTP for password reset
- `POST /api/admin/reset-password` - Reset admin password

#### Dashboard & Reports Endpoints
- `GET /api/admin/dashboard/stats` - Get dashboard statistics
- `GET /api/admin/reports/donations` - Get donation reports
- `GET /api/admin/reports/campaigns` - Get campaign reports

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
- `POST /api/admin/categories` - Create new category
- `PUT /api/admin/categories/:id` - Update category
- `DELETE /api/admin/categories/:id` - Delete category

#### Donor Management Endpoints
- `GET /api/admin/donors` - Get all donors
- `GET /api/admin/donors/:id` - Get donor details
- `PUT /api/admin/donors/:id` - Update donor information

#### Activity Log Endpoints
- `GET /api/admin/activity-logs` - Get system activity logs

#### Admin Profile Endpoints
- `GET /api/admin/profile` - Get admin profile
- `PUT /api/admin/profile` - Update admin profile
- `PUT /api/admin/change-password` - Change admin password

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
- `401 Unauthorized` - Authentication failed
- `403 Forbidden` - Access denied or insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 2.3 SUPERADMIN ENDPOINTS API

### 2.3.1 Module Description

This encompasses the highest level administrator at Bukidnon State University Dental Clinic. It defines functionalities, access points, and operational workflows that allow SuperAdmins to manage system-wide operations, admin accounts, roles, and permissions.

The API have the following endpoints:

#### Authentication Endpoints
- `POST /api/superadmin/login` - SuperAdmin login
- `POST /api/superadmin/register` - Register new SuperAdmin (requires authentication)
- `GET /api/superadmin/profile` - Get SuperAdmin profile
- `PUT /api/superadmin/profile` - Update SuperAdmin profile
- `POST /api/superadmin/change-password` - Change SuperAdmin password

#### Admin Management Endpoints
- `GET /api/superadmin/all` - Get all admin accounts
- `POST /api/superadmin/deactivate/:id` - Deactivate admin account
- `POST /api/superadmin/activate/:id` - Activate admin account
- `POST /api/superadmin/convert-admin` - Convert user to admin

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed
- `403 Forbidden` - Access denied
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 2.4 CAMPAIGN ENDPOINTS API

### 2.4.1 Module Description

This API manages campaign creation, approval, and retrieval across the system.

The API have the following endpoints:

#### Campaign Access Endpoints
- `GET /api/campaign/explore` - Get all public campaigns
- `GET /api/campaign/:id` - Get specific campaign details
- `POST /api/campaign/create` - Create new campaign

#### Campaign Admin Management Endpoints
- `GET /api/campaign/admin/all` - Get all campaigns (Admin only, requires VIEW_CAMPAIGNS permission)
- `GET /api/campaign/admin/pending` - Get pending campaigns (Admin only, requires VIEW_CAMPAIGNS permission)
- `PATCH /api/campaign/:id/approve` - Approve campaign (requires APPROVE_CAMPAIGN permission)
- `PATCH /api/campaign/:id/reject` - Reject campaign (requires REJECT_CAMPAIGN permission)

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Authentication failed
- `403 Forbidden` - Access denied or insufficient permissions
- `404 Not Found` - Campaign not found
- `500 Internal Server Error` - Server error

---

## 2.5 NOTIFICATION ENDPOINTS API

### 2.5.1 Module Description

This API manages notifications for donors and system users.

The API have the following endpoints:

#### Notification Management
- `GET /api/notification/:donorId` - Get notifications for a donor
- `POST /api/notification` - Create new notification
- `PUT /api/notification/:notificationId/read` - Mark notification as read
- `DELETE /api/notification/:notificationId` - Delete specific notification
- `DELETE /api/notification/donor/:donorId` - Delete all notifications for a donor

**Response codes of this API:**
- `200 OK` - Request successful
- `201 Created` - Notification created
- `400 Bad Request` - Invalid input
- `404 Not Found` - Notification not found
- `500 Internal Server Error` - Server error

---

## 2.6 AUTHENTICATION ROUTES API

### 2.6.1 Module Description

This API handles various authentication methods including manual authentication and Google OAuth.

The API have the following endpoints:

#### Manual Authentication
- `POST /api/auth/register` - Manual user registration
- `POST /api/auth/login` - Manual user login

#### Google OAuth Authentication
- `POST /api/auth/google` - Google authentication endpoint

#### Password Reset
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

This API manages role-based access control and permissions within the system.

The API have the following endpoints:

#### Role Management
- `GET /api/rolemanagement/roles` - Get all available roles
- `GET /api/rolemanagement/roles/:roleId` - Get specific role details
- `PUT /api/rolemanagement/roles/:roleId` - Update role

#### Permission Management
- `GET /api/rolemanagement/permissions` - Get all available permissions
- `GET /api/rolemanagement/permissions/:permissionId` - Get specific permission details

**Response codes of this API:**
- `200 OK` - Request successful
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Authentication failed
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Role or permission not found
- `500 Internal Server Error` - Server error
