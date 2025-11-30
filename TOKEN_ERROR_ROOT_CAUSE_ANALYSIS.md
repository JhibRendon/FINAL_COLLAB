# 🔍 "Unexpected token '<'" ERROR - ROOT CAUSE & FIXES

## What This Error Means

```
Unexpected token '<', '...' is not valid JSON
```

This error appears when **JavaScript tries to parse HTML as JSON**. The `<` character is the start of an HTML tag.

**Root cause**: The backend server is returning an **HTML error page** instead of the expected **JSON response**.

---

## Why This Happens

### Scenario 1: Authentication Failed (MOST COMMON)
```
Request:  GET /api/admin/rbac/admins
Backend:  JWT token is invalid/expired
Response: 401 Unauthorized (HTML error page)
Frontend: Tries to parse HTML as JSON → "Unexpected token '<'"
```

### Scenario 2: Authorization Failed
```
Request:  GET /api/admin/rbac/admins
Backend:  Token valid but user is not SuperAdmin
Response: 403 Forbidden (HTML error page)
Frontend: Tries to parse HTML as JSON → "Unexpected token '<'"
```

### Scenario 3: Server Crashed
```
Request:  GET /api/admin/rbac/admins
Backend:  Unhandled error in route handler
Response: 500 Internal Server Error (HTML error page)
Frontend: Tries to parse HTML as JSON → "Unexpected token '<'"
```

### Scenario 4: Wrong Endpoint
```
Request:  GET /api/admin/rbac/admins
Backend:  Route doesn't exist
Response: 404 Not Found (HTML error page)
Frontend: Tries to parse HTML as JSON → "Unexpected token '<'"
```

---

## How to Fix (Step by Step)

### Step 1: Get the Real Error Message

Your enhanced code now detects HTML responses. To see the actual error:

#### In Browser Console:
```bash
1. Open DevTools: F12
2. Go to Console tab
3. Refresh page
4. Look for message: "❌ Server returned HTML (likely error page): XXX"
   XXX = HTTP status code (401, 403, 404, 500, etc.)
```

Copy the status code.

#### In Server Terminal:
```bash
1. Look for request logs
2. Find the matching endpoint call
3. Note any error messages or stack traces
```

### Step 2: Identify the Problem

Based on the HTTP status code:

#### **Status 401 (Unauthorized)**
```
Reason: Authentication token missing or invalid
Solution: Re-login to get fresh token
```

**Fix**:
1. In browser console, run:
   ```javascript
   localStorage.clear()
   window.location.href = 'http://localhost:5173'
   ```
2. Login again as SuperAdmin
3. Try RBAC Management again

#### **Status 403 (Forbidden)**
```
Reason: Logged in but user is not SuperAdmin
Solution: Login with SuperAdmin account
```

**Fix**:
1. Verify you're logged in as SuperAdmin:
   ```javascript
   JSON.parse(localStorage.getItem('superadmin')).role
   // Should output: "SuperAdmin"
   ```
2. If not SuperAdmin, logout and login with correct account
3. Try RBAC Management again

#### **Status 404 (Not Found)**
```
Reason: API endpoint doesn't exist
Solution: Backend server not running or endpoint not created
```

**Fix**:
1. Check backend is running: `npm --prefix server run dev`
2. Check endpoint exists in server logs
3. Verify endpoint URL is correct: `http://localhost:5000/api/admin/rbac/admins`
4. Restart backend if needed

#### **Status 500 (Internal Server Error)**
```
Reason: Backend code error
Solution: Check server logs for error details
```

**Fix**:
1. Look at server terminal for error message
2. Check MongoDB connection
3. Restart backend with: `npm --prefix server run dev`
4. Check .env file for missing/wrong values

---

## Quick Diagnosis Script

Run this in browser console to diagnose the issue:

```javascript
// ============ SUPER ADMIN RBAC DEBUG SCRIPT ============

console.log("========== 🔍 DIAGNOSIS ==========");

// Check 1: Token exists
const token = localStorage.getItem('token');
console.log("1. Token exists:", token ? "✅ YES" : "❌ NO");
if (token) {
  console.log("   Token length:", token.length);
  console.log("   First 20 chars:", token.substring(0, 20));
}

// Check 2: SuperAdmin role
const admin = JSON.parse(localStorage.getItem('superadmin'));
console.log("2. SuperAdmin role:", admin?.role === 'SuperAdmin' ? "✅ YES" : "❌ NO");
if (admin) {
  console.log("   Admin data:", { id: admin.id, email: admin.email, role: admin.role });
}

// Check 3: Test API call
console.log("3. Testing API call...");
fetch('http://localhost:5000/api/admin/rbac/admins', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
})
.then(r => {
  console.log("   Status:", r.status);
  console.log("   Content-Type:", r.headers.get('content-type'));
  if (r.ok) {
    return r.json().then(d => console.log("   ✅ SUCCESS:", d));
  } else {
    return r.text().then(t => console.log("   ❌ ERROR:", t.substring(0, 200)));
  }
})
.catch(e => console.log("   ❌ FETCH ERROR:", e.message));

console.log("========== END DIAGNOSIS ==========");
```

