# 📋 Complete API Endpoints Reference

## Authentication Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **POST** | `/api/manual-auth/register` | Register new donor/admin | 201 | `{ success: true, data: { user }, token }` |
| **POST** | `/api/manual-auth/register` | Register (duplicate email) | 400 | `{ success: false, message: "Email already registered." }` |
| **POST** | `/api/manual-auth/login` | Manual login (donor/admin) | 200 | `{ success: true, data: { user, token }, message: "Login successful" }` |
| **POST** | `/api/manual-auth/login` | Invalid credentials | 401 | `{ success: false, message: "Invalid email or password." }` |
| **POST** | `/api/auth/google` | Google OAuth signup/login | 200 | `{ success: true, data: { user, token }, message: "Google auth successful" }` |
| **POST** | `/api/auth/google` | No token provided | 400 | `{ success: false, message: "No token provided." }` |
| **POST** | `/api/reset/send-code` | Request password reset | 200 | `{ success: true, message: "Reset code sent to email" }` |
| **POST** | `/api/reset/send-code` | Email not found | 404 | `{ message: "Email not found" }` |
| **POST** | `/api/reset/verify-code` | Verify reset code | 200 | `{ success: true, message: "Code verified successfully" }` |
| **POST** | `/api/reset/verify-code` | Invalid/expired code | 400 | `{ message: "Invalid or expired code" }` |
| **POST** | `/api/reset/reset-password` | Update password | 200 | `{ success: true, message: "Password reset successful" }` |
| **POST** | `/api/reset/reset-password` | User not found | 404 | `{ message: "User not found" }` |

---

## Donor Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **GET** | `/api/donor/campaigns` | Get all campaigns | 200 | `{ success: true, data: [ campaigns ], message: "..." }` |
| **GET** | `/api/donor/campaigns/:id` | Get single campaign | 200 | `{ success: true, data: { campaign }, message: "..." }` |
| **GET** | `/api/donor/campaigns/:id` | Campaign not found | 404 | `{ error: "Campaign not found" }` |
| **POST** | `/api/donor/donate` | Create donation | 201 | `{ success: true, data: { donation }, message: "..." }` |
| **GET** | `/api/donor/donations` | Get donor's donations | 200 | `{ success: true, data: [ donations ], message: "..." }` |
| **GET** | `/api/donor/profile` | Get donor profile | 200 | `{ success: true, data: { donor }, message: "..." }` |
| **PUT** | `/api/donor/profile` | Update donor profile | 200 | `{ success: true, data: { donor }, message: "..." }` |

---

## Campaign Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **GET** | `/api/donor/campaigns` | Get all campaigns | 200 | `{ success: true, data: [ campaigns ] }` |
| **GET** | `/api/donor/campaigns/:id` | Get campaign details | 200 | `{ success: true, data: { campaign } }` |
| **GET** | `/api/donor/campaigns/:id` | Campaign not found | 404 | `{ error: "Campaign not found" }` |
| **GET** | `/api/donor/pending` | Get pending campaigns (admin) | 200 | `{ success: true, data: [ campaigns ] }` |
| **POST** | `/api/donor/approve/:id` | Approve campaign | 200 | `{ success: true, data: { campaign }, message: "..." }` |
| **POST** | `/api/donor/reject/:id` | Reject campaign | 200 | `{ success: true, data: { campaign }, message: "..." }` |

---

## Admin Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **POST** | `/api/admin/register` | Register new admin | 200 | `{ success: true, message: "Admin registration successful!" }` |
| **POST** | `/api/admin/register` | Validation error | 400 | `{ success: false, message: "All fields are required." }` |
| **POST** | `/api/admin/register` | Email duplicate | 400 | `{ success: false, message: "Email already registered as Admin." }` |
| **POST** | `/api/admin/login` | Admin login | 200 | `{ success: true, data: { admin, token }, message: "Login successful" }` |
| **POST** | `/api/admin/login` | Missing credentials | 400 | `{ success: false, message: "Missing email or password." }` |
| **POST** | `/api/admin/login` | Invalid credentials | 403 | `{ success: false, message: "Invalid email or password." }` |
| **GET** | `/api/admin/profile` | Get admin profile | 200 | `{ success: true, data: { admin } }` |
| **PUT** | `/api/admin/profile` | Update admin profile | 200 | `{ success: true, data: { admin } }` |
| **GET** | `/api/admin/all` | Get all admins (SuperAdmin only) | 200 | `{ success: true, data: [ admins ] }` |
| **DELETE** | `/api/admin/:id` | Delete admin (SuperAdmin only) | 200 | `{ success: true, message: "Admin deleted" }` |

---

