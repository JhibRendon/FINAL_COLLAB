# 🧪 SessionStorage Concurrency Testing Guide

## Complete Multi-User Session Testing for Your System

This guide helps you test the **sessionStorage-based multi-user concurrency** feature that allows multiple users (2 donors + 1 admin) to log in simultaneously across different browser tabs.

---

## 📋 Pre-Test Checklist

Before you start, verify:

- [ ] Backend running: `npm run dev` in `/server` directory
- [ ] Frontend running: `npm run dev` in `/client` directory
- [ ] Backend URL: `http://localhost:5000`
- [ ] Frontend URL: `http://localhost:5173`
- [ ] Browser: Chrome, Firefox, or Edge (with DevTools)
- [ ] User accounts ready:
  - 2 Donor accounts (or 1 donor, register a new one during testing)
  - 1 Admin account (or 1 SuperAdmin)

---

## 🎯 Quick Start: 5-Minute Concurrency Test

### The Simplest Test Ever

1. **Open 3 browser tabs** (Ctrl+T or Cmd+T)
2. **Tab 1**: Go to `http://localhost:5173` → Click "Donor Login" → Login as Donor A
3. **Tab 2**: Go to `http://localhost:5173` → Click "Donor Login" → Login as Donor B
4. **Tab 3**: Go to `http://localhost:5173` → Click "Admin Login" → Login as Admin C

**Result:**
- ✅ If all 3 stay logged in with their own dashboards → **CONCURRENCY WORKING!** 🎉
- ❌ If any tab gets logged out or shows wrong data → Problem detected

---

## 🔍 Detailed Testing: SessionStorage Verification

### Test 1: Verify SessionStorage Isolation

#### Open DevTools Console and Check Storage

**In Tab 1 (Donor A):**
```javascript
// Run this in browser console (F12 → Console)
console.log("Tab 1 - Current Session:");
console.log("User Type:", sessionStorage.getItem('userType'));
console.log("Current ID:", sessionStorage.getItem('currentDonorId'));
```

**Expected Output:**
```
Tab 1 - Current Session:
User Type: donor
Current ID: 64f2abc123def456
```

**In Tab 2 (Donor B):**
```javascript
console.log("Tab 2 - Current Session:");
console.log("User Type:", sessionStorage.getItem('userType'));
console.log("Current ID:", sessionStorage.getItem('currentDonorId'));
```

**Expected Output:**
```
Tab 2 - Current Session:
User Type: donor
Current ID: 64f2def789ghi012  // DIFFERENT from Tab 1!
```

**In Tab 3 (Admin C):**
```javascript
console.log("Tab 3 - Current Session:");
console.log("User Type:", sessionStorage.getItem('userType'));
console.log("Current ID:", sessionStorage.getItem('currentAdminId'));
```

**Expected Output:**
```
Tab 3 - Current Session:
User Type: admin
Current ID: 550e8400e29b41d4
```

✅ **Test Passed If:** Each tab shows different IDs and correct user types

---

### Test 2: Verify No localStorage Used

#### Check That localStorage is Empty (Except Browser Extensions)

**In any tab, run:**
```javascript
// This should return an empty object or only extension data
console.log("LocalStorage contents:");
Object.keys(localStorage).forEach(key => {
  if (!key.includes('extension') && !key.includes('chrome')) {
    console.log(`  ❌ PROBLEM: ${key} found in localStorage`);
  }
});
console.log("✅ No sessionStorage data in localStorage (Good!)");
```

**Expected Output:**
```
✅ No sessionStorage data in localStorage (Good!)
```

✅ **Test Passed If:** No `donor`, `admin`, `token` keys in localStorage

---

### Test 3: Verify Data Isolation

#### Each Tab Sees Only Its Own Data

**In Tab 1 (Donor A), run:**
```javascript
const donorData = JSON.parse(sessionStorage.getItem('donor_' + sessionStorage.getItem('currentDonorId')));
console.log("Tab 1 Donor Name:", donorData.name);
console.log("Tab 1 Donor Email:", donorData.email);
```

**In Tab 2 (Donor B), run:**
```javascript
const donorData = JSON.parse(sessionStorage.getItem('donor_' + sessionStorage.getItem('currentDonorId')));
console.log("Tab 2 Donor Name:", donorData.name);  // Should be DIFFERENT
console.log("Tab 2 Donor Email:", donorData.email);  // Should be DIFFERENT
```

✅ **Test Passed If:** Tab 1 and Tab 2 show different donor names and emails

---

## 🚀 Advanced Testing: Full Workflow

### Test 4: Independent Navigation

**Simultaneously perform these actions:**

1. **Tab 1 (Donor A):**
   - Click "Donate Now"
   - Select a campaign
   - Fill donation form

2. **Tab 2 (Donor B):**
   - Click "My Donations"
   - View donation history
   - Edit profile information

