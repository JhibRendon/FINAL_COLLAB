# 🚀 COMPLETE SYSTEM RESTART & VERIFICATION GUIDE

This guide will help you completely restart both the frontend and backend servers, verify they're working, and test the SuperAdmin RBAC Management feature.

---

## Phase 1: Stop Everything

### Step 1.1: Stop Backend Server
If you have a terminal running the backend:
```bash
Ctrl+C
```

Wait until you see:
```
^C
[nodemon] app crashed - waiting for file changes before starting...
```

### Step 1.2: Stop Frontend Server
If you have another terminal running the frontend:
```bash
Ctrl+C
```

### Step 1.3: Clear Browser Cache
1. Open Chrome DevTools: **F12**
2. Go to **Application** tab
3. **Storage** → **Local Storage** → Click `http://localhost:5173`
4. **Delete All** (or select each item and delete)
5. **Application** → **Cache** → **Cache Storage** → Delete all
6. Close DevTools: **F12**
7. **Hard refresh** the page: **Ctrl+Shift+R** (Windows) or **Cmd+Shift+R** (Mac)

---

## Phase 2: Verify Environment

### Step 2.1: Check .env File
Open `server/.env`:

**Required values** (should look like this):
```env
PORT=5000
MONGODB_URL=mongodb+srv://SDDMS:arayko@sddms.xn2sjxp.mongodb.net/SDDMS?appName=SDDMS&retryWrites=true&w=majority
JWT_SECRET=myjwtsecret123
SESSION_SECRET=mysecretkey123
GOOGLE_CLIENT_ID=738082321599-...
GOOGLE_CLIENT_SECRET=GOCSPX-...
EMAIL_USER=wenwensapsap@gmail.com
EMAIL_PASS=pyyffcipagtggrwz
```

If any are missing or blank, update them now.

### Step 2.2: Verify MongoDB Connection
Test your MongoDB connection:

**Option A: Using MongoDB Atlas (Cloud)**
```bash
# Test connection string in terminal
echo "mongodb+srv://SDDMS:arayko@sddms.xn2sjxp.mongodb.net/SDDMS?appName=SDDMS&retryWrites=true&w=majority"
```

Should work (no error).

**Option B: Check if SuperAdmin Exists**
Open MongoDB client and check:
```javascript
// In mongosh or MongoDB Compass
use SDDMS
db.superadmins.findOne({}, { email: 1, role: 1, _id: 1 })
```

Should show at least one SuperAdmin record.

---

## Phase 3: Start Backend Server

### Step 3.1: Open Terminal 1
```bash
# Navigate to workspace root
cd d:\Downloads\FINAAL_SA\FINAL_COLLAB_BACKUP_COM\FINAL_COLLAB_BACKUP

# Start backend
npm --prefix server run dev
```

### Step 3.2: Wait for "Ready" Message
You should see these logs in order:

```
[nodemon] 2.x.x
[nodemon] to restart at any time, enter `rs`
[nodemon] watching path(s): server/src/**/*
[nodemon] watching extensions: js,json
[nodemon] starting `node --experimental-specifier-resolution=node server/src/app.js`

✅ MongoDB connected successfully
✅ Server is running on port 5000

========== APPLICATION INITIALIZED ==========
🔐 Middleware: Auth loaded
🔐 Middleware: Authorization loaded
🔐 Middleware: Concurrency Control loaded
✅ All middleware initialized
========== ROUTES LOADED ==========
📍 GET    /api/admin/health
📍 POST   /api/auth/google
📍 GET    /api/admin/dashboard
📍 POST   /api/admin/rbac/admins
📍 GET    /api/admin/rbac/admins
📍 POST   /api/admin/rbac/permissions
📍 GET    /api/admin/rbac/permissions
... more routes ...
========== SERVER READY ==========
✅ Backend ready at http://localhost:5000
```

