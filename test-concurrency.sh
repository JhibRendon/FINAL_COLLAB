#!/bin/bash
# Simple Concurrency Test Script
# Run this to test concurrent donations

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔═══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   CONCURRENCY CONTROL TEST - SIMPLE VERSION              ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════════╝${NC}\n"

# Step 1: Check if server is running
echo -e "${YELLOW}[1/3] Checking if server is running...${NC}"
if ! curl -s http://localhost:5000/api/donor/campaigns > /dev/null 2>&1; then
  echo -e "${RED}✗ Server is not running on localhost:5000${NC}"
  echo -e "${YELLOW}Please start the server first: npm run dev${NC}"
  exit 1
fi
echo -e "${GREEN}✓ Server is running${NC}\n"

# Step 2: Get a campaign ID
echo -e "${YELLOW}[2/3] Getting an approved campaign...${NC}"
CAMPAIGN_DATA=$(curl -s http://localhost:5000/api/donor/campaigns)
CAMPAIGN_ID=$(echo "$CAMPAIGN_DATA" | grep -o '"_id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$CAMPAIGN_ID" ]; then
  echo -e "${RED}✗ No campaigns found${NC}"
  echo -e "${YELLOW}Please create and approve a campaign first${NC}"
  exit 1
fi

INITIAL_AMOUNT=$(echo "$CAMPAIGN_DATA" | grep -o '"currentAmount":[0-9]*' | head -1 | cut -d':' -f2)
INITIAL_AMOUNT=${INITIAL_AMOUNT:-0}

echo -e "${GREEN}✓ Campaign found: $CAMPAIGN_ID${NC}"
echo -e "${GREEN}  Initial amount: \$$INITIAL_AMOUNT${NC}\n"

# Step 3: Send concurrent donations
echo -e "${YELLOW}[3/3] Sending 5 concurrent donations of \$50 each...${NC}"

# Function to send a donation
send_donation() {
  local DONOR_NUM=$1
  curl -X POST http://localhost:5000/api/donor/donations \
    -H "Content-Type: application/json" \
    -d "{
      \"driveId\": \"$CAMPAIGN_ID\",
      \"type\": \"Cash\",
      \"cashAmount\": 50,
      \"donor\": {
        \"name\": \"Concurrent Test Donor $DONOR_NUM\",
        \"email\": \"testdonor$DONOR_NUM@concurrent-test.com\",
        \"contactNumber\": \"09123456789\"
      }
    }" 2>/dev/null
}

# Send 5 concurrent donations in background
for i in {1..5}; do
  send_donation $i &
done

# Wait for all to complete
wait
echo -e "${GREEN}✓ All donations sent${NC}\n"

# Step 4: Verify results
echo -e "${YELLOW}Waiting 2 seconds for database to update...${NC}"
sleep 2

UPDATED_DATA=$(curl -s http://localhost:5000/api/donor/campaigns)
FINAL_AMOUNT=$(echo "$UPDATED_DATA" | grep -o '"currentAmount":[0-9]*' | head -1 | cut -d':' -f2)
FINAL_AMOUNT=${FINAL_AMOUNT:-0}

EXPECTED_AMOUNT=$((INITIAL_AMOUNT + 250)) # 5 donations × $50

echo -e "\n${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}RESULTS:${NC}"
echo -e "Initial Amount:  \$$INITIAL_AMOUNT"
echo -e "Expected Final:  \$$EXPECTED_AMOUNT (Initial + 5×\$50)"
echo -e "Actual Final:    \$$FINAL_AMOUNT"

if [ "$FINAL_AMOUNT" -eq "$EXPECTED_AMOUNT" ]; then
  echo -e "\n${GREEN}✅ SUCCESS! Concurrency control is working correctly!${NC}"
  echo -e "${GREEN}   No lost updates detected.${NC}\n"
  exit 0
else
  echo -e "\n${RED}❌ FAILURE! Amount mismatch detected!${NC}"
  echo -e "${RED}   Difference: $((EXPECTED_AMOUNT - FINAL_AMOUNT))${NC}\n"
  exit 1
fi
