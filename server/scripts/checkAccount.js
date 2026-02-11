import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin, { PERMISSIONS } from "../src/models/Admin.js";
import SuperAdmin from "../src/models/SuperAdmin.js";

dotenv.config();

async function checkAccount(email) {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/donation-drive");
    console.log("✓ Connected to MongoDB\n");

    // Check in Admin collection
    const adminAccount = await Admin.findOne({ email: email.toLowerCase() });
    if (adminAccount) {
      console.log("Found in Admin collection:");
      console.log(`  Email: ${adminAccount.email}`);
      console.log(`  Role: ${adminAccount.role}`);
      console.log(`  Permissions: ${adminAccount.permissions.length}`);
      console.log(`  Current permissions: ${adminAccount.permissions.join(", ")}\n`);
    }

    // Check in SuperAdmin collection
    const superAdminAccount = await SuperAdmin.findOne({ email: email.toLowerCase() });
    if (superAdminAccount) {
      console.log("Found in SuperAdmin collection:");
      console.log(`  Email: ${superAdminAccount.email}`);
      console.log(`  Permissions: ${superAdminAccount.permissions.length}`);
      console.log(`  Current permissions: ${superAdminAccount.permissions.join(", ")}\n`);
    }

    if (!adminAccount && !superAdminAccount) {
      console.log(`❌ Account not found in either collection: ${email}\n`);
      
      // List all SuperAdmin accounts
      const allSuperAdmins = await SuperAdmin.find({}, { email: 1, permissions: 1 });
      console.log("All SuperAdmin accounts in database:");
      allSuperAdmins.forEach(admin => {
        console.log(`  - ${admin.email}: ${admin.permissions.length} permissions`);
      });
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.connection.close();
  }
}

const email = process.argv[2] || "jhibjhib7@gmail.com";
console.log(`Searching for: ${email}\n`);
checkAccount(email);
