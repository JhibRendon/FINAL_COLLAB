#!/bin/bash

# MVCC Concurrency Control Testing Script
# Use this to test version conflicts and concurrent edits

set -e

# Configuration
API_URL="http://localhost:5001"
ADMIN_ID="YOUR_ADMIN_ID"  # Replace with actual admin ID from your system
TOKEN="YOUR_JWT_TOKEN"     # Replace with actual JWT token

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}MVCC Concurrency Control Testing${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Test 1: Get current admin version
test_get_version() {
    echo -e "${YELLOW}Test 1: Get Current Admin Version${NC}"
    echo "Command:"
    echo "  curl -X GET $API_URL/api/admin/$ADMIN_ID \\"
    echo "    -H \"Authorization: Bearer \$TOKEN\" | jq .admin.version"
    echo ""
    
    response=$(curl -s -X GET "$API_URL/api/admin/$ADMIN_ID" \
        -H "Authorization: Bearer $TOKEN")
    
    version=$(echo "$response" | jq '.admin.version' 2>/dev/null || echo "ERROR")
    
    if [ "$version" != "ERROR" ] && [ "$version" != "null" ]; then
        echo -e "${GREEN}✓ Current Version: $version${NC}\n"
        echo "$version"
    else
        echo -e "${RED}✗ Failed to retrieve version${NC}\n"
        echo "Full response: $response\n"
        return 1
    fi
}

# Test 2: Update with correct version (should succeed)
test_update_success() {
    echo -e "${YELLOW}Test 2: Update with Correct Version (Should Succeed)${NC}"
    local current_version=$1
    
    echo "Current version: $current_version"
    echo "Command:"
    echo "  curl -X PUT $API_URL/api/admin/rbac/admins/$ADMIN_ID \\"
    echo "    -H \"Authorization: Bearer \$TOKEN\" \\"
    echo "    -H \"Content-Type: application/json\" \\"
    echo "    -d '{\"name\":\"Test Update\",\"version\":$current_version}'"
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X PUT "$API_URL/api/admin/rbac/admins/$ADMIN_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"name\":\"Test Update\",\"version\":$current_version}")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    new_version=$(echo "$body" | jq '.admin.version' 2>/dev/null || echo "ERROR")
    
    if [ "$http_code" = "200" ]; then
        echo -e "${GREEN}✓ Success (HTTP 200)${NC}"
        echo -e "${GREEN}✓ New Version: $new_version${NC}\n"
        echo "$new_version"
    else
        echo -e "${RED}✗ Failed (HTTP $http_code)${NC}"
        echo "Response: $body\n"
        return 1
    fi
}

# Test 3: Update with wrong version (should fail with 409)
test_update_conflict() {
    echo -e "${YELLOW}Test 3: Update with Wrong Version (Should Get 409 Conflict)${NC}"
    local wrong_version=$1
    local current_version=$2
    
    echo "Trying version: $wrong_version"
    echo "Current version: $current_version"
    echo "Command:"
    echo "  curl -X PUT $API_URL/api/admin/rbac/admins/$ADMIN_ID \\"
    echo "    -H \"Authorization: Bearer \$TOKEN\" \\"
    echo "    -H \"Content-Type: application/json\" \\"
    echo "    -d '{\"name\":\"Conflict Test\",\"version\":$wrong_version}'"
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X PUT "$API_URL/api/admin/rbac/admins/$ADMIN_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"name\":\"Conflict Test\",\"version\":$wrong_version}")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "409" ]; then
        echo -e "${GREEN}✓ Conflict Detected (HTTP 409)${NC}"
        expected=$(echo "$body" | jq '.expectedVersion' 2>/dev/null || echo "ERROR")
        current=$(echo "$body" | jq '.currentVersion' 2>/dev/null || echo "ERROR")
        echo -e "${GREEN}✓ Expected Version: $expected, Current Version: $current${NC}\n"
    else
        echo -e "${RED}✗ Wrong status code (HTTP $http_code, expected 409)${NC}"
        echo "Response: $body\n"
        return 1
    fi
}

