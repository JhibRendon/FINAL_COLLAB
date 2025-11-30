# 🧪 How to Test Concurrency Control in Your System

## Method 1: Manual Browser Testing (Easiest) ✅

### Test Concurrent Donations

1. **Open your frontend** at `http://localhost:5175` (or the Vite port shown)

2. **Create/Find an Approved Campaign**
   - Go to the Explore page or dashboard
   - Note a campaign ID that's approved

3. **Open Multiple Browser Tabs**
   - Tab 1: Campaign details page
   - Tab 2: Campaign details page (same campaign)
   - Tab 3: Donation form

4. **Submit Concurrent Donations**
   - In Tab 3, fill donation form with:
     - Amount: $100
     - Donor email: donor1@test.com
   - Click Submit
   - Immediately (within 1 second):
     - Open another tab and submit another $100 donation
     - Open another tab and submit another $100 donation
   - All within 1-2 seconds

5. **Check Results**
   - Refresh the campaign page
   - The `currentAmount` should be **exactly $300** (not $100 or missing amounts)
   - If amount is correct → ✅ **Concurrency control is working!**

---

## Method 2: Quick API Testing (Recommended) 📡

### Using Postman or Thunder Client

**Prerequisites:**
- Download [Postman](https://www.postman.com/downloads/) or use VS Code extension "Thunder Client"

### Step 1: Get a Campaign ID

```
GET http://localhost:5000/api/donor/campaigns
```

Response:
```json
[
  {
    "_id": "63a4b5c6d7e8f9g0h1i2j3k4",
    "title": "Help Build School",
    "currentAmount": 500,
    "goalAmount": 5000,
    ...
  }
]
```

Copy the `_id` value.

### Step 2: Submit Concurrent Donations

**Option A: Sequential (Should work)**

```
POST http://localhost:5000/api/donor/donations

Body (JSON):
{
  "driveId": "63a4b5c6d7e8f9g0h1i2j3k4",
  "type": "Cash",
  "cashAmount": 100,
  "donor": {
    "name": "Test Donor 1",
    "email": "donor1@test.com",
    "contactNumber": "09123456789"
  }
}
```

Click Send 3 times → Should see 3 success responses

**Option B: Concurrent (True Test)**

Using Postman's "Run Collection" feature or tools like `ab` (Apache Bench):

```bash
# Run 5 concurrent requests
ab -n 5 -c 5 -p donation.json -T application/json http://localhost:5000/api/donor/donations
```

### Step 3: Verify Amount

```
GET http://localhost:5000/api/donor/campaigns
```

Find your campaign and check `currentAmount`:
- Should be: **initial + (100 × number of donations)**
- Example: If initial was 500, and you sent 3 donations of $100 each → should be **800**

---

## Method 3: Command Line Testing (Advanced) 🚀

### Using cURL (Built-in on most systems)

**1. Get a Campaign ID:**
```bash
curl http://localhost:5000/api/donor/campaigns | grep -o '"_id":"[^"]*' | head -1
```

**2. Send Multiple Concurrent Donations:**

```bash
#!/bin/bash
# Save as test-donations.sh

CAMPAIGN_ID="your_campaign_id_here"
BASE_URL="http://localhost:5000/api/donor"

# Send 5 concurrent donations
for i in {1..5}; do
  curl -X POST "$BASE_URL/donations" \
    -H "Content-Type: application/json" \
    -d "{
      \"driveId\": \"$CAMPAIGN_ID\",
      \"type\": \"Cash\",
      \"cashAmount\": 50,
      \"donor\": {
        \"name\": \"Concurrent Donor $i\",
        \"email\": \"donor$i@test.com\",
        \"contactNumber\": \"09123456789\"
      }
    }" &
done

wait
echo "All donations sent!"
```

Run it:
```bash
chmod +x test-donations.sh
./test-donations.sh
```

---

## Method 4: Check Backend Logs 📊

### Watch Server Logs While Testing

**Terminal 1: Start the server**
```bash
cd server
npm run dev
```

**Terminal 2: Submit donations**
```bash
# While watching Terminal 1 for logs
curl -X POST http://localhost:5000/api/donor/donations \
  -H "Content-Type: application/json" \
  -d '{...donation data...}'
```

**Look for in Terminal 1:**
```
✓ Donation submitted successfully!
✓ Campaign amount updated: 100 -> 200
✓ Activity logged
```

---

## 🎯 What to Check

### ✅ Signs Concurrency is Working:

1. **Amounts are Correct**
   - 5 donations of $100 each = exactly $500 added
   - No lost updates or missing amounts

2. **Database Consistency**
   - `currentAmount` + all donations = correct total
   - No duplicate donations
   - No data corruption

3. **Log Messages**
   - Server logs show all donations processed
   - No errors about conflicting updates
   - Activity logs show all transactions

### ❌ Signs Something is Wrong:

1. **Incorrect Amounts**
   - Expected $500 but got $200 (lost updates)
   - Amounts don't match donations

2. **Errors in Logs**
   - "VersionError"
   - "Race condition detected"
   - Database connection errors

3. **Missing Donations**
   - Submitted 5 donations but only 3 recorded
   - Some donations disappeared

---

## 📋 Quick Testing Checklist

- [ ] Server running on `localhost:5000`
- [ ] Frontend running on `localhost:5175` (or shown port)
- [ ] MongoDB connected and working
- [ ] Have at least 1 approved campaign
- [ ] Test 1: Single donation works
- [ ] Test 2: Multiple donations add up correctly
- [ ] Test 3: Concurrent donations don't lose data
- [ ] Test 4: Campaign status updates properly
- [ ] Test 5: Donors count increments correctly

---

## 🔍 Real-World Scenario Test

**Simulate Black Friday Campaign:**

1. Create a campaign with goal of $10,000
2. Start the server
3. Open 10 browser tabs (or send 10 API requests concurrently)
4. All submit $500 donations at the same time
5. Expected result: Campaign shows exactly $5,000 collected
6. ✅ If correct → Your system handles concurrency properly!

---

## 📚 Where Concurrency Control Happens

**In Your Code:**

1. **Donations (Atomic increment)**
   - File: `server/src/routes/donorRoute.js`
   - Code: `{ $inc: { currentAmount: cashAmount } }`
   - Result: No lost updates ✅

2. **Campaign Updates (Atomic operation)**
   - File: `server/src/routes/adminRoute.js`
   - Code: `findByIdAndUpdate(id, {...}, { new: true })`
   - Result: One update at a time ✅

3. **Version Control (Optimistic locking)**
   - File: `server/src/models/Campaign.js`
   - Field: `version: { type: Number, default: 0 }`
   - Result: Detects conflicts ✅

---

## 💡 Pro Tips

✅ **Best way to test:** Use Method 1 or 2 (Manual or API)
✅ **For quick verification:** Use Method 3 (Command line)
✅ **Watch for:** Correct final amounts and no errors
✅ **If issues found:** Check server logs for errors

**Everything should work smoothly since concurrency control is already implemented!** 🎉

