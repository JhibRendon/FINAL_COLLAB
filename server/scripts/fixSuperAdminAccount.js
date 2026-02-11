import mongoose from "mongoose";
import dotenv from "dotenv";
import SuperAdmin from "../src/models/SuperAdmin.js";
import Admin, { PERMISSIONS } from "../src/models/Admin.js";

dotenv.config();

async function fixSuperAdminAccount(email) {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/donation-drive");
    console.log("✓ Connected to MongoDB\n");

    // Get all 18 permissions
    const allPermissions = Object.values(PERMISSIONS);
    console.log(`📋 All permissions available (${allPermissions.length}):`);
    allPermissions.forEach((perm, idx) => {
      console.log(`   ${idx + 1}. ${perm}`);
    });

    // Find the SuperAdmin account
    const superAdmin = await SuperAdmin.findOne({ email: email.toLowerCase() });
    
    if (!superAdmin) {
      console.error(`\n❌ SuperAdmin not found: ${email}`);
      await mongoose.connection.close();
      process.exit(1);
    }

    console.log(`\n📊 Before Fix:`);
    console.log(`   Email: ${superAdmin.email}`);
    console.log(`   Current permissions: ${superAdmin.permissions.length}`);
    console.log(`   Missing permissions: ${18 - superAdmin.permissions.length}`);
    
    // Update with all 18 permissions
    superAdmin.permissions = allPermissions;
    superAdmin.tierLevel = 4;
    superAdmin.accessLevel = 100;
    
    await superAdmin.save();

    console.log(`\n✅ SuperAdmin account successfully fixed!`);
    console.log(`   Email: ${superAdmin.email}`);
    console.log(`   Permissions granted: ${superAdmin.permissions.length}/18`);
    console.log(`   Tier Level: ${superAdmin.tierLevel}`);
    console.log(`   Access Level: ${superAdmin.accessLevel}%`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
}

const emailToFix = process.argv[2] || "jhibjhib7@gmail.com";
console.log(`\n🔧 Fixing SuperAdmin permissions for: ${emailToFix}\n`);
fixSuperAdminAccount(emailToFix);
