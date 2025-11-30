# 🔧 Quick Reference: Multi-User System Debugging Guide

## Storage Helper Functions

Located: `client/src/utils/storageHelper.js`

### For Donors:
```javascript
import { getDonorData, getDonorToken } from "../utils/storageHelper.js";

// Get donor data
const donorData = getDonorData();  // Returns: { name, email, id, ... }

// Get donor token
const token = getDonorToken();     // Returns: JWT token string
```

### For Admins:
```javascript
import { getAdminData, getAdminToken } from "../utils/storageHelper.js";

const adminData = getAdminData();
const token = getAdminToken();
```

### For SuperAdmins:
```javascript
import { getSuperAdminData, getSuperAdminToken } from "../utils/storageHelper.js";

const superadminData = getSuperAdminData();
const token = getSuperAdminToken();
```

### API Call Pattern (Correct):
```javascript
const token = getAdminToken();
const response = await axios.get("http://localhost:5000/api/admin/campaigns", {
  headers: token ? { Authorization: `Bearer ${token}` } : {}
});
```

---

## Expected localStorage Keys

After login, check browser DevTools → Application → LocalStorage:

### Donor Login:
```
donor_123abc           → {"name":"John Doe","email":"john@example.com",...}
token_123abc           → "eyJhbGciOiJIUzI1NiIs..."
currentDonorId         → "123abc"
```

### Admin Login:
```
admin_456def           → {"name":"Admin User","email":"admin@example.com",...}
adminToken_456def      → "eyJhbGciOiJIUzI1NiIs..."
currentAdminId         → "456def"
```

### SuperAdmin Login:
```
superadmin_789ghi      → {"name":"Super Admin","email":"sa@example.com",...}
superadminToken_789ghi → "eyJhbGciOiJIUzI1NiIs..."
currentSuperAdminId    → "789ghi"
```

---

## Network Debugging Checklist

### Open DevTools (F12) → Network Tab

#### ✅ Correct Request:
```
GET http://localhost:5000/api/admin/campaigns
Headers: Authorization: Bearer eyJhbGc...
Status: 200 OK
Response: {success: true, campaigns: [...]}
```

#### ❌ Missing Authorization:
```
GET http://localhost:5000/api/admin/campaigns
Headers: (No Authorization header)
Status: 401 Unauthorized
Response: {error: "Authorization header missing"}
```

#### ❌ Invalid Token:
```
GET http://localhost:5000/api/admin/campaigns
Headers: Authorization: Bearer invalid123
Status: 401 Unauthorized
Response: {error: "jwt malformed"}
```

---

## Console Debugging Commands

Run these in browser console (F12 → Console):

### Check Current User Data:
```javascript
console.log("Donor:", JSON.parse(localStorage.getItem("donor_" + localStorage.getItem("currentDonorId"))));
console.log("Admin:", JSON.parse(localStorage.getItem("admin_" + localStorage.getItem("currentAdminId"))));
console.log("SuperAdmin:", JSON.parse(localStorage.getItem("superadmin_" + localStorage.getItem("currentSuperAdminId"))));
```

### Check Current Tokens:
```javascript
console.log("Donor Token:", localStorage.getItem("token_" + localStorage.getItem("currentDonorId")));
console.log("Admin Token:", localStorage.getItem("adminToken_" + localStorage.getItem("currentAdminId")));
console.log("SuperAdmin Token:", localStorage.getItem("superadminToken_" + localStorage.getItem("currentSuperAdminId")));
```

### Verify storageHelper Functions:
```javascript
// Import in console
import { getDonorData, getAdminData, getSuperAdminData } from "./utils/storageHelper.js";

console.log("getDonorData():", getDonorData());
console.log("getAdminData():", getAdminData());
console.log("getSuperAdminData():", getSuperAdminData());
```

### Test API Call Manually:
```javascript
const token = localStorage.getItem("adminToken_" + localStorage.getItem("currentAdminId"));
fetch("http://localhost:5000/api/admin/campaigns", {
  headers: { Authorization: `Bearer ${token}` }
})
.then(r => r.json())
.then(d => console.log("Response:", d))
.catch(e => console.error("Error:", e));
```

---

## Common Issues & Fixes

### Issue 1: "Data appears on dashboard but disappears on other pages"

