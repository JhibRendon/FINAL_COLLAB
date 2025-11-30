# 🔧 TOKEN ERROR FIX - TROUBLESHOOTING GUIDE

## Error: "Unexpected token '<', '"

This error means the server is returning HTML (error page) instead of JSON.

---

## Quick Fix Steps

### Step 1: Clear and Re-login

**In Browser Console**, run:
```javascript
// Clear all local storage
localStorage.clear();
// Navigate to login
window.location.href = 'http://localhost:5173';
```

Then login again as SuperAdmin.

### Step 2: Verify Token is Stored

**In Browser Console**, run:
```javascript
// Check if token exists
console.log("Token:", localStorage.getItem('token'));
console.log("Admin data:", localStorage.getItem('admin'));
console.log("SuperAdmin data:", localStorage.getItem('superadmin'));
```

**Expected**:
- One of these should have a value
- NOT empty or null

### Step 3: Check Server is Running

In terminal:
```bash
# Restart backend
npm --prefix server run dev
```

Should see: `✅ MongoDB connected successfully`

### Step 4: Verify Backend Routes

In browser, open DevTools → Network tab, then try to create admin again.

**Check the request**:
- URL: `http://localhost:5000/api/admin/rbac/admins`
- Method: `POST`
- Headers include: `Authorization: Bearer [token]`

---

## Common Causes & Solutions

### Cause 1: Not Logged in as SuperAdmin

**Check**:
```javascript
const admin = JSON.parse(localStorage.getItem('superadmin'));
console.log(admin.role); // Should be "SuperAdmin"
```

**Solution**:
- Login again as SuperAdmin
- Verify login shows SuperAdmin dashboard
- Check role in localStorage

### Cause 2: Token Expired or Invalid

**Check**:
```javascript
const token = localStorage.getItem('token');
console.log("Token length:", token.length);
console.log("First 20 chars:", token.substring(0, 20));
```

**Solution**:
- Clear localStorage: `localStorage.clear()`
- Login again
- Don't close browser for long periods

### Cause 3: Backend Not Running or Crashed

**Check**: Terminal for backend errors

**Solution**:
```bash
# Stop backend
Ctrl+C

# Clear node_modules cache
rm -rf server/node_modules
npm --prefix server install

# Restart
npm --prefix server run dev
```

### Cause 4: MongoDB Connection Issue

**Check**: Terminal logs
```
✅ MongoDB connected successfully
```

**Solution**:
- Ensure MongoDB is running: `mongod`
- Check connection string in `.env`
- Verify `MONGODB_URL` env variable

### Cause 5: Wrong Endpoint

**Check**: Is it calling `/api/admin/rbac/admins`?

**Solution**:
- Verify URL is exactly: `http://localhost:5000/api/admin/rbac/admins`
- Check for typos (case-sensitive)

---

## Server-Side Debugging

### Check Terminal Output

When fetching admins, you should see logs like:

```
🔐 Token available: ✓ Yes
📡 Fetching admins from /api/admin/rbac/admins...
========== 🔐 SUPER ADMIN AUTHORIZATION CHECK ==========
Request path: /api/admin/rbac/admins
req.admin object: { id: '...', role: 'SuperAdmin', permissions: [...] }
🔍 Checking user with ID: ...
✅ Found in SuperAdmin collection: ...
✅ PASS: SuperAdmin authorization granted
```

If you see errors, post them here.

### Enable Full Debugging

Edit `server/src/middleware/auth.js` and `server/src/middleware/authorize.js` - they already have console.logs.

Check terminal for:
- "Token verified successfully"
- "SuperAdmin authorization granted"
- Any "❌ FAIL" messages

---

## Full Reset Procedure

If everything else fails:

### Step 1: Clear Everything
```bash
# Stop servers
Ctrl+C in both terminals

# Clear client cache
rm -rf client/node_modules
rm package-lock.json

# Clear browser storage
```

Then in browser:
```javascript
localStorage.clear()
sessionStorage.clear()
```

### Step 2: Reinstall
```bash
npm run install-all
```

### Step 3: Start Servers
```bash
# Terminal 1
npm --prefix server run dev

# Terminal 2
npm --prefix client run dev
```

### Step 4: Login Fresh
1. Go to `http://localhost:5173`
2. Login as SuperAdmin (use your SuperAdmin credentials)
3. Should get token in localStorage

### Step 5: Test
1. Go to SuperAdmin RBAC Management
2. Click "Create Account"
3. Should work now

---

## Verify Fix

When the fix works, you should see in **Browser Console**:

```
✓ Save button disabled at DOM level
✓ Request registered for deduplication
📤 Sending CREATE ADMIN request...
✅ Admin created successfully
```

And in **Network Tab**:
```
POST /api/admin/rbac/admins  201 Created
```

---

## If Still Not Working

Post the following information:

1. **Browser Console Output** (F12 → Console tab):
   ```javascript
   localStorage.getItem('token')
   localStorage.getItem('superadmin')
   ```

2. **Server Terminal Output**: Copy/paste full error

3. **Network Tab Error**: Right-click failed request → Copy as cURL

4. **Database Check**:
   ```bash
   mongosh
   db.superadmins.findOne({}, { email: 1, role: 1 })
   ```

---

## Quick Checklist

- [ ] Backend running: `npm --prefix server run dev`
- [ ] Frontend running: `npm --prefix client run dev`
- [ ] Logged in as SuperAdmin
- [ ] Token in localStorage (not empty)
- [ ] MongoDB running
- [ ] No server errors in terminal
- [ ] Network tab shows 201 response

---

## Common Error Messages

### "Unexpected token '<'"
→ Server returning HTML error page
→ Check server logs for actual error

### "No authentication token found"
→ Token not in localStorage
→ Login again

### "Admin not found"
→ Token valid but user doesn't exist in database
→ Check database for SuperAdmin record

### "Only SuperAdmin can perform this action"
→ Logged in as regular Admin, not SuperAdmin
→ Login as SuperAdmin account

### "JWT verification failed"
→ Token corrupted or JWT_SECRET wrong
→ Check `.env` has JWT_SECRET set

---

**Status**: Troubleshooting guide ready  
**Date**: November 30, 2025