**If you see errors:**
- MongoDB connection error → Check connection string in `.env`
- Port already in use → Kill process: `lsof -i :5000` and kill it, or change PORT in `.env`
- Module not found → Run `npm --prefix server install`

**DO NOT CONTINUE until you see "Server ready"**

---

## Phase 4: Start Frontend Server

### Step 4.1: Open Terminal 2 (New terminal, keep Terminal 1 open)
```bash
# Navigate to workspace root
cd d:\Downloads\FINAAL_SA\FINAL_COLLAB_BACKUP_COM\FINAL_COLLAB_BACKUP

# Start frontend
npm --prefix client run dev
```

### Step 4.2: Wait for "Ready" Message
You should see:

```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### Step 4.3: Check Backend Logs
In Terminal 1, you should now see:

```
💻 Client connected from http://localhost:5173
```

**If you don't see this:** Check that Frontend is pointing to correct backend URL (should be `http://localhost:5000`)

---

## Phase 5: Test Login

### Step 5.1: Open Browser
Navigate to: `http://localhost:5173`

Should see login page.

### Step 5.2: Login as SuperAdmin
Use your SuperAdmin credentials:
- **Email**: Check database for SuperAdmin email
- **Password**: Use the password you set

**Expected**:
- Redirected to SuperAdmin Dashboard
- See RBAC Management button in navigation

### Step 5.3: Check Token in Browser
Open DevTools: **F12** → **Console** tab

Paste this and run:
```javascript
console.log("Token:", localStorage.getItem('token'));
console.log("Admin:", JSON.parse(localStorage.getItem('superadmin')));
```

Should show:
```
Token: eyJhbGc... (long string)
Admin: { id: "...", email: "...", role: "SuperAdmin", ... }
```

**If token is missing or null:**
- Login again
- Check that login page is correctly storing token
- See LOGIN_DEBUG_GUIDE.md for login troubleshooting

---

## Phase 6: Test RBAC Management

### Step 6.1: Click "RBAC Management"
In the navigation menu, click "RBAC Management".

### Step 6.2: Check Browser Console
Open DevTools: **F12** → **Console** tab

You should see logs like:
```
🔐 Token available: ✓ Yes
📡 Fetching admins from /api/admin/rbac/admins...
📝 Response status: 200
✅ Admin data received: [...]
📡 Fetching permissions from /api/admin/rbac/permissions...
✅ Permissions data received: [...]
```

**If you see errors:**
- "Server returned HTML" → Check server logs for error
- "No authentication token found" → Re-login
- "Only SuperAdmin can perform" → Make sure role is SuperAdmin

### Step 6.3: Check Server Logs
In Terminal 1, you should see:

```
========== 🔐 SUPER ADMIN AUTHORIZATION CHECK ==========
Request path: /api/admin/rbac/admins
Method: GET
req.admin object: { id: '...', role: 'SuperAdmin', permissions: [...] }
🔍 Checking user with ID: ...
✅ Found in SuperAdmin collection: ...
✅ PASS: SuperAdmin authorization granted
========== REQUEST COMPLETE ==========
```

---

## Phase 7: Test Create Admin (Concurrency Control)

### Step 7.1: Click "Create Account" Button
In RBAC Management page, click the green "Create Account" button.

Modal should open.

### Step 7.2: Fill Form
```
Name: Test Admin
Email: testadmin@example.com
Password: TestPass123
Role: Admin
Permissions: Select some checkboxes
```

### Step 7.3: Click Save (SINGLE CLICK ONLY)
Click "Save" button ONCE.

### Step 7.4: Verify Success
You should see:
1. ✅ Success alert: "Admin created successfully"
2. Admin appears in the list below
3. **Only 1 admin created** (not 2 or more)

### Step 7.5: Check Browser Console
You should see:
```
✓ Save button disabled at DOM level
✓ Request registered for deduplication
📤 Sending CREATE ADMIN request...
✅ Admin created successfully
```

