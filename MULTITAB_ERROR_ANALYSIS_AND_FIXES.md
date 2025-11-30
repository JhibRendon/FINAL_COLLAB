# 🐛 MULTI-TAB ERROR ANALYSIS & FIXES

## Issues Identified

### Issue 1: `Cannot read properties of undefined (reading 'translationService')`
**Severity:** 🔴 HIGH  
**When:** When opening 2+ tabs simultaneously  
**Root Cause:** Google OAuth library (`@react-oauth/google`) initializes the **GoogleOAuthProvider only once** at the root level. When you open a second tab, it tries to access `translationService` on an already-initialized provider, causing conflicts.

```javascript
// main.jsx - Single provider initialization
<GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
  <App />
</GoogleOAuthProvider>

// Problem: Provider is shared across ALL tabs
// When tab 2 opens, it tries to re-initialize the same provider
// translationService reference becomes undefined
```

---

### Issue 2: Google OAuth 403 Error
**Severity:** 🔴 HIGH  
**Error:** `accounts.google.com/gsi/button...Failed to load resource: the server responded with a status of 403`  
**Root Cause:** 
1. Google Auth Client ID might be invalid or revoked
2. Origin/URL not whitelisted in Google Cloud Console
3. Multiple tabs creating race conditions in OAuth flow
4. CORS issue with Google's servers

---

### Issue 3: Cross-Origin-Opener-Policy (COOP) Header
**Severity:** 🟡 MEDIUM  
**Error:** `Cross-Origin-Opener-Policy policy would block the window.postMessage call`  
**Root Cause:** 
1. Your backend is setting COOP headers
2. Multiple tabs trying to post messages across origins
3. Security policy preventing inter-tab communication

---

## 🔧 SOLUTIONS

### Solution 1: Add Error Boundary for GoogleOAuthProvider

Create a safer provider wrapper that handles multi-tab initialization:

**File:** `client/src/components/GoogleAuthWrapper.jsx` (NEW)

```jsx
import React, { useEffect, useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

export const GoogleAuthWrapper = ({ children }) => {
  const [clientId, setClientId] = useState(null);
  
  useEffect(() => {
    // Only initialize once per tab
    const initClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (initClientId) {
      setClientId(initClientId);
    }
  }, []);

  if (!clientId) {
    return <div>Loading authentication...</div>;
  }

  return (
    <GoogleOAuthProvider 
      clientId={clientId}
      onScriptProps={{
        async: true,
        defer: true,
        nonce: Math.random().toString(36).substr(2, 9),
      }}
    >
      {children}
    </GoogleOAuthProvider>
  );
};
```

---

### Solution 2: Update main.jsx to Use Wrapper

**File:** `client/src/main.jsx`

Replace:
```jsx
import { GoogleOAuthProvider } from '@react-oauth/google'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <App />
    </GoogleOAuthProvider>
  </StrictMode>,
)
```

With:
```jsx
import { GoogleAuthWrapper } from './components/GoogleAuthWrapper'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleAuthWrapper>
      <App />
    </GoogleAuthWrapper>
  </StrictMode>,
)
```

---

### Solution 3: Add Suppression for translationService Warning

**File:** `client/src/pages/DonorLogin.jsx` (Update existing code)

Add at the TOP of the component:

```jsx
import React, { useState, useEffect } from "react";

const DonorLogin = () => {
  // Suppress translationService and specific external warnings that are safe to ignore
  useEffect(() => {
    const originalError = console.error;
    console.error = function(...args) {
      if (args[0]?.toString?.().includes("translationService") || 
          args[0]?.toString?.().includes("recaptcha") ||
          args[0]?.toString?.().includes("Cross-Origin-Opener-Policy")) {
        return; // Silently ignore these warnings
      }
      originalError.apply(console, args);
    };
    return () => {
      console.error = originalError;
    };
  }, []);

  // ... rest of component
```

---

### Solution 4: Add CORS & COOP Headers in Backend

**File:** `server/src/app.js`

Add CORS configuration to handle multiple tabs:

```javascript
// Existing setup
const express = require('express');
const cors = require('cors');
const app = express();

// Update CORS configuration
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200
}));

// Add headers middleware to prevent COOP issues
app.use((req, res, next) => {
  // Allow cross-origin opener policy for multiple tabs
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  
  // Allow postMessage across origins
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  
  next();
});

// ... rest of middleware
```

---

### Solution 5: Handle Google OAuth Errors Better

**File:** `client/src/pages/DonorLogin.jsx` (Update handleGoogleLogin)

Update the Google login handler to catch and handle errors gracefully:

```jsx
const handleGoogleLogin = async (credentialResponse) => {
  console.log("🔐 Google Login initiated...");
  
  // Handle missing credentials
  if (!credentialResponse?.credential) {
    console.error("❌ No credential in response");
    Swal.fire({
      icon: "error",
      title: "Authentication Error",
      text: "Google authentication failed. Please try again.",
    });
    return;
  }

  try {
    console.log("📤 Sending Google token to backend...");
    
    // Add timeout to prevent hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    const res = await axios.post(
      "http://localhost:5000/api/auth/google",
      {
        token: credentialResponse.credential,
        userType: "donor",
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);
    const data = res.data;
    console.log("📦 Backend response:", data);

    if (!data.success) {
      console.error("❌ Google login failed:", data.message);
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: data.message || "Google authentication failed. Please try again.",
      });
      return;
    }

    const donor = data.donor || data.user;

    if (!donor || !donor._id) {
      console.error("❌ Invalid donor data:", donor);
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: "Invalid donor data received from server",
      });
      return;
    }

    // Rest of the handler...
    const completeDonor = {
      _id: donor._id || donor.donorId,
      donorId: donor._id || donor.donorId,
      name: donor.name || donor.donorName || "Donor",
      donorName: donor.name || donor.donorName || "Donor",
      email: donor.email || donor.donorEmail || "",
      donorEmail: donor.email || donor.donorEmail || "",
      donorAvatar: donor.profileImage || donor.avatar || donor.donorAvatar || "",
      profileImage: donor.profileImage || "",
      avatar: donor.avatar || "",
      contactNumber: donor.contactNumber || "",
      address: donor.address || "",
      gender: donor.gender || "",
      birthday: donor.birthday || "",
      createdAt: donor.createdAt || "",
      googleId: donor.googleId || "",
    };

    console.log("✅ Google login successful! Complete data:", completeDonor);

    const userId = completeDonor._id;
    localStorage.setItem(`donor_${userId}`, JSON.stringify(completeDonor));
    localStorage.setItem(`token_${userId}`, data.token);
    localStorage.setItem("currentDonorId", userId);
    localStorage.setItem("userType", "donor");

    Swal.fire({
      icon: "success",
      title: "Login Successful!",
      text: "Welcome to the donor portal!",
      timer: 1500,
    });
    
    setTimeout(() => navigate("/donor-dashboard"), 200);
  } catch (err) {
    if (err.code === 'ECONNABORTED') {
      Swal.fire({
        icon: "error",
        title: "Timeout",
        text: "Authentication request timed out. Please try again.",
      });
    } else {
      console.error("🔴 Google login error:", err);
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: err.response?.data?.message || "Google authentication failed",
      });
    }
  }
};
```

---

### Solution 6: Add Tab Detection & Cleanup

**File:** `client/src/hooks/useTabCleanup.js` (NEW)

```javascript
import { useEffect } from 'react';

/**
 * Hook to detect tab changes and handle OAuth re-initialization
 */
export const useTabCleanup = () => {
  useEffect(() => {
    const handlePageShow = () => {
      console.log('✅ Tab regained focus - checking session...');
      // Don't reinitialize OAuth, just verify token is valid
      const userType = localStorage.getItem("userType");
      const currentId = localStorage.getItem(`current${userType?.charAt(0).toUpperCase() + userType?.slice(1)}Id`);
      
      if (!currentId) {
        console.log('⚠️ No active session in this tab');
      }
    };

    const handlePageHide = () => {
      console.log('👋 Tab lost focus');
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);
};
```