3. **Tab 3 (Admin C):**
   - Go to Admin Dashboard
   - View statistics
   - Navigate to "Manage Admins"

**After 30 seconds, check each tab:**
- Tab 1: Still on donation form? Yes → ✅
- Tab 2: Showing Donor B's donations (not Donor A's)? Yes → ✅
- Tab 3: Showing admin dashboard? Yes → ✅

✅ **Test Passed If:** All actions completed independently without interference

---

### Test 5: API Response Code Verification

Monitor network requests to verify proper HTTP status codes.

#### Setup DevTools Network Monitoring

1. Open DevTools (F12)
2. Go to "Network" tab
3. Filter by "Fetch/XHR"
4. Perform actions that trigger API calls

#### Expected Status Codes

**Successful requests:**
```
✅ 200 OK - GET requests, successful updates
✅ 201 CREATED - POST requests (create donation, etc.)
```

**Error handling:**
```
✅ 400 Bad Request - Invalid input
✅ 401 Unauthorized - Token expired
✅ 403 Forbidden - No permission
✅ 404 Not Found - Resource not found
✅ 409 Conflict - MVCC version mismatch (concurrency conflict)
✅ 500 Internal Server Error - Server error
```

#### Test Concurrent Edit (409 Response)

1. **Tab 1 (Admin A)**: Navigate to "Manage Admin Roles"
2. **Tab 2 (Admin B)**: Navigate to "Manage Admin Roles"
3. **Both tabs**: Select the same admin to edit
4. **Tab 1**: Make a change (e.g., change role) → Click "Save"
   - Expected: ✅ 200 OK response
5. **Tab 2**: Make a different change → Click "Save"
   - Expected: ⚠️ 409 Conflict response

**DevTools will show:**
```
Request URL: http://localhost:5000/api/admin/manage-roles/update
Status: 409 Conflict
Response:
{
  "success": false,
  "message": "Concurrency conflict - this data was modified by another user",
  "status": 409
}
```

✅ **Test Passed If:** 409 received on concurrent edit attempt

---

## 🧪 Testing Logout Behavior

### Test 6: Logout Isolation

**Perform this sequence:**

1. All 3 tabs are logged in (from previous tests)
2. **Tab 1**: Click "Logout"
   - Verify: Redirected to login page
   - Verify: sessionStorage cleared for donor keys

3. **Tab 2 (Donor B)**: 
   - Check if still logged in
   - Try to navigate
   - Should work fine ✅

4. **Tab 3 (Admin C)**:
   - Check if still logged in
   - Try to navigate
   - Should work fine ✅

✅ **Test Passed If:** Logging out Tab 1 doesn't affect Tabs 2 and 3

**Verification code (run in Tab 2):**
```javascript
console.log("Tab 2 after Tab 1 logout:");
console.log("Donor ID:", sessionStorage.getItem('currentDonorId'));
console.log("Token exists:", sessionStorage.getItem('token_' + sessionStorage.getItem('currentDonorId')) ? "✅ Yes" : "❌ No");
```

---

## 📊 Testing With Multiple Actions

### Test 7: Simultaneous API Calls

Perform these actions **at the same time** across tabs:

**Tab 1 (Donor A):**
```
Submit a donation with $50
```

**Tab 2 (Donor B):**
```
Submit a donation with $75
```

**Tab 3 (Admin C):**
```
Update campaign status
```

**Monitor in DevTools → Network tab:**
- All 3 requests should succeed
- No 409 conflicts (unless editing same entity)
- Each user's action should only affect their own data

✅ **Test Passed If:** All requests succeed with correct data updates for each user

---

## 🎯 Activity Logging Verification

### Test 8: Check ActivityLog

If your system has activity logging:

1. Perform actions in all 3 tabs:
   - Tab 1 (Donor A): Submit donation
   - Tab 2 (Donor B): Update profile
   - Tab 3 (Admin C): Change permissions

2. Navigate to Admin Panel → Activity Logs (if available)

3. Verify each activity shows:
   - ✅ Correct `userId` (matches user who performed action)
   - ✅ Correct `userType` (donor/admin/superadmin)
   - ✅ Timestamp
   - ✅ Action description
   - ✅ No mixing of user data

**Example expected entries:**
```
[
  {
    "userId": "64f2abc123def456",  // Donor A
    "userType": "donor",
    "action": "donation_submitted",
    "timestamp": "2025-11-30T14:30:00Z"
  },
  {
    "userId": "64f2def789ghi012",  // Donor B
    "userType": "donor",
    "action": "profile_updated",
    "timestamp": "2025-11-30T14:30:01Z"
  },
  {
    "userId": "550e8400e29b41d4",  // Admin C
    "userType": "admin",
    "action": "permissions_changed",
    "timestamp": "2025-11-30T14:30:02Z"
  }
]
```

✅ **Test Passed If:** Each action logged with correct user ID

---

## 🔧 Troubleshooting

### Issue: "All tabs showing same user data"