### Step 7.6: Check Server Logs
You should see:
```
========== 🔐 SUPER ADMIN AUTHORIZATION CHECK ==========
Request path: /api/admin/rbac/admins
Method: POST
📤 Request received from deduplication cache: false
✅ PASS: SuperAdmin authorization granted
========== CREATING NEW ADMIN ==========
📋 Admin creation data: { name: 'Test Admin', email: '...', ... }
✅ Checking email uniqueness...
✅ Email is unique
💾 Creating admin in database...
✅ Admin created successfully
```

---

## Phase 8: Verify Concurrency Control

### Step 8.1: Try Double-Click (This should be blocked)
1. Click "Create Account" again
2. Fill the form
3. Try to **double-click** the Save button very quickly

**Expected**: 
- Button should be disabled after first click
- Only 1 request should be sent
- Only 1 admin should be created

**Browser Console** should show:
```
✓ Save button disabled at DOM level  (first click)
✓ Request registered for deduplication  (first click)
📤 Sending CREATE ADMIN request...
✓ Save button disabled at DOM level  (second click - ignored)
❌ Save button is already disabled - request blocked at DOM level!  (second click)
```

**Server Logs** should show only 1 request:
```
📤 Request received from deduplication cache: false  (first)
📤 Request received from deduplication cache: true  (second - blocked!)
✅ Returning cached response to prevent duplicate processing
```

---

## Phase 9: Final Verification Checklist

Check all of these:

- [ ] Backend server running: `npm --prefix server run dev` ✅
- [ ] Frontend server running: `npm --prefix client run dev` ✅
- [ ] MongoDB connected (see "MongoDB connected successfully" in logs)
- [ ] Logged in as SuperAdmin
- [ ] Token present in localStorage
- [ ] Navigated to RBAC Management page
- [ ] Admin list loaded successfully
- [ ] Permissions list loaded successfully
- [ ] Created 1 admin successfully
- [ ] Double-click is blocked (only 1 admin created)
- [ ] Browser console shows success logs
- [ ] Server logs show authorization passed
- [ ] No errors in either console

---

## Common Issues & Quick Fixes

| Issue | Solution |
|-------|----------|
| "MongoDB connection failed" | Check connection string in `.env` |
| "Port 5000 already in use" | Kill process: `lsof -i :5000 \| grep LISTEN \| awk '{print $2}' \| xargs kill` |
| "Cannot find module" | Run `npm --prefix server install && npm --prefix client install` |
| "Token not found" | Clear localStorage and re-login |
| "HTML error page" | Check server logs for actual error message |
| "Double-click still creates 2 admins" | Refresh page and try again (cache issue) |
| "Permissions not loading" | Check `/api/admin/rbac/permissions` endpoint in server logs |

---

## Debugging Tips

### If Something Goes Wrong

1. **Check Browser Console** (F12 → Console)
   - Look for error messages
   - Check for network errors

2. **Check Server Logs** (Terminal 1)
   - Look for error stack traces
   - Check if endpoint was even called

3. **Check Network Tab** (F12 → Network)
   - See actual HTTP requests/responses
   - Check status codes (should be 200 or 201)
   - Check response body for errors

4. **Check Database** (MongoDB client)
   ```javascript
   db.superadmins.findOne({})
   db.admins.findOne({})
   ```

5. **Restart Everything**
   - Stop both servers
   - Clear browser cache
   - Start servers again
   - Log in fresh

---

## Success Indicator

✅ **You'll know it's working when:**

1. Backend logs show: `✅ MongoDB connected successfully` and `✅ Server is running on port 5000`
2. Frontend page loads at `http://localhost:5173`
3. You can login as SuperAdmin
4. RBAC Management page loads without errors
5. Admin list is displayed
6. You can create a new admin with a single click
7. Double-clicking the save button only creates 1 admin (not 2)
8. Browser console shows success messages
9. Server logs show successful authorization checks

---

**Status**: Complete restart and verification guide  
**Created**: November 30, 2025  
**For**: SuperAdmin RBAC Management system
