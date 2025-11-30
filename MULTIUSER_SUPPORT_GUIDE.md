# 🔐 Multi-User Support - Implementation Guide

## ✅ Your System ALREADY Has Multi-User Support!

Your system already implements:
- ✅ Donor registration and login (JWT tokens)
- ✅ Admin registration and login (JWT tokens)
- ✅ Role-based access control (RBAC)
- ✅ Separate authentication flows
- ✅ Activity logging per user

---

## 📊 How Multi-User Authentication Works

### 1. Donor Flow
```
Donor Registration → Email/Password → JWT Token → Authenticated Actions
```

**File:** `server/src/routes/donorRoute.js` (lines 21-176)

```javascript
// Register endpoint
POST /api/donor/register
Body: {
  name: "John Doe",
  email: "john@example.com",
  password: "securepass123"
}

// Login endpoint
POST /api/donor/login
Body: {
  email: "john@example.com",
  password: "securepass123"
}

Response: {
  success: true,
  token: "eyJhbGciOiJIUzI1NiIs...",
  donor: { _id, name, email, ... }
}
```

### 2. Admin Flow
```
Admin Registration → Email/Password → JWT Token → Role-Based Actions
```

**File:** `server/src/routes/adminRoute.js` (lines 33-115)

```javascript
// Register endpoint
POST /api/admin/register

// Login endpoint
POST /api/admin/login

Response: {
  success: true,
  token: "eyJhbGciOiJIUzI1NiIs...",
  admin: { _id, name, email, role, permissions, ... }
}
```

### 3. Token Verification
Every request includes the token:

```javascript
GET /api/donor/campaigns
Headers: {
  Authorization: "Bearer eyJhbGciOiJIUzI1NiIs..."
}
```

**File:** `server/src/middleware/auth.js` (lines 27-67)

The middleware verifies:
- ✅ Token exists
- ✅ Token is valid
- ✅ Token hasn't expired (7 days)
- ✅ User still exists in database

---

## 🎯 What Might Be Missing or Not Working?

### Common Issues:

#### Issue 1: Token Not Being Stored in Frontend
**Problem:** User logs in, but subsequent requests don't send token

**Fix - Frontend (React):**
```javascript
// After login, save token
const response = await axios.post('/api/donor/login', {...});
localStorage.setItem('token', response.data.token);
localStorage.setItem('donor', JSON.stringify(response.data.donor));

// In subsequent requests, attach token
const token = localStorage.getItem('token');
axios.get('/api/donor/campaigns', {
  headers: { Authorization: `Bearer ${token}` }
});
```

#### Issue 2: Multiple Tabs Not Showing Same User
**Problem:** Log in on Tab 1, but Tab 2 doesn't show you're logged in

**Fix - Check localStorage Sync:**
```javascript
// Add to your app.js or main.jsx
window.addEventListener('storage', (event) => {
  if (event.key === 'token' || event.key === 'donor') {
    // Token changed in another tab, update state
    window.location.reload();
  }
});
```

#### Issue 3: Can't Distinguish Between Donors
**Problem:** All donations show as same person

**Fix - Use Donor Email:**
```javascript
// In donation submission
const donorEmail = localStorage.getItem('donorEmail');
const donation = {
  driveId: campaignId,
  type: 'Cash',
  cashAmount: 100,
  donor: {
    email: donorEmail  // ← This should be unique per user
  }
};
```

---

## 🔧 Multi-User Testing Checklist

### Test Scenario 1: Multiple Donors in Parallel

**Donor 1:**
1. Register: `john@example.com`
2. Login
3. View campaigns
4. Make donation

**Donor 2 (simultaneously):**
1. Open new browser/tab
2. Register: `maria@example.com`
3. Login
4. View campaigns (should see same list)
5. Make donation

**Expected:**
- ✅ Both can be logged in simultaneously
- ✅ Each sees their own data
- ✅ Both donations recorded separately
- ✅ Amounts combine correctly (concurrency test)

---