**Output interpretation**:
- Token: Should show ✅ YES with token string
- Role: Should show ✅ YES with SuperAdmin
- API call: Should show Status 200 with JSON data

---

## Prevention: Keep Token Fresh

### Why Tokens Expire
JWTs have an expiration time. Default is usually 24 hours or less.

### How to Keep Fresh
1. **Login frequently**: Token expires after time period
2. **Don't close browser for long**: Session persists token
3. **Implement token refresh**: (Advanced - see backend logs)

### Check Token Expiration
Run in browser console:
```javascript
const token = localStorage.getItem('token');
const parts = token.split('.');
const payload = JSON.parse(atob(parts[1]));
console.log("Token expires at:", new Date(payload.exp * 1000));
```

If expired, clear localStorage and re-login.

---

## Server-Side Prevention

The backend should return JSON, not HTML, even on errors.

### Verify Error Handler
Check `server/src/app.js` has proper error middleware:

```javascript
// Should be at the END of app.js:
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({
    success: false,
    message: err.message,
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});
```

This ensures errors return JSON, not HTML.

---

## Full Recovery Procedure

If the above doesn't work:

### Step 1: Verify Backend Routes
Check server logs show these lines:
```
📍 GET    /api/admin/rbac/admins
📍 POST   /api/admin/rbac/admins
📍 GET    /api/admin/rbac/permissions
📍 POST   /api/admin/rbac/permissions
```

If not shown, routes aren't loaded. Restart backend.

### Step 2: Verify Auth Middleware
When you try RBAC page, server logs should show:
```
========== 🔐 SUPER ADMIN AUTHORIZATION CHECK ==========
Request path: /api/admin/rbac/admins
Method: GET
...
✅ PASS: SuperAdmin authorization granted
```

If you see error instead, that's your problem.

### Step 3: Check Database Connection
Server should show at startup:
```
✅ MongoDB connected successfully
```

If not, fix connection string in `.env`.

### Step 4: Clear Everything & Restart
```bash
# Terminal 1: Kill backend
Ctrl+C

# Terminal 2: Kill frontend
Ctrl+C

# Clear browser
F12 → Application → Storage → Local Storage → Delete all

# Reinstall everything
npm run install-all

# Restart
npm --prefix server run dev
npm --prefix client run dev
```

---

## Common Status Codes

| Code | Meaning | Cause | Fix |
|------|---------|-------|-----|
| 200 | OK | Success | None needed |
| 201 | Created | Success | None needed |
| 400 | Bad Request | Invalid data sent | Check form data |
| 401 | Unauthorized | Invalid/missing token | Re-login |
| 403 | Forbidden | Not SuperAdmin | Login as SuperAdmin |
| 404 | Not Found | Endpoint doesn't exist | Restart backend |
| 500 | Server Error | Backend code error | Check server logs |
| 429 | Too Many Requests | Duplicate request blocked | Wait 3 seconds, try again |

---

## Error Message Translations

### "Unexpected token '<', ...JSON.parse is invalid"
→ Server returned HTML not JSON
→ See "Root Cause" section above

### "Unexpected token '<', ...at line 1"
→ Same as above, happened at start of response
→ HTML starts with `<html>` or `<!DOCTYPE>`

### "Failed to fetch"
→ Network connection error or CORS issue
→ Check backend is running
→ Check URL is correct

### "No authentication token found"
→ Token missing from localStorage
→ Re-login to get token

### "JWT verification failed"
→ Token corrupted or JWT_SECRET wrong
→ Clear localStorage and re-login
→ Check JWT_SECRET in `.env` matches server

---

## Quick Command Reference

```bash
# Kill backend
Ctrl+C

# Restart backend
npm --prefix server run dev

# Clear browser cache & storage
F12 → Application → Storage → Clear Site Data

# Re-login
Clear localStorage and navigate to login page

# Check if MongoDB connected
Look for "✅ MongoDB connected successfully" in server logs

# Check if routes loaded
Look for "📍 GET    /api/admin/rbac/admins" in server logs
```

---

## Next Steps

1. **Run diagnosis script** from browser console (see section above)
2. **Share the output** in the console
3. **Check server logs** for error messages
4. **Tell me:**
   - HTTP status code (401, 403, 404, 500?)
   - Server error message
   - Whether backend shows success authorization logs
5. **I'll provide the specific fix**

---

**Status**: Root cause analysis and fix guide completed  
**For**: "Unexpected token '<'" JSON parsing error  
**Created**: November 30, 2025
