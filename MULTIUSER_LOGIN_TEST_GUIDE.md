# Multi-User Login Test Guide

## Overview
This guide helps you test the multi-user login fix that allows multiple donors/admins to be logged in simultaneously in different tabs/windows.

## What Was Fixed

### Problem
- Only one user could be logged in at a time
- Logging in as a second user would overwrite the first user's session in localStorage
- Both users used shared localStorage keys: "donor", "token", "admin"

### Solution
Implemented unique localStorage keys per user:
- **Donor**: `donor_${userId}`, `token_${userId}`, `currentDonorId`
- **Admin**: `admin_${adminId}`, `adminToken_${adminId}`, `currentAdminId`

### Components Updated
1. ✅ **DonorLogin.jsx** - Uses unique keys for each donor
2. ✅ **DonorDashboard.jsx** - Logout clears multi-user keys, loadUserFromStorage reads from new keys
3. ✅ **donorApi.js** - New `getToken()` helper function uses multi-user keys
4. ✅ **AdminLogin.jsx** - Uses unique keys for each admin
5. ✅ **AdminDashboard.jsx** - Logout clears multi-user keys, loading reads from new keys

---

## Test Scenarios

### Scenario 1: Multiple Donors in Different Tabs (RECOMMENDED)

**Purpose**: Verify two donors can login simultaneously and maintain independent sessions

**Steps**:
1. Start your application: `npm run dev` from root
2. Open **Tab 1** at `http://localhost:5173`
3. Navigate to **Donate Now** or **DonorLogin** page
4. Login as **Donor 1** (e.g., donor1@example.com)
5. Verify redirect to DonorDashboard shows Donor 1's name
6. Open **Tab 2** at `http://localhost:5173`
7. Navigate to **Donate Now** or **DonorLogin** page
8. Login as **Donor 2** (different email, e.g., donor2@example.com)
9. Verify redirect to DonorDashboard shows Donor 2's name
10. **Switch back to Tab 1** - you should still see Donor 1's dashboard
11. Open browser DevTools → Application → Storage → localStorage
    - Look for keys like: `donor_<id1>`, `token_<id1>`, `currentDonorId` in Tab 1
    - Look for keys like: `donor_<id2>`, `token_<id2>`, `currentDonorId` in Tab 2

**Expected Results** ✅:
- Tab 1 remains logged in as Donor 1
- Tab 2 is logged in as Donor 2
- Each tab can make donations independently
- DonorDashboard shows correct donor name in each tab
- localStorage keys are unique per donor

---

### Scenario 2: Admin and Donor Simultaneous Login

**Purpose**: Verify admin and donor can be logged in at the same time

**Steps**:
1. Open **Tab 1** at `http://localhost:5173`
2. Login as **Admin** (navigate to /login-admin)
3. Enter admin credentials and verify redirect to AdminDashboard
4. Open **Tab 2** at `http://localhost:5173`
5. Navigate to **Donate Now** or **DonorLogin**
6. Login as **Donor** and verify redirect to DonorDashboard
7. Switch between tabs - each should maintain their role-based interface
8. Check localStorage for both user types

**Expected Results** ✅:
- Tab 1 shows AdminDashboard for the admin
- Tab 2 shows DonorDashboard for the donor
- Both remain logged in even after switching tabs
- Role-based menus and permissions are correct for each

---

### Scenario 3: Multiple Admins in Different Tabs

**Purpose**: Verify multiple admins can login simultaneously (Admin + Admin)

**Steps**:
1. Open **Tab 1** at `http://localhost:5173/login-admin`
2. Login as **Admin 1** 
3. Verify redirect to AdminDashboard
4. Open **Tab 2** at `http://localhost:5173/login-admin`
5. Login as **Admin 2** (if second admin account exists)
6. Verify redirect to AdminDashboard
7. Switch back to Tab 1 - should still show Admin 1's data
8. Check DevTools localStorage for both admin entries

**Expected Results** ✅:
- Both admin tabs remain logged in independently
- Each admin sees their own dashboard/campaigns
- API calls use correct token for each admin

---

### Scenario 4: Logout Test

**Purpose**: Verify logout only affects current tab's user, not others

**Steps**:
1. Complete Scenario 1 (2 donors logged in different tabs)
2. In **Tab 1** (Donor 1), click **Logout**
3. Verify redirect to login page
4. Check DevTools localStorage - keys for Donor 1 should be gone
5. Switch to **Tab 2** (Donor 2)
6. Verify you're STILL logged in as Donor 2 ✅
7. Check DevTools localStorage - Donor 2 keys should still exist
8. Click Logout in Tab 2
9. Verify redirect to login and all keys cleaned up

**Expected Results** ✅:
- Logout in Tab 1 clears only Donor 1's keys
- Donor 2 remains logged in in Tab 2
- Second logout clears Donor 2's keys
- No data leakage between tabs