### Test Scenario 2: Multiple Admins

**Admin 1:**
1. Login as admin
2. View all campaigns
3. Approve a campaign

**Admin 2 (simultaneously):**
1. Open new browser/tab
2. Login as different admin
3. View same campaigns
4. Reject a different campaign

**Expected:**
- ✅ Both admins logged in simultaneously
- ✅ Both can see all campaigns
- ✅ Actions don't interfere with each other
- ✅ Activity logs show both admins' actions

---

### Test Scenario 3: Same User Multiple Tabs

**Tab 1:**
1. Login as donor
2. View campaigns
3. Make donation

**Tab 2:**
1. Should already be logged in (via localStorage)
2. View same campaigns
3. See updated donation count

**Expected:**
- ✅ Tab 2 recognizes logged-in user
- ✅ Token is shared between tabs
- ✅ Data updates sync between tabs

---

## 📝 Current Implementation Status

| Feature | Status | Location |
|---------|--------|----------|
| Donor Registration | ✅ | `donorRoute.js:21-115` |
| Donor Login | ✅ | `donorRoute.js:118-176` |
| Admin Registration | ✅ | `adminRoute.js:33-74` |
| Admin Login | ✅ | `adminRoute.js:77-145` |
| JWT Token Generation | ✅ | `donorRoute.js:137`, `adminRoute.js:103` |
| Token Verification | ✅ | `auth.js:27-67` |
| Role-Based Access | ✅ | `authorize.js` |
| Activity Logging | ✅ | Multiple routes |
| Session Storage | ⚠️ | Frontend implementation |

---

## 🚀 To Enable Full Multi-User Support:

### Backend ✅ (Already Done)
- JWT authentication
- Role-based permissions
- Separate auth flows for Donor/Admin
- Activity logging

### Frontend - Needs Implementation:
1. **Store token on login**
   ```javascript
   localStorage.setItem('token', response.data.token);
   ```

2. **Attach token to requests**
   ```javascript
   headers: { Authorization: `Bearer ${token}` }
   ```

3. **Sync across tabs**
   ```javascript
   window.addEventListener('storage', ...)
   ```

4. **Clear on logout**
   ```javascript
   localStorage.removeItem('token');
   ```

---

## 📋 Specific Areas to Check

### Check 1: Frontend Login Component
**File:** `client/src/pages/DonorLogin.jsx`

```javascript
// After successful login:
const { token, donor } = response.data;
localStorage.setItem('token', token);           // ← Is this happening?
localStorage.setItem('donor', JSON.stringify(donor));
```

### Check 2: API Wrapper
**File:** `client/src/api/donorApi.js`

```javascript
// Does every request include token?
const token = localStorage.getItem('token');
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
```

### Check 3: Admin Login Component
**File:** `client/src/pages/AdminLogin.jsx`

```javascript
// Same as donor - token should be saved
localStorage.setItem('token', response.data.token);
localStorage.setItem('admin', JSON.stringify(response.data.admin));
```

---

## 🔍 Quick Diagnosis

**Run this in your browser console:**

```javascript
// Check if tokens are saved
console.log('Donor token:', localStorage.getItem('token'));
console.log('Donor data:', localStorage.getItem('donor'));
console.log('Admin token:', localStorage.getItem('token'));
console.log('Admin data:', localStorage.getItem('admin'));

// Check if you're logged in
if (localStorage.getItem('token')) {
  console.log('✅ You are logged in');
} else {
  console.log('❌ Not logged in');
}
```

---

## 📞 What Specific Issue Are You Facing?

Tell me which of these is your problem:

- [ ] "Users can't log in"
- [ ] "Token is not being saved"
- [ ] "Multiple users interfere with each other"
- [ ] "Can't stay logged in after page refresh"
- [ ] "Different browsers can't be logged in simultaneously"
- [ ] "Donations are attributed to wrong user"
- [ ] "Admin actions affect other users' sessions"
- [ ] "Token expires and doesn't refresh"

Let me know and I can help you fix it! 🎯

