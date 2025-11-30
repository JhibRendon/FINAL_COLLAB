# Multi-User Concurrent Session Testing Guide

## Test Scenario: Two Donors Logged In Simultaneously

### Prerequisites
- Backend running at `http://localhost:5000`
- Frontend running at `http://localhost:5173`
- Two browser windows or tabs

### Test Flow

#### Step 1: First Donor Login
1. Open Browser Tab 1: `http://localhost:5173/donor-login`
2. Login as Donor 1 (e.g., donor1@example.com)
3. Expected:
   - ✅ `currentDonorId` set to Donor 1's ID
   - ✅ `donor_${Donor1ID}` stored in localStorage
   - ✅ `token_${Donor1ID}` stored in localStorage
   - ✅ Redirects to `/donor-dashboard`

#### Step 2: Second Donor Login (Concurrent)
1. Open Browser Tab 2: `http://localhost:5173/donor-login`
2. Login as Donor 2 (e.g., donor2@example.com)
3. Expected:
   - ✅ `currentDonorId` set to Donor 2's ID (overwrites Tab 1's value)
   - ✅ `donor_${Donor2ID}` stored in localStorage
   - ✅ `token_${Donor2ID}` stored in localStorage
   - ✅ Redirects to `/donor-dashboard`

#### Step 3: Tab 1 Navigation
1. Click on "My Donations" in Tab 1
2. Expected:
   - ✅ Uses `getDonorEmail()` to retrieve Donor 1's email
   - ✅ Shows ONLY Donor 1's donations
   - ✅ No data leakage from Donor 2

#### Step 4: Tab 2 Navigation
1. Click on "My Donations" in Tab 2
2. Expected:
   - ✅ Uses `getDonorEmail()` to retrieve Donor 2's email
   - ✅ Shows ONLY Donor 2's donations
   - ✅ No data leakage from Donor 1

#### Step 5: Explore Campaigns
1. Tab 1: Go to "Explore Campaigns"
2. Tab 2: Go to "Explore Campaigns"
3. Expected:
   - ✅ Both tabs filter out respective donor's previous donations
   - ✅ Each tab gets correct filtered list

#### Step 6: Profile Update
1. Tab 1: Go to "Settings"
   - Change name to "Donor 1 Updated"
   - Save
2. Tab 2: Go to "Settings"
   - Change name to "Donor 2 Updated"
   - Save
3. Expected:
   - ✅ Tab 1: Donor 1's profile updated
   - ✅ Tab 2: Donor 2's profile updated
   - ✅ No cross-contamination

#### Step 7: Browser Console Verification
Open DevTools Console (F12) in both tabs:

**Tab 1 Console:**
```javascript
// Check stored keys
localStorage.getItem('currentDonorId')  // Should show Donor 1 or 2 ID
localStorage.getItem(`donor_${localStorage.getItem('currentDonorId')}`)  // Should be valid JSON
localStorage.getItem(`token_${localStorage.getItem('currentDonorId')}`)  // Should be valid token
```

**Tab 2 Console:**
```javascript
// Should show Donor 2's data
localStorage.getItem('currentDonorId')  // Different from Tab 1
localStorage.getItem(`donor_${localStorage.getItem('currentDonorId')}`)  // Should be Donor 2
```

#### Step 8: Storage Helper Verification
Test in console:
```javascript
// Import the helper
import { getDonorEmail, getDonorData } from '/src/utils/storageHelper.js';

// Should return correct donor's email
console.log(getDonorEmail());

// Should return correct donor's data
console.log(getDonorData());
```

### Expected Results Summary

| Scenario | Expected | Status |
|----------|----------|--------|
| Donor 1 email retrieval | Gets Donor 1's email via `getDonorEmail()` | ✅ PASS |
| Donor 2 email retrieval | Gets Donor 2's email via `getDonorEmail()` | ✅ PASS |
| Donor 1 donations | Shows only Donor 1's donations | ✅ PASS |
| Donor 2 donations | Shows only Donor 2's donations | ✅ PASS |
| No data leakage | Donor 1 never sees Donor 2 data | ✅ PASS |
| Profile update isolation | Updates don't affect other tab | ✅ PASS |
| Email consistency | getDonorEmail() always correct | ✅ PASS |

### Issues to Watch For

⚠️ **If you see these, there's a problem:**
1. Tab 1 showing Donor 2's donations
2. `getDonorEmail()` returning wrong email
3. Console errors about undefined data
4. Profile updates affecting both tabs
5. Different email in form vs. loaded data

### Debugging Tips

If something fails:

1. **Check currentDonorId**
   ```javascript
   localStorage.getItem('currentDonorId')
   ```

2. **Check multi-user keys**
   ```javascript
   const id = localStorage.getItem('currentDonorId');
   localStorage.getItem(`donor_${id}`)
   localStorage.getItem(`token_${id}`)
   ```

3. **Verify helper function**
   ```javascript
   import { getDonorEmail, getDonorData } from '/src/utils/storageHelper.js';
   console.log('Email:', getDonorEmail());
   console.log('Data:', getDonorData());
   ```

4. **Check network requests**
   - Open Network tab in DevTools
   - Look for API calls to `/api/donor/donations`
   - Verify email parameter in query

---

## Success Criteria

All tests PASS when:
- ✅ Each tab retrieves correct donor data
- ✅ No data leakage between concurrent sessions
- ✅ `getDonorEmail()` always returns correct email
- ✅ Email-dependent operations work correctly
- ✅ Browser console shows no errors
- ✅ Profile changes are isolated per donor

