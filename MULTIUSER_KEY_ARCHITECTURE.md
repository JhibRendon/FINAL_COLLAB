# 🔗 Multi-User Key Architecture - Complete Explanation

## Short Answer
**YES - They are connected, but it's ONE-WAY:**

```
Browser localStorage (Frontend)
        ↓
   Multi-user keys: admin_${id}, adminToken_${id}
        ↓ (sent in HTTP request)
   Backend API (Database)
        
Backend Database
        ↓ (fetches user from DB)
   Sends response back
        ↓
   Frontend receives data
        ↓
   Browser localStorage (updated)
```

---

## Full Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    BROWSER (Frontend)                           │
│                                                                 │
│  localStorage Keys (After Login):                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ admin_6922c31cb369e8efbf1f2bdc: {                        │  │
│  │   name: "Admin User",                                    │  │
│  │   email: "admin@example.com",                            │  │
│  │   _id: "6922c31cb369e8efbf1f2bdc",                       │  │
│  │   ... (user data from database)                          │  │
│  │ }                                                        │  │
│  │                                                          │  │
│  │ adminToken_6922c31cb369e8efbf1f2bdc: "eyJhbGc..."       │  │
│  │                                                          │  │
│  │ currentAdminId: "6922c31cb369e8efbf1f2bdc"              │  │
│  └──────────────────────────────────────────────────────────┘  │
│                          ↑                                      │
│                          │                                      │
│           Step 1: Storage Helper retrieves                     │
│           const adminData = getAdminData()                     │
│           const token = getAdminToken()                        │
│                          │                                      │
│           Step 2: Uses token in HTTP Request                   │
│           axios.get("/api/admin/campaigns", {                  │
│             headers: { Authorization: `Bearer ${token}` }      │
│           })                                                   │
│                          │                                      │
└──────────────────────────┼──────────────────────────────────────┘
                           │
                    HTTP Request (Network)
                  Authorization: Bearer eyJhbGc...
                           │
┌──────────────────────────┼──────────────────────────────────────┐
│                          ↓                                      │
│              BACKEND (Node.js + Express)                       │
│                                                                │
│  Step 3: Backend receives request                             │
│  Headers: { Authorization: "Bearer eyJhbGc..." }              │
│                          │                                     │
│           Step 4: JWT Middleware verifies token               │
│           const decoded = jwt.verify(token, JWT_SECRET)       │
│           Result: { id: "6922c31cb369e8efbf1f2bdc", ... }     │
│                          │                                     │
│           Step 5: Middleware sets req.admin                   │
│           req.admin = await Admin.findById(decoded.id)        │
│                          │                                     │
│           Step 6: Route handler executes                      │
│           GET /api/admin/campaigns                            │
│           Uses req.admin._id to filter data                   │
│                          │                                     │
│  MongoDB DATABASE                                             │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ Admin Collection:                                        │ │
│  │ {                                                        │ │
│  │   _id: "6922c31cb369e8efbf1f2bdc",                      │ │
│  │   name: "Admin User",                                   │ │
│  │   email: "admin@example.com",                           │ │
│  │   role: "Admin",                                        │ │
│  │   permissions: [...]                                   │ │
│  │ }                                                        │ │
│  │                                                         │ │
│  │ Campaign Collection:                                    │ │
│  │ {                                                        │ │
│  │   _id: "campaign123",                                   │ │
│  │   title: "Food Drive",                                  │ │
│  │   createdBy: "6922c31cb369e8efbf1f2bdc",               │ │
│  │   approvedBy: "6922c31cb369e8efbf1f2bdc",              │ │
│  │   ...                                                   │ │
│  │ }                                                        │ │
│  └──────────────────────────────────────────────────────────┘ │
│                          │                                     │
│           Step 7: Query database                              │
│           Campaigns.find({                                    │
│             $or: [                                            │
│               { createdBy: req.admin._id },                   │
│               { approvedBy: req.admin._id }                   │
│             ]                                                 │
│           })                                                  │
│                          │                                     │
│           Step 8: Send response                               │
│           res.json({                                          │
│             success: true,                                    │
│             campaigns: [...]                                  │
│           })                                                  │
└──────────────────────────┼──────────────────────────────────────┘
                           │
                    HTTP Response (Network)
                Status: 200 OK
                Body: { success: true, campaigns: [...] }
                           │
