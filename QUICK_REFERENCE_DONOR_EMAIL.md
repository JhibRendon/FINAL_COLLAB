# 🚀 Multi-User Email Retrieval - Quick Reference Guide

## For Developers: How to Use getDonorEmail()

### ✅ The Right Way (New Pattern)
```javascript
import { getDonorEmail } from "../utils/storageHelper.js";

// Get donor email - automatically handles multi-user support
const donorEmail = getDonorEmail();

if (donorEmail) {
  console.log("Current donor:", donorEmail);
}
```

### ❌ The Old Way (Don't Use)
```javascript
// ❌ BAD: Direct localStorage access
const donorEmail = localStorage.getItem("donorEmail");

// ❌ BAD: Complex fallback logic
let email = localStorage.getItem("donorEmail");
if (!email) {
  const user = JSON.parse(localStorage.getItem("user"));
  email = user?.email;
}

// ❌ BAD: Manual parsing errors
const donor = JSON.parse(localStorage.getItem("donorProfile"));
email = donor?.email;
```

---

## Storage Key Reference

### Multi-User Keys (Current)
| Key | Purpose | Example |
|-----|---------|---------|
| `currentDonorId` | Tracks active user | `"67890abc"` |
| `donor_${userId}` | Full user object | `donor_67890abc` |
| `token_${userId}` | Auth token | `token_67890abc` |

### Helper Functions Available
```javascript
import { 
  getDonorData,    // Get full donor object
  getDonorEmail,   // Get donor email
  getDonorToken    // Get donor token
} from "../utils/storageHelper.js";
```

---

## Common Use Cases

### 1. Display Current User's Email
```javascript
const DonorProfile = () => {
  const { getDonorEmail } = useStorageHelper();
  
  return <p>Email: {getDonorEmail()}</p>;
};
```

### 2. Fetch User-Specific Data
```javascript
const fetchMyDonations = async () => {
  const email = getDonorEmail();
  const response = await getAllDonations(email);
  return response;
};
```

### 3. Update User Profile
```javascript
const updateProfile = async (newData) => {
  const email = getDonorEmail();
  return await updateDonorProfile(email, newData);
};
```

### 4. In API Calls
```javascript
// In api/donorApi.js
export const someEndpoint = async () => {
  const email = getDonorEmail();
  const response = await axios.post("/endpoint", {
    email: email.toLowerCase()
  });
  return response.data;
};
```

---

## ⚠️ Troubleshooting

### Issue: getDonorEmail() returns null
**Causes:**
- User not logged in
- localStorage cleared
- Lost connection

**Solution:**
```javascript
const email = getDonorEmail();
if (!email) {
  console.warn("No donor logged in, redirecting to login...");
  navigate("/donor-login");
}
```

### Issue: Wrong email retrieved (multi-user)
**Cause:** `currentDonorId` not set properly

**Solution:**
```javascript
console.log("Current ID:", localStorage.getItem("currentDonorId"));
console.log("Multi-user email:", localStorage.getItem(`donor_${localStorage.getItem("currentDonorId")}`));
```

### Issue: Email changes after tab switch
**Expected Behavior:** This is correct! Each tab can have different user logged in.

**Verify:**
```javascript
// Tab A
localStorage.getItem("currentDonorId"); // "user1"

// Tab B  
localStorage.getItem("currentDonorId"); // "user2"

// Each tab will get different email from getDonorEmail() ✅
```

---

## 📋 Checklist: Adding New Email-Dependent Feature

- [ ] Import `getDonorEmail` from storageHelper
- [ ] Use `getDonorEmail()` instead of direct localStorage access
- [ ] Add null check: `if (!getDonorEmail()) handle_error()`
- [ ] Test with multiple users in different tabs
- [ ] Verify no direct localStorage.getItem("donorEmail") calls
- [ ] Check browser console for errors

---

## 🔄 Data Flow Diagram

```
User Action (e.g., "View My Donations")
         ↓
Page Component calls getDonorEmail()
         ↓
storageHelper checks:
  1. currentDonorId exists?
  2. donor_${currentDonorId} has email?
  3. getDonorData() works?
         ↓
Returns email string
         ↓
API call with email
         ↓
Backend returns user-specific data
         ↓
Display in UI
```

---

## 🎯 Best Practices

1. **Always use getDonorEmail()** - never direct localStorage
2. **Add null checks** - user might not be logged in
3. **Use lowercase email** - some backends require it: `getDonorEmail().toLowerCase()`
4. **Cache if needed** - but call fresh for each operation
5. **Test multi-user** - always test with 2 tabs logged in as different users

---

## 📚 Related Utilities

In the same `storageHelper.js`:
- `getDonorData()` - Full donor object
- `getDonorToken()` - Auth token
- `getAdminData()` / `getAdminEmail()` / `getAdminToken()` - Admin equivalents
- `getCurrentUserType()` - Get "donor", "admin", or "superadmin"

---

## ❓ Questions?

Check these files for implementation examples:
- `client/src/pages/Mydonations.jsx`
- `client/src/pages/DonorDashboard.jsx`
- `client/src/pages/DonorSettings.jsx`
- `client/src/api/donorApi.js`

All follow the same pattern! 🎉
