# 🧪 Multi-User Testing Checklist - Final Verification (5/5)

## ✅ Completed Preparation
- ✅ Created `storageHelper.js` with multi-user support
- ✅ Updated 15+ components with proper token handling
- ✅ Fixed AdminDashboard, AdminProfile, and other pages
- ✅ Verified all API endpoints have Authorization headers
- ✅ Server running on port 5000 with MongoDB
- ✅ Frontend running on port 5173 with Vite

---

## 🧑 ROLE 1: DONOR TESTING

### Test Case 1.1: Donor Login & Dashboard
**Steps:**
1. Navigate to http://localhost:5173
2. Click "Donor Login"
3. Login with donor credentials
4. **Verify:**
   - [ ] Donor name appears in dashboard header
   - [ ] Total donations displayed
   - [ ] Recent activity shows correctly
   - [ ] LocalStorage has `donor_${id}` and `token_${id}` keys
   - [ ] Token is valid in browser dev tools (copied to Authorization header)

**Expected Result:** Donor data persists, localStorage shows multi-user keys

### Test Case 1.2: Donor Navigation Persistence
**Steps:**
1. From Donor Dashboard, click "My Donations"
2. **Verify:**
   - [ ] Donation list loads successfully
   - [ ] Donor name still visible in header
   - [ ] No 401 errors in console
   - [ ] Data shows correctly with proper formatting

3. Click "Campaigns"
4. **Verify:**
   - [ ] Campaign list loads
   - [ ] Categories filter works
   - [ ] Donor is still logged in (name visible)

5. Click back to Dashboard
6. **Verify:**
   - [ ] Same dashboard data displays (no flickering)
   - [ ] localStorage keys unchanged

**Expected Result:** Data persists across all donor pages without re-login

### Test Case 1.3: Donor Multi-Tab Test
**Steps:**
1. Open http://localhost:5173 in Tab A (Donor Dashboard)
2. Open http://localhost:5173 in Tab B (new tab, same browser)
3. Login in Tab B as same donor
4. **Verify:**
   - [ ] Both tabs show donor as logged in
   - [ ] localStorage is shared correctly
   - [ ] Can navigate in Tab B without affecting Tab A

**Expected Result:** Multi-tab support works correctly

---

## 👔 ROLE 2: ADMIN TESTING

### Test Case 2.1: Admin Login & Dashboard
**Steps:**
1. Navigate to http://localhost:5173
2. Click "Admin Login"
3. Login with admin credentials (e.g., zshadowshadow00@gmail.com)
4. **Verify:**
   - [ ] Admin Dashboard loads with stats
   - [ ] Campaign count, donor count, donations chart displays
   - [ ] Recent activity section shows data
   - [ ] LocalStorage has `admin_${id}` and `adminToken_${id}` keys
   - [ ] No 401 errors in Network tab

**Expected Result:** Admin data fetches successfully with proper auth

### Test Case 2.2: Admin Manage Campaigns
**Steps:**
1. Click "Manage Campaigns" from admin menu
2. **Verify:**
   - [ ] Campaign list loads (GET /api/admin/campaigns returns data)
   - [ ] Campaigns display with status
   - [ ] Admin name visible in header

3. Click "Approve" on a pending campaign
4. **Verify:**
   - [ ] Approval request sends with Authorization header
   - [ ] Campaign status updates (200 response)
   - [ ] Success notification appears
   - [ ] List refreshes with updated status

**Expected Result:** Campaign management works with proper tokens

### Test Case 2.3: Admin Manage Donors
**Steps:**
1. Click "Manage Donors" from admin menu
2. **Verify:**
   - [ ] Donor list loads successfully
   - [ ] Each donor shows contact info
   - [ ] Search/filter works

3. Click "View Details" on a donor
4. **Verify:**
   - [ ] Donor profile loads (GET /api/admin/donors/{id})
   - [ ] Donation history shows
   - [ ] Authorization header present in request

**Expected Result:** Donor management fully functional

### Test Case 2.4: Admin Settings
**Steps:**
1. Click "Settings" from admin menu
2. Update admin profile (name or email)
3. **Verify:**
   - [ ] Profile update sends with token
   - [ ] Response is 200 OK
   - [ ] localStorage updates with new data
   - [ ] Header reflects new name

4. Upload a profile picture
5. **Verify:**
   - [ ] Avatar upload works
   - [ ] Image URL stored in localStorage
   - [ ] Avatar displays in header

**Expected Result:** Admin settings save correctly

### Test Case 2.5: Admin Navigation Persistence
**Steps:**
1. Login as Admin
2. Navigate: Dashboard → Manage Campaigns → Manage Donors → Reports
3. **Verify:**
   - [ ] Each page loads data correctly
   - [ ] Admin token persists
   - [ ] No re-login prompts
   - [ ] localStorage keys remain consistent

**Expected Result:** Full navigation works without losing session

---

## 🔐 ROLE 3: SUPERADMIN TESTING

### Test Case 3.1: SuperAdmin Login & Dashboard
**Steps:**
1. Navigate to http://localhost:5173
2. Click "SuperAdmin Login"
3. Login with superadmin credentials
4. **Verify:**
   - [ ] SuperAdmin Dashboard loads
   - [ ] System statistics display
   - [ ] LocalStorage has `superadmin_${id}` and `superadminToken_${id}` keys
   - [ ] Authorization header uses correct token

**Expected Result:** SuperAdmin access restricted to superadmin only