## SuperAdmin Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **POST** | `/api/superadmin/login` | SuperAdmin login | 200 | `{ success: true, data: { token, superAdmin }, message: "Login successful" }` |
| **POST** | `/api/superadmin/login` | Missing credentials | 400 | `{ success: false, message: "Email and password are required" }` |
| **POST** | `/api/superadmin/login` | Invalid credentials | 401 | `{ success: false, message: "Invalid credentials" }` |
| **POST** | `/api/superadmin/login` | Account deactivated | 403 | `{ success: false, message: "Account is deactivated" }` |
| **POST** | `/api/superadmin/register` | Register new SuperAdmin | 201 | `{ success: true, data: { superAdmin }, message: "SuperAdmin created" }` |
| **POST** | `/api/superadmin/register` | Not authorized (non-SuperAdmin) | 403 | `{ success: false, message: "Only SuperAdmins can register new SuperAdmins" }` |
| **GET** | `/api/superadmin/profile` | Get SuperAdmin profile | 200 | `{ success: true, data: { superAdmin } }` |
| **GET** | `/api/superadmin/activity-logs` | Get activity logs | 200 | `{ success: true, data: [ logs ] }` |

---

## Role Management Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **GET** | `/api/admin/manage-roles/permissions` | Get all permissions | 200 | `{ success: true, data: [ permissions ] }` |
| **PUT** | `/api/admin/manage-roles/edit-role/:id` | Edit admin role/permissions (with MVCC) | 200 | `{ success: true, data: { admin } }` |
| **GET** | `/api/admin/manage-roles/all` | Get all admins (with roles) | 200 | `{ success: true, data: [ admins ] }` |

---

## Notification Endpoints

| Method | Endpoint | Purpose | Response Code | Response |
|--------|----------|---------|----------------|----------|
| **GET** | `/api/notifications` | Get user notifications | 200 | `{ success: true, data: [ notifications ] }` |
| **POST** | `/api/notifications` | Create notification | 201 | `{ success: true, data: { notification } }` |
| **PUT** | `/api/notifications/:id` | Mark notification as read | 200 | `{ success: true, data: { notification } }` |
| **DELETE** | `/api/notifications/:id` | Delete notification | 200 | `{ success: true, message: "Notification deleted" }` |

---

## Standard HTTP Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| **200** | OK | Request successful |
| **201** | Created | Resource successfully created |
| **400** | Bad Request | Invalid input or validation error |
| **401** | Unauthorized | Authentication failed or invalid credentials |
| **403** | Forbidden | Authenticated but lacks permission |
| **404** | Not Found | Resource not found |
| **409** | Conflict | Resource already exists or conflict with existing data |
| **500** | Internal Server Error | Server-side error |

---

## Authentication Headers

All protected endpoints require:
```
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json
```

## Example Usage

### 1. Register User
```bash
POST /api/manual-auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secure123",
  "userType": "donor"  # or "admin"
}
Response: 201 Created
{
  "success": true,
  "data": { "user": {...}, "token": "jwt_token_here" }
}
```

### 2. Login
```bash
POST /api/manual-auth/login
{
  "email": "john@example.com",
  "password": "secure123",
  "userType": "donor"
}
Response: 200 OK
{
  "success": true,
  "data": { "user": {...}, "token": "jwt_token_here" },
  "message": "Login successful"
}
```

### 3. Google OAuth Login
```bash
POST /api/auth/google
{
  "token": "google_id_token_here",
  "userType": "donor"  # or "admin"
}
Response: 200 OK
{
  "success": true,
  "data": { "user": {...}, "token": "jwt_token_here" }
}
```

### 4. Request Password Reset
```bash
POST /api/reset/send-code
{
  "email": "john@example.com",
  "role": "donor"  # or "admin"
}
Response: 200 OK
{
  "success": true,
  "message": "Reset code sent to email"
}
```

### 5. Verify Reset Code
```bash
POST /api/reset/verify-code
{
  "email": "john@example.com",
  "role": "donor",
  "code": "1234"
}
Response: 200 OK
{
  "success": true,
  "message": "Code verified successfully"
}
```

### 6. Reset Password
```bash
POST /api/reset/reset-password
{
  "email": "john@example.com",
  "role": "donor",
  "newPassword": "newsecure456"
}
Response: 200 OK
{
  "success": true,
  "message": "Password reset successful"
}
```

### 7. Get Protected Resource
```bash
GET /api/donor/campaigns
Headers: Authorization: Bearer {jwt_token}

Response: 200 OK
{
  "success": true,
  "data": [{...campaigns...}]
}
```

---

## Notes

- ✅ All endpoints use standardized response format: `{ success: boolean, data?, message?, error? }`
- ✅ JWT tokens expire in 7 days
- ✅ Password reset codes expire in 5 minutes
- ✅ All user emails are normalized to lowercase
- ⚠️ Missing: `/api/auth/logout` endpoint (should be implemented)
- ✅ Protected routes require valid JWT token in Authorization header
- ✅ MVCC (Optimistic Locking) implemented for role management
- ✅ Concurrency control prevents duplicate requests