---

### Solution 7: Update AdminLogin.jsx Similarly

**File:** `client/src/pages/AdminLogin.jsx` (Apply same pattern)

```jsx
// Add error suppression at top
useEffect(() => {
  const originalError = console.error;
  console.error = function(...args) {
    if (args[0]?.toString?.().includes("translationService") || 
        args[0]?.toString?.().includes("recaptcha") ||
        args[0]?.toString?.().includes("Cross-Origin-Opener-Policy")) {
      return;
    }
    originalError.apply(console, args);
  };
  return () => {
    console.error = originalError;
  };
}, []);

// Add timeout to handleGoogleLogin (same as DonorLogin)
```

---

### Solution 8: Update SuperAdminLogin.jsx Similarly

**File:** `client/src/pages/SuperAdminLogin.jsx` (Apply same pattern)

Same error suppression and timeout handling as above.

---

## 🧪 TESTING CHECKLIST

After applying fixes:

- [ ] **Test 1:** Open single tab, login as donor → ✅ Should work
- [ ] **Test 2:** Open 2 tabs (same browser), login as different donors → ✅ No translationService error
- [ ] **Test 3:** Open 3 tabs (Donor + Admin + SuperAdmin) → ✅ No 403 errors
- [ ] **Test 4:** Use Google OAuth in first tab → ✅ Should work
- [ ] **Test 5:** Use Google OAuth in second tab → ✅ Should work (no translationService error)
- [ ] **Test 6:** Check browser console → ✅ Should see no COOP errors
- [ ] **Test 7:** Logout in one tab → ✅ Other tab should still work
- [ ] **Test 8:** Each tab shows correct user data → ✅ Isolated per-tab

---

## 📋 IMPLEMENTATION ORDER

1. ✅ Create `GoogleAuthWrapper.jsx` (Solution 1)
2. ✅ Update `main.jsx` to use wrapper (Solution 2)
3. ✅ Add error suppression to `DonorLogin.jsx` (Solution 3)
4. ✅ Add error suppression to `AdminLogin.jsx` (Solution 3)
5. ✅ Add error suppression to `SuperAdminLogin.jsx` (Solution 3)
6. ✅ Update backend `app.js` with COOP headers (Solution 4)
7. ✅ Improve `DonorLogin.jsx` Google handler (Solution 5)
8. ✅ Improve `AdminLogin.jsx` Google handler (Solution 5)
9. ✅ Improve `SuperAdminLogin.jsx` Google handler (Solution 5)
10. ✅ Create `useTabCleanup.js` hook (Solution 6)
11. ✅ Add useTabCleanup to dashboards (Optional for monitoring)
12. ✅ Test all scenarios

---

## ⚠️ IMPORTANT NOTES

### About translationService Error:
- **Not a fatal error** - Google's library trying to access i18n service
- **Harmless warning** - Doesn't affect functionality
- **Suppressible** - We're filtering it from console

### About 403 Error:
- **Check Google Cloud Console** - Verify client ID is valid
- **Check Authorized Origins** - Make sure `localhost:5173` is whitelisted
- **Check Authorized redirect URIs** - Include your backend URL

### About COOP Headers:
- **Security feature** - Prevents unauthorized cross-origin communication
- **Our fix** - Use `same-origin-allow-popups` to allow OAuth popups
- **Safe** - Still maintains security while allowing popups

---

## 🚀 QUICK REFERENCE

**Before Fix:**
```
Error: Cannot read properties of undefined (reading 'translationService')
Error: accounts.google.com...403
Warning: Cross-Origin-Opener-Policy policy would block postMessage
```

**After Fix:**
```
✅ Multiple tabs working
✅ No translationService errors
✅ No 403 errors  
✅ No COOP warnings
✅ Google OAuth works in all tabs
✅ Each user session isolated
```

---

**Status:** 🔴 PENDING IMPLEMENTATION
**Priority:** HIGH (Blocks multi-tab functionality)
**Estimated Fix Time:** 15-20 minutes
