import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import Donor from "../models/Donor.js";
import Admin from "../models/Admin.js";
import ActivityLog from "../models/ActivityLog.js";
import {
  checkIfLocked,
  recordFailedAttempt,
  resetLoginAttempts,
  formatLockoutTime,
} from "../utils/loginSecurity.js";

dotenv.config();

export const registerDonor = async (req, res) => {
  try {
    let { name, email, password } = req.body;

    // Validate and normalize inputs
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    // Trim and normalize
    name = name.trim();
    email = email.trim().toLowerCase();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address" });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long" });
    }

    // Check if email exists in Admin
    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.status(400).json({
        success: false,
        message: "This email is already registered as an Admin. Cannot register as Donor."
      });
    }

    // Check if email exists in Donor
    const donorExists = await Donor.findOne({ email });
    if (donorExists) {
      return res.status(400).json({
        success: false,
        message: "This email is already registered as a Donor. Please login instead."
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new donor
    const newDonor = new Donor({
      name,
      email,
      password: hashedPassword
    });

    await newDonor.save();

    // Log donor registration
    await ActivityLog.create({
      userType: "donor",
      userId: newDonor._id.toString(),
      userName: newDonor.name,
      action: "Donor Registered",
      details: `Registered with email: ${newDonor.email}`,
      resourceType: "donor",
      resourceId: newDonor._id.toString(),
    });

    res.json({
      success: true,
      message: "Donor registration successful! You can now login."
    });
  } catch (err) {
    console.error("Registration error:", err);

    // Handle duplicate key error (MongoDB)
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "This email is already registered."
      });
    }

    // Handle validation errors
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map(e => e.message).join(", ");
      return res.status(400).json({
        success: false,
        message: errors
      });
    }

    res.status(500).json({
      success: false,
      message: err.message || "Server error. Please try again."
    });
  }
};

export const loginDonor = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check Admin first
    if (await Admin.findOne({ email })) {
      return res.status(401).json({
        success: false,
        message: "This email is registered as an Admin. Please log in through Admin portal."
      });
    }

    const donor = await Donor.findOne({ email });
    if (!donor) return res.status(401).json({ success: false, message: "Invalid email or password" });

    // 🔒 Check if account is locked
    const { isLocked, remainingTime } = checkIfLocked(donor);
    if (isLocked) {
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to too many failed login attempts. Try again in ${formatLockoutTime(remainingTime)}.`,
        lockoutRemaining: remainingTime,
      });
    }

    const isMatch = await bcrypt.compare(password, donor.password);
    if (!isMatch) {
      // Record failed attempt
      await recordFailedAttempt(donor);

      // Refresh donor from DB to get the latest lockoutUntil
      const updatedDonor = await Donor.findOne({ email });
      const { isLocked: nowLocked, remainingTime: newRemaining } = checkIfLocked(updatedDonor);

      if (nowLocked) {
        return res.status(429).json({
          success: false,
          message: `Too many failed login attempts. Account locked for ${formatLockoutTime(newRemaining)}.`,
          lockoutRemaining: newRemaining,
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
        attemptsRemaining: 5 - updatedDonor.failedLoginAttempts,
      });
    }

    // ✅ Login successful - reset failed attempts
    await resetLoginAttempts(donor);

    // Generate JWT token
    const jwtToken = jwt.sign({ id: donor._id, role: "Donor" }, process.env.JWT_SECRET, { expiresIn: "7d" });

    // Log donor login
    await ActivityLog.create({
      userType: "donor",
      userId: donor._id.toString(),
      userName: donor.name,
      action: "Donor Login",
      details: `Logged in with email: ${donor.email}`,
      resourceType: "donor",
      resourceId: donor._id.toString(),
    });

    res.json({
      success: true,
      message: "Donor login successful!",
      token: jwtToken,
      donor: {
        _id: donor._id,
        // Primary fields (consistent format)
        name: donor.name,
        email: donor.email,
        // Alternative fields (for compatibility)
        donorId: donor._id,
        donorName: donor.name,
        donorEmail: donor.email,
        // Avatar fields
        donorAvatar: donor.avatar || donor.profileImage || "",
        avatar: donor.avatar || "",
        profileImage: donor.profileImage || "",
        // Profile fields
        contactNumber: donor.contactNumber || "",
        address: donor.address || "",
        // Metadata
        createdAt: donor.createdAt,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
