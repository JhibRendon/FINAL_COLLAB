import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin from "../src/models/Admin.js";
import SuperAdmin from "../src/models/SuperAdmin.js";

dotenv.config();

async function checkCollections() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✓ Connected to MongoDB\n");

    const admins = await Admin.find();
    const superadmins = await SuperAdmin.find();

    console.log(`Admin Collection: ${admins.length} documents`);
    admins.forEach(a => console.log(`  - ${a.name} (${a.email}) - Role: ${a.role}`));

    console.log(`\nSuperAdmin Collection: ${superadmins.length} documents`);
    superadmins.forEach(a => console.log(`  - ${a.name} (${a.email}) - Role: ${a.role}`));

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }
}

checkCollections();