# Test 4: Check activity log for version tracking
test_activity_log() {
    echo -e "${YELLOW}Test 4: Check Activity Log (Version Tracking)${NC}"
    echo "Command:"
    echo "  curl -X GET $API_URL/api/admin/activity?adminId=$ADMIN_ID \\"
    echo "    -H \"Authorization: Bearer \$TOKEN\" | jq '.[] | select(.details | contains(\"Version\")) | .details'"
    echo ""
    
    response=$(curl -s -X GET "$API_URL/api/admin/activity?adminId=$ADMIN_ID" \
        -H "Authorization: Bearer $TOKEN")
    
    version_logs=$(echo "$response" | jq '.[] | select(.details | contains("Version\")) | .details' 2>/dev/null)
    
    if [ -n "$version_logs" ]; then
        echo -e "${GREEN}✓ Version Tracking Found in Activity Log${NC}"
        echo "$version_logs" | head -5
        echo -e ""
    else
        echo -e "${YELLOW}⚠ No version logs found (might not exist yet)${NC}\n"
    fi
}

# Test 5: Role update with MVCC
test_role_update() {
    echo -e "${YELLOW}Test 5: Update Admin Role with Version Check${NC}"
    local current_version=$1
    
    echo "Current version: $current_version"
    echo "Command:"
    echo "  curl -X PUT $API_URL/api/admin/update-admin-role/$ADMIN_ID \\"
    echo "    -H \"Authorization: Bearer \$TOKEN\" \\"
    echo "    -H \"Content-Type: application/json\" \\"
    echo "    -d '{\"role\":\"admin\",\"version\":$current_version}'"
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X PUT "$API_URL/api/admin/update-admin-role/$ADMIN_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"role\":\"admin\",\"version\":$current_version}")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "409" ]; then
        echo -e "${GREEN}✓ Response (HTTP $http_code)${NC}"
        echo "Response: $body" | jq '.' 2>/dev/null || echo "$body"
        echo ""
    else
        echo -e "${RED}✗ Unexpected status (HTTP $http_code)${NC}\n"
    fi
}

# Test 6: Permissions update with MVCC
test_permissions_update() {
    echo -e "${YELLOW}Test 6: Update Admin Permissions with Version Check${NC}"
    local current_version=$1
    
    echo "Current version: $current_version"
    echo "Command:"
    echo "  curl -X PUT $API_URL/api/admin/update-admin-permissions/$ADMIN_ID \\"
    echo "    -H \"Authorization: Bearer \$TOKEN\" \\"
    echo "    -H \"Content-Type: application/json\" \\"
    echo "    -d '{\"permissions\":[\"create\",\"read\"],\"version\":$current_version}'"
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X PUT "$API_URL/api/admin/update-admin-permissions/$ADMIN_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"permissions\":[\"create\",\"read\"],\"version\":$current_version}")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "409" ]; then
        echo -e "${GREEN}✓ Response (HTTP $http_code)${NC}"
        echo "Response: $body" | jq '.' 2>/dev/null || echo "$body"
        echo ""
    else
        echo -e "${RED}✗ Unexpected status (HTTP $http_code)${NC}\n"
    fi
}

# Main execution
main() {
    echo -e "${YELLOW}Prerequisites:${NC}"
    echo "1. Replace ADMIN_ID with an actual admin ID from your system"
    echo "2. Replace TOKEN with a valid JWT token"
    echo "3. Server running on http://localhost:5001"
    echo ""
    
    if [ "$ADMIN_ID" = "YOUR_ADMIN_ID" ] || [ "$TOKEN" = "YOUR_JWT_TOKEN" ]; then
        echo -e "${RED}ERROR: Please set ADMIN_ID and TOKEN at the top of this script${NC}"
        echo ""
        echo "To get them:"
        echo "1. Login to your admin dashboard"
        echo "2. Open browser DevTools (F12) → Application → Cookies → Find JWT token"
        echo "3. Open browser DevTools → Console and run: db.admins.findOne()"
        exit 1
    fi
    
    # Run tests
    version=$(test_get_version) || exit 1
    
    new_version=$(test_update_success "$version") || exit 1
    
    test_update_conflict "$((new_version - 1))" "$new_version" || true
    
    test_activity_log
    
    test_role_update "$new_version"
    
    test_permissions_update "$new_version"
    
    echo -e "${BLUE}========================================${NC}"
    echo -e "${GREEN}Testing Complete!${NC}"
    echo -e "${BLUE}========================================${NC}"
}

# Run main function
main "$@"