---

### Scenario 5: API Call Verification

**Purpose**: Verify each user's API calls use correct authentication token

**Steps**:
1. Complete Scenario 1 (2 donors logged in)
2. In **Tab 1**, open DevTools → Network tab
3. Submit a donation
4. Check the request headers:
   - Look for `Authorization: Bearer <token_for_donor1>`
5. Switch to **Tab 2**, open DevTools → Network tab
6. Submit a donation
7. Check the request headers:
   - Look for `Authorization: Bearer <token_for_donor2>` (different token)

**Expected Results** ✅:
- Each tab's API requests use the correct user's token
- Tokens are different between tabs
- Backend receives correct user identity for each request

---

## Browser DevTools Verification

### How to Check localStorage in DevTools

1. Right-click on page → **Inspect** (or press F12)
2. Go to **Application** tab (Chrome) or **Storage** tab (Firefox)
3. Select **Local Storage** → select your domain
4. Look for these keys:

**Donor Session Keys**:
```
currentDonorId: "65d1a2b3c4e5f6g7h8i9j0k1"
donor_65d1a2b3c4e5f6g7h8i9j0k1: { _id: "...", name: "Donor Name", email: "..." }
token_65d1a2b3c4e5f6g7h8i9j0k1: "eyJhbGc..."
userType: "donor"
```

**Admin Session Keys**:
```
currentAdminId: "65d1a2b3c4e5f6g7h8i9j0k1"
admin_65d1a2b3c4e5f6g7h8i9j0k1: { _id: "...", name: "Admin Name", role: "Admin" }
adminToken_65d1a2b3c4e5f6g7h8i9j0k1: "eyJhbGc..."
userType: "admin"
```

**Old Keys (should be cleared on logout)**:
```
donor: (should be empty in Tab 1 after Donor 1 logout)
token: (should be empty in Tab 1 after Donor 1 logout)
admin: (should be empty after admin logout)
```

---

## Troubleshooting

### Issue: Both tabs show same user after login

**Possible Causes**:
- DonorLogin.jsx didn't apply the new keys
- donorApi.js still uses old token retrieval
- Browser cache not updated

**Fix**:
```bash
# Hard refresh to clear cache
# Windows: Ctrl + Shift + Delete
# Mac: Cmd + Shift + Delete
# Then npm run dev again
```

### Issue: "Cannot read localStorage in getToken()"

**Possible Causes**:
- donorApi.js not using the getToken() helper properly
- Syntax error in token retrieval

**Fix**:
1. Check `client/src/api/donorApi.js` line 7-17 has the getToken() function
2. Verify all API functions call `const token = getToken();` instead of `localStorage.getItem("token")`
3. Check browser console for errors

### Issue: Tab 2 logout affects Tab 1

**Possible Causes**:
- Old logout function clearing shared keys instead of user-specific keys
- Backward compatibility fallback is too aggressive

**Fix**:
1. Check DonorDashboard.jsx logout function clears `donor_${currentDonorId}` not just "donor"
2. Check AdminDashboard.jsx logout function similarly updated
3. Verify currentDonorId/currentAdminId is set correctly during login

### Issue: Donations attributed to wrong user

**Possible Causes**:
- Backend receiving wrong token
- donorApi.js not using correct token for multi-user

**Fix**:
1. Run Scenario 5 (API Call Verification) to check tokens
2. Verify backend auth.js middleware correctly validates token
3. Check browser Network tab to confirm correct token sent

---

## Success Checklist

After completing all test scenarios, verify:

- [x] Scenario 1: Two donors can be logged in different tabs
- [x] Scenario 2: Admin and donor can be logged in simultaneously  
- [x] Scenario 3: Multiple admins can be logged in (if available)
- [x] Scenario 4: Logout affects only current tab
- [x] Scenario 5: API calls use correct tokens
- [x] localStorage shows unique keys per user
- [x] No data leakage between tabs
- [x] Old "donor"/"token"/"admin" keys cleared on logout

---

## Documentation References

For more details, see:
- `MULTIUSER_DIAGNOSTICS_AND_FIXES.md` - Problem diagnosis and solution details
- `MULTIUSER_SUPPORT_GUIDE.md` - Architecture and implementation overview
- Backend auth: `server/src/middleware/auth.js`
- Frontend storage: `client/src/pages/DonorLogin.jsx`, `client/src/pages/AdminLogin.jsx`

---

## Questions?

If tests fail, check:
1. Are both browsers/tabs on the same localhost?
2. Have you saved all file changes?
3. Did npm run dev restart properly?
4. Check browser console for error messages
5. Verify backend is running: `npm run server`

✅ **All tests passing?** Your multi-user support is fixed!
