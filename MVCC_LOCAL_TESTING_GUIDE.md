# Local System Concurrency Testing Guide

## 🎯 Quick Start: Test MVCC on Your System (30 minutes)

You have **4 practical methods** to test concurrency without complex tools.

---

## ✅ Method 1: Two Browser Tabs (Easiest - 10 min)

### Setup
1. Start your server: `npm run server`
2. Start your client: `npm run client` (different terminal)
3. Open browser: `http://localhost:5173`

### Test Steps

**Step 1: Navigate to Admin Management**
```
Click: Admin Panel → Manage Admins → Edit an admin
```

**Step 2: Open Same Admin in Two Tabs**
```
Tab A: http://localhost:5173/admin/edit/[adminId]
Tab B: http://localhost:5173/admin/edit/[adminId]
```

**Step 3: Make Different Changes**
```
Tab A: Change name to "Alice" → Click Save
       (Should succeed, version 0→1)

Tab B: Change role to "SuperAdmin" → Click Save
       (Should get 409 error)
```

**Step 4: Verify Results**
```
✓ Tab A shows: "Admin updated successfully"
✓ Tab B shows: "Admin was modified by another user"
✓ Tab B auto-loads latest data from Tab A
✓ Tab B shows "Retry" button
✓ Tab B click "Retry" → Should succeed now
```

### Expected Outcome
- ✅ No silent data overwrites
- ✅ Version conflict detected
- ✅ User sees helpful message
- ✅ Both changes eventually applied

---

## ✅ Method 2: Curl Commands (Automated - 15 min)

### Terminal 1: Start Server
```bash
npm run server
```

### Terminal 2: Run Tests

**Step 1: Get an admin and note the version**
```bash
curl http://localhost:5000/api/admin/123 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Save the version number, e.g., `version: 2`**

**Step 2: Make first update (should succeed)**
```bash
curl -X PUT http://localhost:5000/api/admin/rbac/admins/123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Alice",
    "email": "alice@example.com",
    "role": "Admin",
    "version": 2
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "admin": {
    "version": 3  // Incremented!
  }
}
```

**Step 3: Make concurrent update with old version (should fail with 409)**
```bash
curl -X PUT http://localhost:5000/api/admin/rbac/admins/123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "role": "SuperAdmin",
    "version": 2
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "code": "VERSION_CONFLICT",
  "currentVersion": 3,
  "expectedVersion": 2,
  "message": "Admin was modified by another user..."
}
```

**Step 4: Retry with correct version (should succeed)**
```bash
curl -X PUT http://localhost:5000/api/admin/rbac/admins/123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "role": "SuperAdmin",
    "version": 3
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "admin": {
    "version": 4  // Incremented again!
  }
}
```

### What This Tests
✅ Version checking works
✅ 409 conflict detected on mismatch
✅ Version increments on success
✅ Latest data returned on conflict

---

## ✅ Method 3: Postman / API Client (Visual - 20 min)

### Install Postman (Free)
Download: https://www.postman.com/downloads/

### Setup Requests

**Request 1: GET Admin (Get Current Version)**
```
Method: GET
URL: http://localhost:5000/api/admin/[adminId]
Headers: 
  Authorization: Bearer YOUR_TOKEN
```

**Request 2: Update with Version Match (Should Succeed)**
```
Method: PUT
URL: http://localhost:5000/api/admin/rbac/admins/[adminId]
Headers:
  Content-Type: application/json
  Authorization: Bearer YOUR_TOKEN
Body (JSON):
{
  "name": "Updated Name",
  "email": "updated@example.com",
  "role": "Admin",
  "version": 2
}
```

**Request 3: Update with Version Mismatch (Should Fail)**
```
Method: PUT
URL: http://localhost:5000/api/admin/rbac/admins/[adminId]
Headers:
  Content-Type: application/json
  Authorization: Bearer YOUR_TOKEN
Body (JSON):
{
  "role": "SuperAdmin",
  "version": 2
}
```

### Test Steps
1. Run Request 1 → Note `version` field
2. Run Request 2 with that version → Should get 200 OK
3. Run Request 3 with old version → Should get 409 Conflict
4. Copy new version from 409 response
5. Create Request 4 with new version
6. Run Request 4 → Should get 200 OK

---

## ✅ Method 4: Shell Script (Automated Testing - 30 min)

### Create Test Script

**File: `test-mvcc.sh`**

```bash
#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ADMIN_ID="your_admin_id_here"
TOKEN="your_bearer_token_here"
BASE_URL="http://localhost:5000"

echo -e "${YELLOW}=== MVCC Concurrency Testing ===${NC}\n"

# Test 1: Get current admin and version
echo -e "${YELLOW}Test 1: Get current admin${NC}"
RESPONSE=$(curl -s "$BASE_URL/api/admin/$ADMIN_ID" \
  -H "Authorization: Bearer $TOKEN")