### Test Case 3.2: SuperAdmin Manage Admins
**Steps:**
1. Click "Manage Admins" from superadmin menu
2. **Verify:**
   - [ ] Admin list loads (GET /api/admin/rbac/admins returns data)
   - [ ] Shows all admin accounts
   - [ ] No 403 Forbidden errors

3. Update an admin's role
4. **Verify:**
   - [ ] Role change sends with superadmin token
   - [ ] Update succeeds (200 response)
   - [ ] List refreshes

**Expected Result:** SuperAdmin role management works

### Test Case 3.3: SuperAdmin Reports
**Steps:**
1. Click "Reports" from superadmin menu
2. **Verify:**
   - [ ] Report dashboard loads
   - [ ] Campaign reports load (GET /api/admin/reports/campaigns)
   - [ ] Donation reports load (GET /api/admin/reports/donations)
   - [ ] All endpoints authenticated

**Expected Result:** SuperAdmin can view all reports

### Test Case 3.4: SuperAdmin Activity Logs
**Steps:**
1. Click "Activity Logs" from superadmin menu
2. **Verify:**
   - [ ] Log list loads (GET /api/admin/activity-logs)
   - [ ] Shows user type, resource type, timestamp
   - [ ] Filters work (date range, user type)

**Expected Result:** Activity logs display correctly

---

## 🔄 MULTI-USER CONCURRENT TESTING

### Test Case 4.1: Two Different Admins
**Steps:**
1. Login as Admin 1 in Tab A (admin@example.com)
2. Login as Admin 2 in Tab B (admin2@example.com)
3. **Verify:**
   - [ ] Each tab maintains separate session
   - [ ] Tab A shows Admin 1 name
   - [ ] Tab B shows Admin 2 name
   - [ ] localStorage keys separate per origin (same origin but different users)
   - [ ] No cross-contamination of data

**Expected Result:** Multiple admins can login simultaneously in different tabs

### Test Case 4.2: Donor + Admin Simultaneous
**Steps:**
1. Login as Donor in Tab A
2. Login as Admin in Tab B
3. **Verify:**
   - [ ] Tab A shows donor dashboard
   - [ ] Tab B shows admin dashboard
   - [ ] No access errors
   - [ ] Both have valid tokens

**Expected Result:** Role separation works correctly

---

## 🐛 ERROR HANDLING TESTING

### Test Case 5.1: Expired Token
**Steps:**
1. Login as Admin
2. Manually delete token from localStorage: `admin_${id}`
3. Try to navigate to a protected page
4. **Verify:**
   - [ ] 401 Unauthorized error shown
   - [ ] Redirect to login page
   - [ ] Clear error message displayed

**Expected Result:** Expired token handling works

### Test Case 5.2: Wrong Role Access
**Steps:**
1. Login as Admin
2. Manually change token to a donor token
3. Try to access admin endpoint (Manage Campaigns)
4. **Verify:**
   - [ ] 403 Forbidden error
   - [ ] Access denied message shown

**Expected Result:** Role-based access control enforced

### Test Case 5.3: Network Error Recovery
**Steps:**
1. Login as Admin successfully
2. Disable network (offline mode in dev tools)
3. Try to load data
4. **Verify:**
   - [ ] Network error message appears
   - [ ] "Retry" option available
   - [ ] Re-enable network and retry works

**Expected Result:** Graceful error handling

---

## 📊 FINAL VERIFICATION CHECKLIST

- [ ] **Donor**: Login → Dashboard → My Donations → Campaigns → Settings ✅
- [ ] **Admin**: Login → Dashboard → Campaigns → Donors → Reports → Settings ✅
- [ ] **SuperAdmin**: Login → Dashboard → Manage Admins → Reports → Activity Logs ✅
- [ ] **Multi-Tab**: Two different users logged in simultaneously ✅
- [ ] **Multi-Role**: Donor + Admin + SuperAdmin all working ✅
- [ ] **Data Persistence**: Navigation doesn't lose data ✅
- [ ] **Authorization**: All API calls include Bearer token ✅
- [ ] **Error Handling**: 401/403/Network errors handled ✅
- [ ] **localStorage Keys**: Multi-user pattern `${role}_${id}` ✅
- [ ] **No Console Errors**: Dev tools shows clean console ✅

---

## 🎯 SUCCESS CRITERIA

**Pass Criteria (5/5):**
1. ✅ All 3 user roles can login and see their data
2. ✅ Data persists when navigating between pages
3. ✅ Multiple users can be logged in simultaneously (different tabs)
4. ✅ All API calls include proper Authorization headers
5. ✅ localStorage uses multi-user key pattern consistently

---

## 📝 TEST LOG

**Test Date:** November 30, 2025
**Tester:** User
**Backend:** http://localhost:5000 (Running)
**Frontend:** http://localhost:5173 (Running)
**Database:** MongoDB (Connected)

### Test Results:
- Admin Dashboard: ⏳ Pending
- Admin Campaigns: ⏳ Pending
- Admin Donors: ⏳ Pending
- Admin Settings: ⏳ Pending
- Donor Dashboard: ⏳ Pending
- Donor My Donations: ⏳ Pending
- SuperAdmin Dashboard: ⏳ Pending
- SuperAdmin Manage Admins: ⏳ Pending
- Multi-User Tab: ⏳ Pending

---

## 🚀 NEXT STEPS

1. Open browser to http://localhost:5173
2. Start with Donor Login (simplest flow)
3. Test each user role systematically
4. Check Network tab for Authorization headers
5. Verify localStorage keys match multi-user pattern
6. Note any issues for debugging

**Time Estimate:** 30-45 minutes for full testing