**Problem:** SessionStorage not isolating correctly

**Solution:**
```javascript
// Run this to see the issue
console.log("Current Donor ID:", sessionStorage.getItem('currentDonorId'));
console.log("All donors in storage:", Object.keys(sessionStorage).filter(k => k.startsWith('donor_')));

// If only ONE donor ID exists, sessionStorage is overwriting
// Solution: 
// 1. Clear sessionStorage: sessionStorage.clear()
// 2. Close and reopen tabs
// 3. Login fresh to each tab
```

### Issue: "Logout in one tab logs out all tabs"

**Problem:** Using localStorage instead of sessionStorage

**Check:**
```javascript
// Should return empty object or only extension keys
console.log("LocalStorage keys:", Object.keys(localStorage).filter(k => k.includes('donor') || k.includes('admin')));

// If returns any donor/admin keys, localStorage is being used
// Check: client/src/utils/storageHelper.js should use sessionStorage
```

### Issue: "Seeing 'undefined' on dashboard"

**Problem:** SessionStorage data not loading properly

**Debug:**
```javascript
const donorId = sessionStorage.getItem('currentDonorId');
const donorData = sessionStorage.getItem('donor_' + donorId);
console.log("Donor ID:", donorId);
console.log("Donor Data:", donorData);
console.log("Parsed:", donorData ? JSON.parse(donorData).name : "NO DATA");
```

---

## 📈 Performance Considerations

### SessionStorage Size Limits

**Check your sessionStorage usage:**
```javascript
let totalSize = 0;
for (let key in sessionStorage) {
  if (sessionStorage.hasOwnProperty(key)) {
    totalSize += sessionStorage[key].length + key.length;
  }
}
console.log("SessionStorage size:", (totalSize / 1024).toFixed(2), "KB");
console.log("Limit is ~5-10MB, current usage:", (totalSize / 1024 / 1024).toFixed(2), "MB");
```

**If approaching limits:** Consider clearing old data or optimizing data structure

---

## ✅ Checklist: All Tests Completed

- [ ] Test 1: SessionStorage isolation verified
- [ ] Test 2: No localStorage usage detected
- [ ] Test 3: Data isolation confirmed
- [ ] Test 4: Independent navigation working
- [ ] Test 5: HTTP status codes correct
- [ ] Test 6: Logout isolation verified
- [ ] Test 7: Simultaneous API calls successful
- [ ] Test 8: ActivityLog entries correct

---

## 📝 Test Report Template

Save this and fill it out after completing all tests:

```markdown
# Concurrency Test Report - [DATE]

## Environment
- Browser: [Chrome/Firefox/Edge]
- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- SessionStorage: ✅ Active

## Test Results

### Test 1: SessionStorage Isolation
- Donor A ID: 64f2abc123def456
- Donor B ID: 64f2def789ghi012
- Admin C ID: 550e8400e29b41d4
- Result: ✅ PASS / ❌ FAIL

### Test 2: No localStorage
- localStorage keys found: 0
- Result: ✅ PASS / ❌ FAIL

### Test 3: Data Isolation
- Tab 1 Donor: [Name], [Email]
- Tab 2 Donor: [Different Name], [Different Email]
- Result: ✅ PASS / ❌ FAIL

### Test 4: Independent Navigation
- Tab 1 navigation: ✅ Smooth
- Tab 2 navigation: ✅ Smooth
- Tab 3 navigation: ✅ Smooth
- Result: ✅ PASS / ❌ FAIL

### Test 5: HTTP Status Codes
- 200 OK responses: ✅ Correct
- 409 Conflict responses: ✅ Correct
- Result: ✅ PASS / ❌ FAIL

### Test 6: Logout Isolation
- Other tabs after logout: ✅ Still active
- Result: ✅ PASS / ❌ FAIL

### Test 7: Simultaneous Calls
- All requests succeeded: ✅ Yes
- No data corruption: ✅ Yes
- Result: ✅ PASS / ❌ FAIL

### Test 8: ActivityLog
- All entries correct: ✅ Yes
- No data mixing: ✅ Yes
- Result: ✅ PASS / ❌ FAIL

## Overall Result
✅ ALL TESTS PASSED / ⚠️ SOME ISSUES / ❌ CRITICAL FAILURES

## Issues Found
(List any problems)

## Notes
(Additional observations)
```

---

## 🎓 What This Tests

✅ **SessionStorage isolation** - Each tab has its own storage  
✅ **Multi-user support** - 2+ users logged in simultaneously  
✅ **Data integrity** - No cross-user data leakage  
✅ **Concurrency control** - MVCC detects conflicts (409)  
✅ **API response codes** - Correct HTTP status codes  
✅ **Activity logging** - Proper user attribution  
✅ **Session independence** - Logout doesn't affect other tabs  
✅ **Performance** - No degradation with multiple sessions  

---

**Good luck! Your system is now ready for true multi-user testing! 🚀**