CURRENT_VERSION=$(echo $RESPONSE | grep -o '"version":[0-9]*' | cut -d: -f2)
echo -e "${GREEN}Current version: $CURRENT_VERSION${NC}\n"

# Test 2: Update with matching version (should succeed)
echo -e "${YELLOW}Test 2: Update with matching version (should succeed)${NC}"
RESPONSE=$(curl -s -X PUT "$BASE_URL/api/admin/rbac/admins/$ADMIN_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"name\": \"Test User\",
    \"role\": \"Admin\",
    \"version\": $CURRENT_VERSION
  }")

STATUS=$(echo $RESPONSE | grep -o '"success":[^,]*')
if [[ $STATUS == *"true"* ]]; then
  echo -e "${GREEN}✓ Test 2 PASSED - Update succeeded${NC}"
  NEW_VERSION=$(echo $RESPONSE | grep -o '"version":[0-9]*' | cut -d: -f2)
  echo -e "${GREEN}New version: $NEW_VERSION${NC}\n"
else
  echo -e "${RED}✗ Test 2 FAILED - Update should have succeeded${NC}\n"
fi

# Test 3: Update with mismatched version (should fail with 409)
echo -e "${YELLOW}Test 3: Update with mismatched version (should fail)${NC}"
OLD_VERSION=$CURRENT_VERSION
RESPONSE=$(curl -s -X PUT "$BASE_URL/api/admin/rbac/admins/$ADMIN_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"role\": \"SuperAdmin\",
    \"version\": $OLD_VERSION
  }")

if [[ $RESPONSE == *"VERSION_CONFLICT"* ]]; then
  echo -e "${GREEN}✓ Test 3 PASSED - 409 Conflict returned${NC}"
  echo -e "${GREEN}Conflict message received${NC}\n"
else
  echo -e "${RED}✗ Test 3 FAILED - Should have received 409 Conflict${NC}\n"
fi

# Test 4: Update with correct new version (should succeed)
echo -e "${YELLOW}Test 4: Update with correct new version (should succeed)${NC}"
RESPONSE=$(curl -s -X PUT "$BASE_URL/api/admin/rbac/admins/$ADMIN_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"role\": \"SuperAdmin\",
    \"version\": $NEW_VERSION
  }")

STATUS=$(echo $RESPONSE | grep -o '"success":[^,]*')
if [[ $STATUS == *"true"* ]]; then
  echo -e "${GREEN}✓ Test 4 PASSED - Retry with new version succeeded${NC}"
  FINAL_VERSION=$(echo $RESPONSE | grep -o '"version":[0-9]*' | cut -d: -f2)
  echo -e "${GREEN}Final version: $FINAL_VERSION${NC}\n"
else
  echo -e "${RED}✗ Test 4 FAILED - Retry should have succeeded${NC}\n"
fi

# Summary
echo -e "${YELLOW}=== Test Summary ===${NC}"
echo -e "${GREEN}Version progression:${NC}"
echo "  Start: $CURRENT_VERSION"
echo "  After Update 1: $NEW_VERSION"
echo "  After Update 2: $FINAL_VERSION"
echo -e "\n${GREEN}✓ All tests completed!${NC}\n"
```

### Run Script

```bash
# Make executable
chmod +x test-mvcc.sh

# Run tests
./test-mvcc.sh
```

---

## 🔥 Advanced: Concurrent Request Test

### Create Parallel Test Script

**File: `test-concurrent.sh`**

```bash
#!/bin/bash

ADMIN_ID="your_admin_id_here"
TOKEN="your_bearer_token_here"
BASE_URL="http://localhost:5000"

echo "Testing concurrent requests..."

# Get current version
VERSION=$(curl -s "$BASE_URL/api/admin/$ADMIN_ID" \
  -H "Authorization: Bearer $TOKEN" | \
  grep -o '"version":[0-9]*' | cut -d: -f2)

echo "Current version: $VERSION"
echo "Sending two updates simultaneously with same version..."

# Send two requests at the exact same time
curl -s -X PUT "$BASE_URL/api/admin/rbac/admins/$ADMIN_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"name\": \"Update 1\", \"version\": $VERSION}" &

PID1=$!

curl -s -X PUT "$BASE_URL/api/admin/rbac/admins/$ADMIN_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"name\": \"Update 2\", \"version\": $VERSION}" &

PID2=$!

# Wait for both
wait $PID1 $PID2

