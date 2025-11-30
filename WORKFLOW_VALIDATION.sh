#!/bin/bash

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║        DONOR WORKFLOW VALIDATION CHECKLIST                    ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Check 1: Storage Helper Exports
echo "✓ Check 1: Storage Helper Exports"
grep -q "export const getDonorEmail" client/src/utils/storageHelper.js && echo "  ✅ getDonorEmail exported" || echo "  ❌ getDonorEmail NOT exported"
grep -q "export const getDonorData" client/src/utils/storageHelper.js && echo "  ✅ getDonorData exported" || echo "  ❌ getDonorData NOT exported"
grep -q "export const getDonorToken" client/src/utils/storageHelper.js && echo "  ✅ getDonorToken exported" || echo "  ❌ getDonorToken NOT exported"
echo ""

# Check 2: Mydonations Import
echo "✓ Check 2: Mydonations.jsx Imports"
grep -q "getDonorEmail" client/src/pages/Mydonations.jsx && echo "  ✅ getDonorEmail imported" || echo "  ❌ getDonorEmail NOT imported"
grep -q "const donorEmail = getDonorEmail()" client/src/pages/Mydonations.jsx && echo "  ✅ getDonorEmail used correctly" || echo "  ❌ getDonorEmail NOT used"
echo ""

# Check 3: DonationCamp Import
echo "✓ Check 3: DonationCamp.jsx Imports"
grep -q "getDonorEmail" client/src/pages/DonationCamp.jsx && echo "  ✅ getDonorEmail imported" || echo "  ❌ getDonorEmail NOT imported"
grep -q "getDonorData" client/src/pages/DonationCamp.jsx && echo "  ✅ getDonorData imported" || echo "  ❌ getDonorData NOT imported"
echo ""

# Check 4: DonorDashboard Import
echo "✓ Check 4: DonorDashboard.jsx Imports"
grep -q "getDonorEmail" client/src/pages/DonorDashboard.jsx && echo "  ✅ getDonorEmail imported" || echo "  ❌ getDonorEmail NOT imported"
echo ""

# Check 5: DonorSettings Import
echo "✓ Check 5: DonorSettings.jsx Imports"
grep -q "getDonorEmail" client/src/pages/DonorSettings.jsx && echo "  ✅ getDonorEmail imported" || echo "  ❌ getDonorEmail NOT imported"
grep -q "getDonorToken" client/src/pages/DonorSettings.jsx && echo "  ✅ getDonorToken imported" || echo "  ❌ getDonorToken NOT imported"
echo ""

# Check 6: DonorAPI
echo "✓ Check 6: donorApi.js"
grep -q "import.*getDonorEmail" client/src/api/donorApi.js && echo "  ✅ getDonorEmail imported" || echo "  ❌ getDonorEmail NOT imported"
grep -q "const donorEmail = getDonorEmail()" client/src/api/donorApi.js && echo "  ✅ getDonorEmail used in API" || echo "  ❌ getDonorEmail NOT used in API"
echo ""

# Check 7: Legacy Code Cleanup
echo "✓ Check 7: Legacy Code Removed"
legacy_count=$(grep -r "localStorage.getItem.*donorEmail" client/src/pages/ | grep -v "storageHelper" | wc -l)
if [ "$legacy_count" -eq 0 ]; then
  echo "  ✅ No direct localStorage.getItem('donorEmail') in pages"
else
  echo "  ⚠️  Found $legacy_count legacy code references"
fi
echo ""

# Summary
echo "════════════════════════════════════════════════════════════════"
echo "WORKFLOW VALIDATION COMPLETE"
echo "════════════════════════════════════════════════════════════════"