┌──────────────────────────┼──────────────────────────────────────┐
│                          ↓                                      │
│                    BROWSER (Frontend)                          │
│                                                                │
│           Step 9: Response received by component              │
│           .then(response => {                                 │
│             setCampaigns(response.data.campaigns)             │
│             return response.data                              │
│           })                                                  │
│                          │                                     │
│           Step 10: OPTIONAL - Update localStorage             │
│           if (response.data.campaigns) {                      │
│             const currentAdminId = localStorage               │
│               .getItem("currentAdminId")                      │
│             localStorage.setItem(                             │
│               `campaigns_${currentAdminId}`,                  │
│               JSON.stringify(response.data.campaigns)         │
│             )                                                 │
│           }                                                   │
│                          │                                     │
│           Step 11: Component renders data                     │
│           const campaigns = response.data.campaigns           │
│           return (                                            │
│             <div>                                             │
│               {campaigns.map(c => <CampaignCard {...c} />)}   │
│             </div>                                            │
│           )                                                   │
│                          │                                     │
│           ✅ DATA DISPLAYS ON PAGE                            │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

---

## How It All Works Together

### 1️⃣ LOGIN FLOW (Creates Multi-User Keys)

```javascript
// Login page sends credentials
POST /api/manual-auth/login
Body: { email: "admin@example.com", password: "..." }

// Backend response:
{
  success: true,
  admin: {
    _id: "6922c31cb369e8efbf1f2bdc",  // ← Unique ID from MongoDB
    name: "Admin User",
    email: "admin@example.com",
    role: "Admin",
    permissions: [...]
  },
  token: "eyJhbGciOiJIUzI1NiIs..."    // ← JWT token for auth
}

// Frontend (login page) stores in localStorage:
localStorage.setItem("currentAdminId", "6922c31cb369e8efbf1f2bdc")
localStorage.setItem("admin_6922c31cb369e8efbf1f2bdc", JSON.stringify(admin))
localStorage.setItem("adminToken_6922c31cb369e8efbf1f2bdc", token)
```

### 2️⃣ DATA FETCH FLOW (Uses Multi-User Keys)

```javascript
// Component mounts
useEffect(() => {
  fetchCampaigns();
}, []);

// Step 1: Get admin data from storage helper
const getAdminData = () => {
  const currentAdminId = localStorage.getItem("currentAdminId")  // "6922c31cb369e8efbf1f2bdc"
  const adminData = localStorage.getItem(`admin_${currentAdminId}`)
  return JSON.parse(adminData)
}

// Step 2: Get token from storage helper
const getAdminToken = () => {
  const currentAdminId = localStorage.getItem("currentAdminId")
  return localStorage.getItem(`adminToken_${currentAdminId}`)
}

// Step 3: Make API request
const fetchCampaigns = async () => {
  const token = getAdminToken()  // "eyJhbGc..."
  
  const response = await axios.get(
    "http://localhost:5000/api/admin/campaigns",
    {
      headers: {
        Authorization: `Bearer ${token}`  // ← Token sent here
      }
    }
  )
  
  // Step 4: Backend receives request
  // JWT middleware verifies token and extracts admin ID: "6922c31cb369e8efbf1f2bdc"
  // req.admin._id = "6922c31cb369e8efbf1f2bdc"
  
  // Step 5: Backend queries database
  // Find campaigns where createdBy or approvedBy = "6922c31cb369e8efbf1f2bdc"
  
  // Step 6: Backend returns filtered data
  // response.data = {
  //   success: true,
  //   campaigns: [
  //     {
  //       _id: "campaign123",
  //       title: "Food Drive",
  //       createdBy: "6922c31cb369e8efbf1f2bdc",  // ← This admin created it
  //       status: "Pending"
  //     },
  //     ...
  //   ]
  // }
  
  // Step 7: Frontend displays data
  setCampaigns(response.data.campaigns)
}
```

---

## Key Connections

### ✅ localStorage KEY ↔ Backend Database ID
```
Frontend Storage Key          Backend Database Reference
─────────────────────────────────────────────────────────
admin_6922c31cb369e8efbf1f2bdc  ← Same ID used to query MongoDB Admin collection
token_6922c31cb369e8efbf1f2bdc  ← JWT encodes same ID for authentication
currentAdminId                ← Used to construct the above keys
```