echo "Both requests completed!"
echo "One should have succeeded (200 OK)"
echo "One should have failed (409 Conflict)"
```

---

## 📊 Testing Checklist

### Manual Testing
- [ ] **Method 1 (Browser Tabs)**
  - [ ] Open admin edit in two tabs
  - [ ] Tab A saves successfully
  - [ ] Tab B gets 409 error
  - [ ] Tab B shows conflict message
  - [ ] Tab B can retry successfully

- [ ] **Method 2 (Curl Commands)**
  - [ ] GET returns version field
  - [ ] PUT with matching version succeeds
  - [ ] PUT with old version returns 409
  - [ ] Retry with new version succeeds
  - [ ] Version increments each time

- [ ] **Method 3 (Postman)**
  - [ ] All requests work visually
  - [ ] Can see responses formatted nicely
  - [ ] Can save requests for later

- [ ] **Method 4 (Shell Script)**
  - [ ] Script runs without errors
  - [ ] All 4 tests pass
  - [ ] Version progression shown

### Verification
- [ ] Activity log shows version changes
- [ ] Console shows `[MVCC]` logs
- [ ] No data loss on conflicts
- [ ] Latest data returned on 409
- [ ] Transaction rollback on error

---

## 🐛 Debugging Tips

### Check Backend Logs
Watch for these messages:
```
[MVCC] Version conflict detected - Expected: 2, Current: 3
[MVCC] Admin role update - admin@example.com, Version incremented: 0 → 1
[MVCC] Admin permissions update - admin@example.com, Version incremented: 1 → 2
```

### Check Activity Log
```javascript
// In database, should see:
{
  action: "Admin Role Updated",
  details: "Updated admin@example.com role to Admin (Version: 0 → 1)"
}
```

### Check Response Format
```json
// On 409 Conflict:
{
  "success": false,
  "code": "VERSION_CONFLICT",
  "currentVersion": 3,
  "expectedVersion": 2,
  "latestAdmin": { ... }
}

// On 200 OK:
{
  "success": true,
  "admin": {
    "version": 3  // Incremented
  }
}
```

### If Tests Fail

**Issue: Getting 500 error**
- Check server logs for `[MVCC]` messages
- Verify token is valid
- Verify admin ID exists

**Issue: Version not incrementing**
- Check `admin.version = ...` line is in code
- Verify save() is called after increment
- Check transaction isn't rolling back

**Issue: 409 never returned**
- Verify version checking code is present
- Check request body includes version field
- Confirm version comparison logic

---

## 📈 What Each Test Verifies

| Test | What It Checks | Expected Result |
|------|---|---|
| **Get Admin** | Version field exists | `version: N` returned |
| **Update v Match** | Successful update | `200 OK`, version increments |
| **Update v Mismatch** | Conflict detection | `409 Conflict` returned |
| **Conflict Response** | Latest data included | `latestAdmin` in response |
| **Retry with New v** | Successful retry | `200 OK`, version increments |

---

## ⏱️ Quick Testing Timeline

```
0:00 - 0:05   Set up first method
0:05 - 0:15   Run first tests
0:15 - 0:25   Try second method for verification
0:25 - 0:30   Document results
```

---

## 🎯 Success Criteria

✅ **Backend MVCC Works If:**
- Version field in responses
- 409 returned on version mismatch
- Version increments on success
- Latest data in 409 response
- No errors in server logs

✅ **Frontend Ready When:**
- Test results show 409s working
- Activity logs show versions
- No data loss occurred
- Console shows [MVCC] logs

---

## 📝 Test Report Template

```markdown
# MVCC Testing Report - [Date]

## Environment
- Node Version: [output of `node --version`]
- Server Port: 5000
- Database: [MongoDB URL]

## Test Results

### Method 1: Browser Tabs
- Tab A Save: ✓ PASS / ✗ FAIL
- Tab B Conflict: ✓ PASS / ✗ FAIL
- Tab B Retry: ✓ PASS / ✗ FAIL

### Method 2: Curl Commands
- Test 1 (Get): ✓ PASS / ✗ FAIL
- Test 2 (Update): ✓ PASS / ✗ FAIL
- Test 3 (Conflict): ✓ PASS / ✗ FAIL
- Test 4 (Retry): ✓ PASS / ✗ FAIL

### Activity Log
- Version changes logged: ✓ YES / ✗ NO
- Format correct: ✓ YES / ✗ NO

### Console
- [MVCC] logs present: ✓ YES / ✗ NO
- No errors: ✓ YES / ✗ NO

## Summary
All tests: ✓ PASSED / ✗ SOME FAILED

## Issues Found
[List any issues]

## Next Steps
[What to do next]
```

---

## 🚀 Ready to Test?

### Pick Your Method:
1. **Easiest** → Method 1 (Browser tabs)
2. **Quick** → Method 2 (Curl commands)
3. **Visual** → Method 3 (Postman)
4. **Automated** → Method 4 (Shell scripts)

### Start Now:
```bash
# Terminal 1: Start server
npm run server

# Terminal 2: Start client (optional for Method 1)
npm run client

# Terminal 3: Run your chosen test method
# Method 2: Run curl commands
# Method 4: ./test-mvcc.sh
```

Good luck! 🎊
