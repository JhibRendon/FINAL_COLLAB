# 🚀 QUICK START: How to Test Concurrency Control

## 3 Easy Ways to Test Your System

---

## ✅ Method 1: Using the Browser (Easiest)

### Step 1: Start your servers
```bash
npm run dev
```

Wait for both to start:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5175` (or shown port)

### Step 2: Open the frontend
Go to `http://localhost:5175`

### Step 3: Find a campaign
- Navigate to Explore or Dashboard
- Click on any **Approved** campaign
- Note the current donation amount

### Step 4: Submit concurrent donations
Open **3 new browser tabs**, all going to the same campaign donation form

**In each tab, submit:**
- Donor Name: Test Donor 1, 2, 3
- Email: donor1@test.com, donor2@test.com, donor3@test.com
- Amount: $100

**Click Submit in all 3 tabs within 2 seconds**

### Step 5: Check results
Refresh the campaign page

✅ **If the amount increased by exactly $300** → Concurrency is working!
❌ **If it shows less than $300** → There might be an issue

---

## ✅ Method 2: Using the Simple Test Script (Recommended)

### For Windows/PowerShell users:

```bash
cd d:\Downloads\FINAAL_SA\FINAL_COLLAB_BACKUP_COM\FINAL_COLLAB_BACKUP
node test-concurrency-simple.js
```

Output will show:
```
✓ Server is running
✓ Campaign found: 63a4b5c6d7e8f9g0h1i2j3k4
  Initial amount: $500

✓ Donation 1 submitted
✓ Donation 2 submitted
✓ Donation 3 submitted
✓ Donation 4 submitted
✓ Donation 5 submitted

RESULTS:
Initial Amount:  $500
Expected Final:  $750 (Initial + 5×$50)
Actual Final:    $750

✅ SUCCESS! Concurrency control is working correctly!
```

---

## ✅ Method 3: Using Postman (Professional)

### Step 1: Download Postman
Download from: https://www.postman.com/downloads/

### Step 2: Get a campaign ID
```
GET http://localhost:5000/api/donor/campaigns
```

Copy one campaign's `_id`

### Step 3: Create a donation request
```
POST http://localhost:5000/api/donor/donations

Headers:
  Content-Type: application/json

Body:
{
  "driveId": "YOUR_CAMPAIGN_ID",
  "type": "Cash",
  "cashAmount": 100,
  "donor": {
    "name": "Test Donor",
    "email": "donor@test.com",
    "contactNumber": "09123456789",
    "address": "Test Address"
  }
}
```

### Step 4: Send multiple times
Click "Send" button 5 times quickly

### Step 5: Verify
```
GET http://localhost:5000/api/donor/campaigns
```

Check if the campaign's `currentAmount` increased by $500 (5 × $100)

---

## 🎯 Quick Checklist

Before testing, make sure:

- [ ] Backend server is running (`npm run dev`)
- [ ] MongoDB is connected (check server logs for "✓ Connected to MongoDB")
- [ ] Frontend loads without errors
- [ ] At least 1 approved campaign exists
- [ ] No errors in browser console

---

## 📊 What to Look For

### ✅ Signs It's Working:
- All donations are recorded
- Amounts add up correctly (no lost updates)
- No error messages in server logs
- Campaign status updates properly
- Donor count increments correctly

### ❌ Signs of Issues:
- Donations disappear
- Amounts don't match (e.g., expected $500 but got $300)
- Error messages in console
- Duplicated donations
- Database errors

---

## 💡 Understanding What's Being Tested

**Concurrency Control prevents:**
- ❌ **Lost Updates**: Multiple donations overwriting each other
- ❌ **Race Conditions**: Database getting confused with simultaneous updates
- ❌ **Data Corruption**: Invalid states in the database

**Your system uses:**
- ✅ **Atomic Increments** (`$inc` operator)
- ✅ **Version Fields** (optimistic locking)
- ✅ **Single-threaded Operations** (MongoDB ensures atomicity)

---

## 📝 Sample Test Scenarios

### Scenario 1: Simple Test
1. Campaign has $500
2. Submit 2 donations of $100 each
3. Final should be $700

### Scenario 2: Heavy Concurrency
1. Campaign has $1,000
2. Submit 10 donations of $50 each (all at once)
3. Final should be $1,500 (exactly!)

### Scenario 3: Mixed Types
1. Campaign has $800
2. Submit 1 cash donation ($200) + 1 in-kind donation
3. Final should be $1,000 (cash added, in-kind noted)

---

## 🔧 Troubleshooting

**Problem:** Server not starting
```bash
# Make sure MongoDB is running and .env is configured
cat server/.env
npm run dev
```

**Problem:** No campaigns in database
```
Go to frontend → Create Campaign → Submit → Admin Approves it
```

**Problem:** Test script fails to connect
```bash
# Check if server is running
curl http://localhost:5000/api/donor/campaigns

# If not, start it:
npm run dev
```

---

## 🎉 You're Ready!

Your concurrency control system is already implemented. Use any of the 3 methods above to verify it's working!

**Recommended:** Start with **Method 1 (Browser)** for quick visual verification, then use **Method 2 (Simple Script)** for automated testing.

