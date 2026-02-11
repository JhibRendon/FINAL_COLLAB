import mongoose from "mongoose";
import dotenv from "dotenv";
import SuperAdmin from "../src/models/SuperAdmin.js";
import Admin, { PERMISSIONS } from "../src/models/Admin.js";

dotenv.config();

async function fixSuperAdminPermissions(email) {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/donation-drive");
    console.log("✓ Connected to MongoDB");

    // All 18 permissions
    const allPermissions = Object.values(PERMISSIONS);

    // Find and update the SuperAdmin account
    const superAdmin = await SuperAdmin.findOneAndUpdate(
      { email: email.toLowerCase() },
      {
        $set: {
          permissions: allPermissions,
          tierLevel: 4,
          accessLevel: 100,
        },
      },
      { new: true }
    );

    if (!superAdmin) {
      console.error(`❌ SuperAdmin account not found: ${email}`);
      process.exit(1);
    }

    console.log("\n✅ SuperAdmin account successfully upgraded!");
    console.log(`📧 Email: ${superAdmin.email}`);
    console.log(`🔑 Permissions count: ${superAdmin.permissions.length}/18`);
    console.log(`📊 Tier Level: ${superAdmin.tierLevel}`);
    console.log(`📈 Access Level: ${superAdmin.accessLevel}%`);
    console.log("\n📋 All permissions granted:");
    superAdmin.permissions.forEach((perm, idx) => {
      console.log(`   ${idx + 1}. ${perm}`);
    });

    await mongoose.connection.close();
    console.log("\n✓ Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Get email from command line or use default
const emailToFix = process.argv[2] || "jhibjhib7@gmail.com";
console.log(`\n🔧 Fixing SuperAdmin permissions for: ${emailToFix}\n`);
fixSuperAdminPermissions(emailToFix);