### ✅ Token ↔ Authentication
```
localStorage                    Backend Verification
─────────────────────────────────────────────────────
adminToken_${id}                JWT Middleware
     ↓                               ↓
"eyJhbGc..."     ────HTTP────→  jwt.verify(token)
                                     ↓
                            Extracts: { id: "6922c31cb369e8efbf1f2bdc" }
                                     ↓
                            Queries: Admin.findById(id)
```

### ✅ Admin Data ↔ Database
```
localStorage                    MongoDB Database
──────────────────────────────────────────────
admin_${id}:                    Admin Collection
{                               {
  _id: "6922...",              _id: "6922...",
  name: "Admin",               name: "Admin",
  email: "...",                email: "...",
  role: "Admin",               role: "Admin",
  ...                          ...
}                               }
```

---

## Data Flow Summary

```
1. USER LOGS IN
   ↓
2. Backend validates credentials + returns token + admin data
   ↓
3. Frontend stores in multi-user localStorage keys:
   - admin_${id} = admin data from database
   - adminToken_${id} = JWT token for auth
   - currentAdminId = the ${id}
   ↓
4. Component calls getAdminData() and getAdminToken()
   ↓
5. Storage helper retrieves from correct multi-user keys
   ↓
6. Component makes API request with token in Authorization header
   ↓
7. Backend JWT middleware verifies token + extracts admin ID
   ↓
8. Backend queries database using admin ID from token
   ↓
9. Backend returns filtered data (only campaigns for this admin)
   ↓
10. Frontend receives data and displays it
```

---

## Is It Connected?

### YES - In This Way:

| Layer | Connected To | How |
|-------|--------------|-----|
| **localStorage keys** | Admin ID from DB | Key suffix is the admin's MongoDB ID |
| **Token** | Admin ID from DB | JWT payload contains admin's MongoDB ID |
| **API requests** | Database queries | Token identifies which admin → backend filters by admin ID |
| **Sidebar avatar** | Admin data in localStorage | `getAdminData()` retrieves from localStorage → displays immediately |
| **Data persistence** | localStorage + Database | Data from DB stored in localStorage → used across components |

### NOT Connected In This Way:

| ❌ NOT THIS | Why Not |
|-----------|---------|
| localStorage keys directly in database | localStorage is BROWSER ONLY, database never reads it |
| localStorage synced across devices | Each device has its own localStorage |
| Multi-user keys shared between tabs/browsers | They're session-specific, isolated per browser |

---

## Multi-Tab Behavior

### Same Browser, Different Tabs:

```
TAB 1 (Admin A)                TAB 2 (Admin B)
────────────────────────────────────────────────────
localStorage:                  localStorage:
- currentAdminId: "admin_A"    - currentAdminId: "admin_B"
- admin_admin_A: {...}         - admin_admin_B: {...}
- token_admin_A: "jwt_a"       - token_admin_B: "jwt_b"

         ↓ Both tabs make API calls with different tokens

Backend (MongoDB)
──────────────────
Admin A: Sees campaigns for Admin A only
Admin B: Sees campaigns for Admin B only

Result: ✅ Data isolated correctly per tab
```

### Different Browser/Device:

```
Laptop (Admin A)               Phone (Admin A)
─────────────────────────────────────────────
localStorage:                  localStorage:
- admin_admin_A: {...}         - EMPTY (different device)
- token_admin_A: "jwt_a"       - EMPTY

Result: ❌ Phone needs to login separately to get data in its localStorage
Result: ✅ But can make API calls with same token via different means
```

---

## Summary

```
┌─────────────────────────────────────────────────────────┐
│ Multi-User Keys ARE Connected:                         │
├─────────────────────────────────────────────────────────┤
│ ✅ To MongoDB ID: Key suffix = admin._id from database │
│ ✅ To JWT Token: Token contains same admin ID           │
│ ✅ To API requests: Token identifies admin → filters DB │
│ ✅ To data fetching: Token proves user identity        │
│ ✅ To other browsers: NO (each has own localStorage)   │
│ ✅ To other tabs: Partially (same localStorage access) │
└─────────────────────────────────────────────────────────┘

Result: Data is correctly:
  ✓ Isolated per admin
  ✓ Isolated per device
  ✓ Fetched from database
  ✓ Displayed in UI
  ✓ Persisted for quick access
```
