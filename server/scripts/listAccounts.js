import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin from "../src/models/Admin.js";
import SuperAdmin from "../src/models/SuperAdmin.js";

dotenv.config();

async function listAllAccounts() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/donation-drive");
    console.log("✓ Connected to MongoDB\n");

    // List all Admin accounts
    const admins = await Admin.find({}, { email: 1, role: 1, permissions: 1 });
    console.log("Admin Accounts:");
    if (admins.length === 0) {
      console.log("  (No admin accounts found)");
    } else {
      admins.forEach(admin => {
        console.log(`  - ${admin.email}`);
        console.log(`    Role: ${admin.role}`);
        console.log(`    Permissions: ${admin.permissions.length}`);
      });
    }

    console.log("\nSuperAdmin Accounts:");
    // List all SuperAdmin accounts
    const superAdmins = await SuperAdmin.find({}, { email: 1, permissions: 1 });
    if (superAdmins.length === 0) {
      console.log("  (No superadmin accounts found)");
    } else {
      superAdmins.forEach(admin => {
        console.log(`  - ${admin.email}`);
        console.log(`    Permissions: ${admin.permissions.length}`);
      });
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.connection.close();
  }
}

listAllAccounts();
