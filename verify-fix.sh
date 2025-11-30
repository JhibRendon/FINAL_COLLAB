#!/bin/bash
# Multi-User Email Retrieval Fix - Verification Script

echo "🔍 Verifying Multi-User Email Retrieval Fix..."
echo ""

# Check if getDonorEmail is exported from storageHelper
echo "1️⃣  Checking storageHelper.js exports getDonorEmail()..."
if grep -q "export const getDonorEmail" client/src/utils/storageHelper.js; then
  echo "   ✅ getDonorEmail() exported"
else
  echo "   ❌ getDonorEmail() NOT exported"
fi

# Check if Mydonations imports getDonorEmail
echo "2️⃣  Checking Mydonations.jsx imports getDonorEmail()..."
if grep -q "getDonorEmail" client/src/pages/Mydonations.jsx; then
  echo "   ✅ Mydonations.jsx uses getDonorEmail()"
else
  echo "   ❌ Mydonations.jsx NOT using getDonorEmail()"
fi

# Check if DonationCamp imports getDonorEmail
echo "3️⃣  Checking DonationCamp.jsx imports getDonorEmail()..."
if grep -q "getDonorEmail" client/src/pages/DonationCamp.jsx; then
  echo "   ✅ DonationCamp.jsx uses getDonorEmail()"
else
  echo "   ❌ DonationCamp.jsx NOT using getDonorEmail()"
fi

# Check if DonorDashboard imports getDonorEmail
echo "4️⃣  Checking DonorDashboard.jsx imports getDonorEmail()..."
if grep -q "getDonorEmail" client/src/pages/DonorDashboard.jsx; then
  echo "   ✅ DonorDashboard.jsx uses getDonorEmail()"
else
  echo "   ❌ DonorDashboard.jsx NOT using getDonorEmail()"
fi

# Check if DonorSettings imports getDonorEmail
echo "5️⃣  Checking DonorSettings.jsx imports getDonorEmail()..."
if grep -q "getDonorEmail" client/src/pages/DonorSettings.jsx; then
  echo "   ✅ DonorSettings.jsx uses getDonorEmail()"
else
  echo "   ❌ DonorSettings.jsx NOT using getDonorEmail()"
fi

# Check if donorApi imports getDonorEmail
echo "6️⃣  Checking donorApi.js imports getDonorEmail()..."
if grep -q "getDonorEmail" client/src/api/donorApi.js; then
  echo "   ✅ donorApi.js uses getDonorEmail()"
else
  echo "   ❌ donorApi.js NOT using getDonorEmail()"
fi

# Check if any files still use direct localStorage.getItem("donorEmail")
echo ""
echo "7️⃣  Checking for remaining direct localStorage.getItem('donorEmail') calls..."
if grep -r "localStorage.getItem.*['\"]donorEmail['\"]" client/src/pages/ client/src/api/ 2>/dev/null | grep -v "storageHelper"; then
  echo "   ⚠️  WARNING: Found direct localStorage access (may be OK if not donor-related)"
else
  echo "   ✅ No direct localStorage.getItem('donorEmail') calls found"
fi

echo ""
echo "✅ Verification complete!"
