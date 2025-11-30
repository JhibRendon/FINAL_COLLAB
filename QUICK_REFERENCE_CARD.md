# 🎯 QUICK REFERENCE CARD

## Right Now: Fix Token Error

### What's Happening
- ❌ "Unexpected token '<'" error
- ❌ RBAC Management page won't load
- ✅ Likely a token authentication issue

### What To Do (10 min)
```
1. Start backend:  npm --prefix server run dev
2. Start frontend: npm --prefix client run dev
3. Open browser:   http://localhost:5173
4. Run diagnosis:  [See section below]
```

### Diagnosis Script (Copy-Paste into Browser Console)
```javascript
const token = localStorage.getItem('token');
const admin = JSON.parse(localStorage.getItem('superadmin'));
console.log("Token:", token ? "✅" : "❌");
console.log("SuperAdmin:", admin?.role === 'SuperAdmin' ? "✅" : "❌");

fetch('http://localhost:5000/api/admin/rbac/admins', {
  headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
})
.then(r => {
  console.log("Status:", r.status);
  if (r.status === 200) {
    console.log("✅ WORKING");
    return r.json().then(d => console.log("✅ Data:", d.length, "admins"));
  } else if (r.status === 401) {
    console.log("❌ TOKEN INVALID - Re-login needed");
  } else if (r.status === 403) {
    console.log("❌ NOT SUPERADMIN - Login as SuperAdmin");
  } else {
    console.log("❌ ERROR:", r.status);
  }
})
.catch(e => console.log("❌ ERROR:", e.message));
```

### Quick Fixes by Status Code

| Status | Problem | Fix |
|--------|---------|-----|
| 200 | ✅ Working | Refresh browser page |
| 401 | Token invalid | `localStorage.clear()` then re-login |
| 403 | Not SuperAdmin | Login with SuperAdmin account |
| 404 | Endpoint missing | Restart backend: `npm --prefix server run dev` |
| 500 | Server error | Check server logs in Terminal 1 |

---

## Double-Click Fix: Verification

### Test It
1. Go to RBAC Management
2. Click "Create Account"
3. Fill form
4. **Single-click** Save button → Should create 1 admin ✅
5. Try again, **double-click** Save button → Should still only create 1 admin ✅

### Verify in Console
Should see:
```
✓ Save button disabled at DOM level
✓ Request registered for deduplication
📤 Sending CREATE ADMIN request...
✅ Admin created successfully
```

### Verify in Server Logs
Should see:
```
📤 Request received from deduplication cache: false (first click)
📤 Request received from deduplication cache: true (second click - blocked!)
```

---

## Complete System Reset

### Quick Reset (2 min)
```bash
# Terminal 1
Ctrl+C
npm --prefix server run dev

# Terminal 2  
Ctrl+C
npm --prefix client run dev

# Browser
F12 → Application → Storage → Clear All
Ctrl+Shift+R (hard refresh)
```

### Full Reset (10 min)
1. Follow COMPLETE_SYSTEM_RESTART_GUIDE.md
2. Phase 1: Stop servers
3. Phase 2: Verify environment
4. Phase 3: Start backend
5. Phase 4: Start frontend
6. Phase 5: Test login
7. Phase 6: Test RBAC Management
8. Phase 7: Test create admin
9. Phase 8: Test double-click
10. Phase 9: Verify checklist

---

## Browser Console Commands

### Check Token
```javascript
localStorage.getItem('token')                    // Show token
localStorage.getItem('superadmin')               // Show admin data
localStorage.clear()                              // Clear all
```

### Check Admin Role
```javascript
JSON.parse(localStorage.getItem('superadmin')).role  // Should be "SuperAdmin"
```

### Check Token Expiration
```javascript
const token = localStorage.getItem('token');
const parts = token.split('.');
const payload = JSON.parse(atob(parts[1]));
console.log("Expires:", new Date(payload.exp * 1000));
```

### Test API Endpoint
```javascript
fetch('http://localhost:5000/api/admin/rbac/admins', {
  headers: { 
    'Authorization': `Bearer ${localStorage.getItem('token')}`,
    'Content-Type': 'application/json'
  }
})
.then(r => r.json())
.then(d => console.log(d))
.catch(e => console.log("Error:", e))
```

---

## Common Errors & Fixes

### "Unexpected token '<'"
→ Server returning HTML not JSON
→ Check Status code with diagnosis script
→ Fix based on status code above

### "No authentication token found"
→ Token missing from localStorage  
→ Clear and re-login: `localStorage.clear()`

### "Only SuperAdmin can perform this action"
→ Logged in as Admin not SuperAdmin
→ Login with SuperAdmin account

### "JWT verification failed"
→ Token corrupted or JWT_SECRET wrong
→ Clear localStorage and re-login
→ Check JWT_SECRET in server/.env

