# Donor Endpoints - Comparison Table

## Your Current Donor Endpoints vs. Requested Endpoints

| Requested Endpoint | Your Current Endpoint | Status | Method | Implementation |
|-------------------|----------------------|--------|--------|-----------------|
| `/api/donor/profile/:id` | `/api/donor/profile/:id` | ✅ **EXISTS** | GET | Get donor profile by ID |
| `/api/donor/profile` | ❌ Not found | ❌ **MISSING** | GET/PUT | Get/Update donor profile (without ID) |
| `/api/donor/change-password` | `/api/donor/change-password` | ✅ **EXISTS** | PUT | Change donor password |
| `/api/donor/explore` | `/api/donor/explore` | ✅ **EXISTS** | GET | Browse available campaigns |
| `/api/donor/campaigns/:id` | `/api/donor/campaigns/:id` | ✅ **EXISTS** | GET | Get single campaign by ID |
| `/api/donor/d` | ❌ Not found | ❌ **MISSING** | ? | Unknown purpose - appears incomplete |

---

## Summary

### ✅ **What You HAVE (4 out of 6):**

1. **GET `/api/donor/profile/:id`** - Get donor profile by donor ID
   ```javascript
   // Returns: { success: true, donor: { _id, donorId, donorName, donorEmail, ... } }
   ```

2. **PUT `/api/donor/change-password`** - Change donor password
   ```javascript
   // Body: { email, currentPassword, newPassword }
   // Returns: { success: true, message: "Password changed successfully" }
   ```

3. **GET `/api/donor/explore`** - Explore all approved campaigns
   ```javascript
   // Query param: ?donorEmail=email@example.com (optional - to exclude already donated campaigns)
   // Returns: [ { campaigns array } ]
   ```

4. **GET `/api/donor/campaigns/:id`** - Get single campaign details
   ```javascript
   // Returns: { campaign object with all details }
   ```

---

### ❌ **What You're MISSING (2):**

#### 1. **GET/PUT `/api/donor/profile`** (without ID)
   - **Purpose:** Get current logged-in donor's profile or update it
   - **Current workaround:** You have `/api/donor/profile/:id` which requires passing the ID
   - **Should be:** GET/PUT `/api/donor/profile` with JWT token in header (auto-identifies user)

#### 2. **GET/POST `/api/donor/d`** (unclear)
   - **Status:** Not in your code
   - **Question:** What is this endpoint supposed to do? 
   - **Possible purposes:** Dashboard data? Donor details? Please clarify

---

## Recommendations

### Option 1: Add `/api/donor/profile` (Protected Route)
```javascript
// GET /api/donor/profile - Get current user's profile (using JWT)
router.get("/profile", authMiddleware, async (req, res) => {
  // Extract donor ID from JWT token
  const donorId = req.user.id;
  
  const donor = await Donor.findById(donorId);
  res.json({ success: true, donor });
});

// PUT /api/donor/profile - Update current user's profile
router.put("/profile", authMiddleware, async (req, res) => {
  // Extract donor ID from JWT token
  const donorId = req.user.id;
  
  const { name, email, contactNumber, address, gender, birthday, profileImage } = req.body;
  
  const donor = await Donor.findByIdAndUpdate(
    donorId, 
    { name, email, contactNumber, address, gender, birthday, profileImage },
    { new: true }
  );
  res.json({ success: true, donor });
});
```

### Option 2: Clarify `/api/donor/d`
- What should this endpoint do?
- What data should it return?
- Is it a typo or intentional abbreviation?

---

## Current Donor Endpoints Summary

### Existing Endpoints:

| Method | Endpoint | Purpose | Query/Body Parameters |
|--------|----------|---------|----------------------|
| **POST** | `/api/donor/register` | Register new donor | `{ name, email, password }` |
| **POST** | `/api/donor/login` | Login donor | `{ email, password }` |
| **GET** | `/api/donor/explore` | Get approved campaigns | `?donorEmail=email` (optional) |
| **GET** | `/api/donor/campaigns/:id` | Get campaign details | Campaign ID in URL |
| **POST** | `/api/donor/donations` | Submit donation | `{ driveId, type, amount, ... }` |
| **GET** | `/api/donor/donations/:donorEmail` | Get donor's donations | Donor email in URL |
| **PUT** | `/api/donor/profile` | Update donor profile | `{ name, contactNumber, ... }` |
| **GET** | `/api/donor/profile/:id` | Get donor profile | Donor ID in URL |
| **PUT** | `/api/donor/change-password` | Change password | `{ email, currentPassword, newPassword }` |

---

## Would You Like Me To:

1. **Add `/api/donor/profile` (protected)** - for authenticated users to access their own profile?
2. **Clarify what `/api/donor/d` should do** - and implement it?
3. **Both?**

Please let me know what `/api/donor/d` is supposed to do, and I can implement it for you!
