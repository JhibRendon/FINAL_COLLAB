/**
 * ============================================
 * DATABASE INITIALIZATION
 * ============================================
 * 
 * Runs startup tasks after database connection:
 * - Normalizes admin roles (fix case sensitivity)
 * - Seeds initial data if needed
 */

import Admin from "../models/Admin.js";

/**
 * Initialize database with necessary startup tasks
 * @returns {Promise<void>}
 */
export async function initializeDatabase() {
  try {
    console.log("🔄 Running database initialization tasks...");

    // Normalize admin roles in database (fix lowercase 'admin' -> 'Admin')
    try {
      const result = await Admin.updateMany(
        { role: { $regex: "^admin$", $options: "i" } }, // Match 'admin', 'Admin', 'ADMIN', etc (case-insensitive)
        { $set: { role: "Admin" } }
      );
      if (result.modifiedCount > 0) {
        console.log(
          `✅ Normalized ${result.modifiedCount} admins with lowercase role to 'Admin'`
        );
      }

      const superResult = await Admin.updateMany(
        { role: { $regex: "^superadmin$", $options: "i" } },
        { $set: { role: "SuperAdmin" } }
      );
      if (superResult.modifiedCount > 0) {
        console.log(
          `✅ Normalized ${superResult.modifiedCount} superadmins with incorrect case to 'SuperAdmin'`
        );
      }
    } catch (normErr) {
      console.warn("⚠️  Could not normalize admin roles:", normErr.message);
    }

    console.log("✅ Database initialization completed");
  } catch (err) {
    console.error("❌ Database initialization error:", err.message);
    // Don't exit on initialization error - database still works
  }
}

export default initializeDatabase;
