import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin, { PERMISSIONS, ROLE_PERMISSIONS, ADMIN_ROLES } from "../src/models/Admin.js";

dotenv.config();

async function fixAdminPermissions() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URL || process.env.MONGODB_URI || "mongodb://localhost:27017/donation-drive");
    console.log("✓ Connected to MongoDB");

    // Get all admin roles and their default permissions
    const adminDefaultPermissions = ROLE_PERMISSIONS[ADMIN_ROLES.ADMIN];
    
    console.log(`\n📋 Default Admin Permissions (${adminDefaultPermissions.length} permissions):`);
    adminDefaultPermissions.forEach((perm, idx) => {
      console.log(`   ${idx + 1}. ${perm}`);
    });

    // Update all Admin accounts (not SuperAdmin) to have proper permissions
    const result = await Admin.updateMany(
      { role: ADMIN_ROLES.ADMIN },
      {
        $set: {
          permissions: adminDefaultPermissions,
          accessLevel: 60
        }
      },
      { new: true }
    );

    console.log(`\n✅ Updated ${result.modifiedCount} admin accounts with proper permissions`);
    
    // Also ensure all SuperAdmin accounts have all permissions
    const allPermissions = Object.values(PERMISSIONS);
    const superAdminResult = await Admin.updateMany(
      { role: ADMIN_ROLES.SUPER_ADMIN },
      {
        $set: {
          permissions: allPermissions,
          accessLevel: 100
        }
      }
    );

    console.log(`✅ Updated ${superAdminResult.modifiedCount} superadmin accounts with full permissions`);

    // List all admins with their permissions
    console.log("\n📊 All Admins After Fix:");
    const allAdmins = await Admin.find().select("name email role permissions accessLevel");
    allAdmins.forEach(admin => {
      console.log(`\n   📝 ${admin.name}`);
      console.log(`   📧 ${admin.email}`);
      console.log(`   🔑 Role: ${admin.role}`);
      console.log(`   📈 Access Level: ${admin.accessLevel}%`);
      console.log(`   🔓 Permissions: ${admin.permissions?.length || 0} permissions`);
      if (admin.permissions?.length > 0) {
        admin.permissions.slice(0, 3).forEach(p => {
          console.log(`      ✓ ${p}`);
        });
        if (admin.permissions.length > 3) {
          console.log(`      ... and ${admin.permissions.length - 3} more`);
        }
      }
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

fixAdminPermissions();
