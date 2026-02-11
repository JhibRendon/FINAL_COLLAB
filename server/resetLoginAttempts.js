/**
 * Reset Failed Login Attempts
 * Clears lockout status for all test accounts so you can test the 5-attempt lockout fresh
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin from "./src/models/Admin.js";
import Donor from "./src/models/Donor.js";

dotenv.config();

const resetFailedAttempts = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/donation-drive");
    console.log("✅ Connected to MongoDB");

    // Reset Admin accounts
    const adminResult = await Admin.updateMany(
      {},
      {
        $set: {
          failedLoginAttempts: 0,
          lastFailedLoginAt: null,
          lockoutUntil: null
        }
      }
    );
    console.log(`✅ Reset ${adminResult.modifiedCount} Admin accounts`);

    // Reset Donor accounts
    const donorResult = await Donor.updateMany(
      {},
      {
        $set: {
          failedLoginAttempts: 0,
          lastFailedLoginAt: null,
          lockoutUntil: null
        }
      }
    );
    console.log(`✅ Reset ${donorResult.modifiedCount} Donor accounts`);

    // Show results
    console.log("\n✅ ALL ACCOUNTS RESET!");
    console.log("🔄 You can now test the 5-attempt lockout feature fresh!");
    console.log("\nNow try:");
    console.log("1. Wrong password 5 times → See 'Remaining attempts: 4/5', etc.");
    console.log("2. On 5th attempt → See 'Account Locked - Try again in: 5 minutes'");
    console.log("3. Try with correct password during lockout → Still locked!");

    await mongoose.disconnect();
    console.log("\n✅ Done!");
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
};

resetFailedAttempts();
