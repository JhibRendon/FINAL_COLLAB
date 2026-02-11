#!/usr/bin/env node

/**
 * Migration Script: Fix Access Levels
 * Recalculates and updates accessLevel for all admins based on their current permissions
 * Run: node scripts/fixAccessLevels.js
 */

import mongoose from "mongoose";
import Admin, { ADMIN_ROLES, PERMISSIONS } from "../src/models/Admin.js";
import { calculateAccessLevel } from "../src/utils/rbacCalculator.js";
import dotenv from "dotenv";

dotenv.config();

async function fixAccessLevels() {
  try {
    console.log("\n🔧 Access Level Recalculation Migration");
    console.log("=========================================");

    // Connect to MongoDB
    console.log("\n⏳ Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("✅ Connected to MongoDB");

    // Get all admins
    console.log("\n📋 Fetching all admins...");
    const admins = await Admin.find();
    console.log(`📊 Found ${admins.length} admins`);

    // Update each admin
    let updated = 0;
    let noChange = 0;

    console.log("\n🔄 Recalculating access levels...\n");

    for (const admin of admins) {
      const oldAccessLevel = admin.accessLevel;
      const newAccessLevel = calculateAccessLevel(admin.permissions, admin.role);
      
      if (oldAccessLevel !== newAccessLevel) {
        admin.accessLevel = newAccessLevel;
        await admin.save();
        
        console.log(`✅ ${admin.name} (${admin.email})`);
        console.log(`   Permissions: ${admin.permissions.length}`);
        console.log(`   Old Access: ${oldAccessLevel}% → New Access: ${newAccessLevel}%\n`);
        
        updated++;
      } else {
        noChange++;
      }
    }

    console.log("=".repeat(50));
    console.log(`\n📊 Migration Summary:`);
    console.log(`   ✅ Updated: ${updated} admins`);
    console.log(`   ⏭️  No change: ${noChange} admins`);
    console.log(`   📈 Total: ${admins.length} admins\n`);

    await mongoose.connection.close();
    console.log("✅ Migration complete!\n");
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

fixAccessLevels();