### "MongoDB connection failed"
→ MongoDB not running or wrong URL
→ Check MONGODB_URL in server/.env
→ Ensure MongoDB is running

---

## Files to Know

| File | Purpose | When to Use |
|------|---------|-----------|
| IMMEDIATE_ACTION_PLAN.md | 10-minute diagnosis | NOW - if you have token error |
| COMPLETE_SYSTEM_RESTART_GUIDE.md | Full reset | If quick fixes don't work |
| TOKEN_ERROR_ROOT_CAUSE_ANALYSIS.md | Deep dive explanation | If you want to understand |
| TOKEN_ERROR_TROUBLESHOOTING.md | Detailed troubleshooting | If you need more options |
| CONCURRENCY_CONTROL_TESTING_GUIDE.md | Verify double-click fix | After restart |
| CONCURRENCY_CONTROL_IMPLEMENTATION.md | How fix works | If curious about tech |

---

## Terminal Commands Quick Reference

```bash
# Start backend (in Terminal 1)
npm --prefix server run dev

# Start frontend (in Terminal 2)
npm --prefix client run dev

# Install everything fresh
npm run install-all

# Run backend tests
npm --prefix server run test

# Run frontend tests
npm --prefix client run test

# Check if port is in use
lsof -i :5000              # For Port 5000
lsof -i :5173              # For Port 5173

# Kill process on port
kill -9 $(lsof -t -i:5000)
```

---

## Success Checklist

When everything is working:

- [ ] `npm --prefix server run dev` shows "✅ Server is running on port 5000"
- [ ] `npm --prefix client run dev` shows "➜  Local:   http://localhost:5173/"
- [ ] Browser can access http://localhost:5173
- [ ] Can login as SuperAdmin
- [ ] Token appears in localStorage
- [ ] Can access RBAC Management page
- [ ] Admin list loads without errors
- [ ] Can create new admin successfully
- [ ] Double-click only creates 1 admin (not 2)
- [ ] Browser console shows success messages
- [ ] Server logs show authorization success

---

## When To Use Each Document

```
START HERE
    ↓
Have token error? → IMMEDIATE_ACTION_PLAN.md (10 min)
    ↓
Status code found? → Read quick fix above
    ↓
Fix works? → Done! Test double-click fix
    ↓
Fix doesn't work? → COMPLETE_SYSTEM_RESTART_GUIDE.md
    ↓
Want to understand? → TOKEN_ERROR_ROOT_CAUSE_ANALYSIS.md
    ↓
Still confused? → TOKEN_ERROR_TROUBLESHOOTING.md
    ↓
Double-click broken? → CONCURRENCY_CONTROL_TESTING_GUIDE.md
```

---

## Key URLs

```
Frontend:   http://localhost:5173
Backend:    http://localhost:5000
Login page: http://localhost:5173/
RBAC page:  http://localhost:5173/superadmin-rbac-management
API:        http://localhost:5000/api/admin/rbac/admins
```

---

## Key Environment Variables (in server/.env)

```
PORT=5000
MONGODB_URL=mongodb+srv://...
JWT_SECRET=myjwtsecret123
SESSION_SECRET=mysecretkey123
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
EMAIL_USER=...
EMAIL_PASS=...
```

**Important**: Keep JWT_SECRET and MONGODB_URL correct

---

## Expected Log Output

### Backend Success
```
✅ MongoDB connected successfully
✅ Server is running on port 5000
========== APPLICATION INITIALIZED ==========
🔐 Middleware: Auth loaded
🔐 Middleware: Authorization loaded
🔐 Middleware: Concurrency Control loaded
========== SERVER READY ==========
✅ Backend ready at http://localhost:5000
```

### Frontend Success
```
VITE v4.x.x ready in XXX ms
➜  Local:   http://localhost:5173/
➜  press h to show help
```

### API Request Success
```
========== 🔐 SUPER ADMIN AUTHORIZATION CHECK ==========
Request path: /api/admin/rbac/admins
Method: GET
✅ PASS: SuperAdmin authorization granted
```

---

## One-Page Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Page won't load | Frontend not running | `npm --prefix client run dev` |
| API calls fail | Backend not running | `npm --prefix server run dev` |
| 401 error | Token invalid | `localStorage.clear()` + re-login |
| 403 error | Not SuperAdmin | Login as SuperAdmin account |
| 404 error | Endpoint missing | Restart backend |
| 500 error | Server crash | Check server logs |
| Double-click creates 2 admins | Concurrency issue | Refresh page, try again |
| Database error | MongoDB down | Start MongoDB |
| "Unexpected token '<'" | Server returning HTML | Check status code with diagnosis script |

---

**Quick Reference Card**  
**Last Updated**: November 30, 2025  
**For**: Token error fix + Double-click verification
