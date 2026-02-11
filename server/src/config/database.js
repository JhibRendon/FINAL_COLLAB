/**
 * ============================================
 * DATABASE CONNECTION CONFIGURATION
 * ============================================
 * 
 * Handles MongoDB connection setup and configuration.
 * Separated from app.js for cleaner architecture.
 */

import mongoose from "mongoose";

/**
 * Connect to MongoDB
 * @returns {Promise<void>}
 */
export async function connectDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ MongoDB connected successfully");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err.message);
    console.error("Connection String:", process.env.MONGODB_URL);
    console.error("\n⚠️  Troubleshooting tips:");
    console.error("1. Check if your IP is whitelisted in MongoDB Atlas Network Access");
    console.error("2. Verify username and password are correct");
    console.error("3. Ensure database name is in the connection string");
    process.exit(1); // Exit if can't connect to DB
  }
}

export default connectDatabase;