**Root Cause:** Components using old localStorage keys (e.g., "admin") instead of multi-user keys (e.g., "admin_${id}")

**Fix:** 
1. Import storage helper: `import { getAdminData, getAdminToken } from "../utils/storageHelper.js";`
2. Replace manual localStorage access with helper functions
3. Verify component uses: `const adminData = getAdminData();`

---

### Issue 2: "401 Unauthorized error when fetching data"

**Root Cause:** API request missing Authorization header with token

**Fix:**
```javascript
// Before (❌):
const response = await axios.get("http://localhost:5000/api/admin/campaigns");

// After (✅):
const token = getAdminToken();
const response = await axios.get("http://localhost:5000/api/admin/campaigns", {
  headers: { Authorization: `Bearer ${token}` }
});
```

---

### Issue 3: "Token shows as 'null' in console"

**Root Cause:** Using wrong key pattern or user not logged in

**Fix:**
1. Verify login completed successfully (redirect happened)
2. Check correct key: `adminToken_${id}` not just `adminToken`
3. Verify `currentAdminId` exists and is correct ID
4. Check localStorage hasn't been cleared

```javascript
// Debug:
console.log("Admin ID:", localStorage.getItem("currentAdminId"));
console.log("Token Key:", "adminToken_" + localStorage.getItem("currentAdminId"));
console.log("Token Value:", localStorage.getItem("adminToken_" + localStorage.getItem("currentAdminId")));
```

---

### Issue 4: "Multi-user test shows cross-contamination"

**Root Cause:** Components/pages share global state or overwrite each other's tokens

**Fix:**
1. Never use global variables for user data
2. Always use storage helper functions (they handle multi-user internally)
3. Each page load should call `getAdminData()` fresh, not cache it globally
4. Verify each API call retrieves token fresh: `const token = getAdminToken();`

---

## Server Debugging

### Check Server Logs (Terminal):

#### ✅ Successful Login:
```
✅ Auth SUCCESS: User logged in as admin: email@example.com
📋 Set req.admin: { id: 'xxxxx', role: "Admin", permissions: 4 items }
```

#### ❌ Missing Token:
```
🔍 Auth header received: ✗ Missing
❌ AUTH FAILED: No token provided
```

#### ❌ Invalid Token:
```
🔐 Token verified failed
❌ JWT verification failed: jwt malformed
```

---

## Quick Test Workflow

1. **Open DevTools** (F12)
2. **Go to Network Tab**, filter by "XHR"
3. **Login as Admin**
4. **Check localStorage** (Application → LocalStorage)
   - Verify `admin_${id}` key exists
   - Verify `adminToken_${id}` key exists
5. **Navigate to Manage Campaigns**
6. **Watch Network tab** for GET /api/admin/campaigns
   - Should show Authorization header
   - Should return 200 OK with data
7. **Verify data displays** on page
8. **Navigate to another page** (e.g., Manage Donors)
9. **Verify data persists** (admin name still visible)

---

## Key Files to Check

- `client/src/utils/storageHelper.js` - Multi-user storage management
- `client/src/pages/AdminDashboard.jsx` - Reference for correct pattern
- `server/src/middleware/auth.js` - Backend auth validation
- `server/src/app.js` - JWT_SECRET and initialization

---

## When Everything Works ✅

**Browser Console:**
- No red errors
- No 401 or 403 responses
- localStorage shows `${role}_${id}` keys
- Network requests show Authorization headers

**Visual:**
- User name displays correctly
- Data loads on all pages
- No "Unauthorized" messages
- Smooth navigation between pages

**localStorage (Sample):**
```
admin_6922c31cb369e8efbf1f2bdc: {...user data...}
adminToken_6922c31cb369e8efbf1f2bdc: eyJhbGciOiJIUzI1NiIs...
currentAdminId: 6922c31cb369e8efbf1f2bdc
```

**Network (Sample):**
```
Request: GET /api/admin/campaigns
Headers: Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
Response: 200 OK {success: true, campaigns: [...]}
```

---

## Reset Everything (If Stuck)

```javascript
// Clear all localStorage
Object.keys(localStorage).forEach(key => {
  if (key.includes('admin') || key.includes('donor') || key.includes('superadmin') || key.includes('token')) {
    localStorage.removeItem(key);
  }
});

// Reload page
location.reload();

// Try login again
```

---
