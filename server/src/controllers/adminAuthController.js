// controllers/adminAuthController.js
// Handles admin authentication, registration, login, password reset, and OTP verification

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import Admin from "../models/Admin.js";
import Donor from "../models/Donor.js";
import {
  checkIfLocked,
  recordFailedAttempt,
  resetLoginAttempts,
  formatLockoutTime,
} from "../utils/loginSecurity.js";
import { calculateDynamicRole } from "../utils/rbacCalculator.js";

// In-memory OTP store (expires after 5 minutes)
const adminOtpStore = {};

// Cleanup expired OTPs every minute
setInterval(() => {
  const now = Date.now();
  for (const email in adminOtpStore) {
    if (adminOtpStore[email].expiresAt < now) delete adminOtpStore[email];
  }
}, 60 * 1000);

/**
 * Register new admin
 * POST /api/admin/register
 */
export const registerAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });
    }

    // Prevent duplicate Donor or Admin registration
    const donorExists = await Donor.findOne({ email });
    if (donorExists) {
      return res.json({
        success: false,
        message: "This email is already registered as a Donor.",
      });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.json({ success: false, message: "Email already registered as Admin." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // New admins get default permission: manage_system_settings (1 permission = JuniorAdmin)
    const defaultPermissions = ["manage_system_settings"];
    const { role: calculatedRole } = calculateDynamicRole(defaultPermissions);

    const newAdmin = new Admin({
      name,
      email,
      password: hashedPassword,
      role: calculatedRole, // Auto-calculated from 1 permission = JuniorAdmin
      permissions: defaultPermissions,
      accessLevel: 6, // 1/18 permissions ≈ 6%
    });

    await newAdmin.save();

    return res.json({ success: true, message: "Admin registration successful! You have been assigned default system settings permission." });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ success: false, message: "Server error. Please try again." });
  }
};

/**
 * Admin login
 * POST /api/admin/login
 */
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: "Missing email or password." });

    // Prevent logging in if it's a Donor email
    const donorExists = await Donor.findOne({ email });
    if (donorExists)
      return res.status(401).json({ success: false, message: "This email is registered as a Donor. Use Donor login." });

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(401).json({ success: false, message: "Invalid credentials" });

    // Check if admin is active
    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "This admin account has been deactivated. Contact a SuperAdmin.",
      });
    }

    // 🔒 Check if account is locked
    const { isLocked, remainingTime } = checkIfLocked(admin);
    if (isLocked) {
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to too many failed login attempts. Try again in ${formatLockoutTime(remainingTime)}.`,
        lockoutRemaining: remainingTime,
      });
    }

    // If admin registered using Google (no password)
    if (!admin.password) {
      return res.status(400).json({
        success: false,
        message: "This account was registered with Google. Please log in using Google.",
      });
    }

    // Compare plain password with hashed password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      // Record failed attempt
      await recordFailedAttempt(admin);

      // Refresh admin from DB to get the latest lockoutUntil
      const updatedAdmin = await Admin.findOne({ email: email.toLowerCase() });
      const { isLocked: nowLocked, remainingTime: newRemaining } = checkIfLocked(updatedAdmin);

      if (nowLocked) {
        return res.status(429).json({
          success: false,
          message: `Too many failed login attempts. Account locked for ${formatLockoutTime(newRemaining)}.`,
          lockoutRemaining: newRemaining,
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
        attemptsRemaining: 5 - updatedAdmin.failedLoginAttempts,
      });
    }

    // ✅ Login successful - reset failed attempts
    await resetLoginAttempts(admin);

    // ✅ Generate JWT token for authentication
    const jwtToken = jwt.sign({ id: admin._id, role: "Admin" }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    // Calculate access level
    const maxPermissions = 15; // Total number of permissions available
    const accessLevel =
      admin.role === "SuperAdmin"
        ? 100
        : admin.permissions?.length === 0
        ? 0 // No permissions = 0% access
        : Math.round(((admin.permissions?.length || 0) / maxPermissions) * 100);

    // ✅ Login successful - Return token and admin data
    return res.json({
      success: true,
      message: "Admin login successful!",
      token: jwtToken,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions || [],
        accessLevel: accessLevel,
        avatar: admin.avatar || admin.profileImage || "",
        profileImage: admin.profileImage || admin.avatar || "",
        contactNumber: admin.contactNumber || "",
        address: admin.address || "",
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Server error. Please try again later." });
  }
};

/**
 * Refresh admin data
 * GET /api/admin/refresh-admin
 */
export const refreshAdminData = async (req, res) => {
  try {
    const adminId = req.userId;
    const admin = await Admin.findById(adminId);

    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found." });
    }

    // Calculate access level
    const maxPermissions = 15;
    const accessLevel =
      admin.role === "SuperAdmin"
        ? 100
        : admin.permissions?.length === 0
        ? 0 // No permissions = 0% access
        : Math.round(((admin.permissions?.length || 0) / maxPermissions) * 100);

    return res.json({
      success: true,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions || [],
        accessLevel: accessLevel,
        avatar: admin.avatar || admin.profileImage || "",
        profileImage: admin.profileImage || admin.avatar || "",
        contactNumber: admin.contactNumber || "",
        address: admin.address || "",
      },
    });
  } catch (error) {
    console.error("Refresh admin error:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * Send OTP for password reset
 * POST /api/admin/forgot-password
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email is required." });

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ success: false, message: "Admin email not found." });

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000);
    adminOtpStore[email] = { otp, expiresAt: Date.now() + 5 * 60 * 1000 }; // expires in 5 mins

    // Setup Nodemailer using env variables
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Admin Password Reset Code",
      text: `Your password reset code is: ${otp}. It will expire in 5 minutes.`,
    };

    await transporter.sendMail(mailOptions);

    return res.json({ success: true, message: "Verification code sent to your email." });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ success: false, message: "Error sending OTP." });
  }
};

/**
 * Verify OTP
 * POST /api/admin/verify-otp
 */
export const verifyOTP = (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp)
    return res.status(400).json({ success: false, message: "Email and OTP are required." });

  const record = adminOtpStore[email];
  if (!record)
    return res.status(400).json({ success: false, message: "No OTP found for this email." });

  if (Date.now() > record.expiresAt) {
    delete adminOtpStore[email];
    return res.status(400).json({ success: false, message: "OTP expired. Please request again." });
  }

  if (record.otp.toString() !== otp.toString())
    return res.status(400).json({ success: false, message: "Invalid OTP." });

  // ✅ OTP verified, delete after success
  delete adminOtpStore[email];

  return res.json({ success: true, message: "OTP verified successfully." });
};

/**
 * Reset password
 * POST /api/admin/reset-password
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword)
      return res.status(400).json({ success: false, message: "Email and new password required." });

    if (newPassword.length < 6)
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ success: false, message: "Admin not found." });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    admin.password = hashedPassword;
    await admin.save();

    delete adminOtpStore[email];

    return res.json({
      success: true,
      message: "Password reset successful! You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ success: false, message: "Error resetting password." });
  }
};

/**
 * Get admin profile
 * GET /api/admin/profile
 */
export const getAdminProfile = async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select("-password");
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    res.json({ success: true, admin });
  } catch (error) {
    console.error("Error fetching admin profile:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Update admin profile
 * PUT /api/admin/profile
 */
export const updateAdminProfile = async (req, res) => {
  try {
    const { email, name, profileImage, contactNumber, address, avatar } = req.body;

    console.log("📝 Admin profile update request:", { email, name, contactNumber, address });

    // Validate email
    if (!email || typeof email !== "string" || email.trim() === "") {
      console.log("❌ Email validation failed:", email);
      return res.status(400).json({ success: false, message: "Valid email is required" });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      console.log("❌ Admin not found:", email);
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    console.log("✅ Found admin:", admin.email);

    // Update fields - handles both Google Auth and regular signup
    if (name && typeof name === "string") {
      admin.name = name;
      console.log("📝 Updated name to:", name);
    }
    if (profileImage !== undefined) {
      admin.profileImage = profileImage;
      console.log("📝 Updated profileImage");
    }
    if (contactNumber !== undefined) {
      admin.contactNumber = contactNumber;
      console.log("📝 Updated contact to:", contactNumber);
    }
    if (address !== undefined) {
      admin.address = address;
      console.log("📝 Updated address to:", address);
    }
    if (avatar !== undefined) {
      admin.avatar = avatar;
      console.log("📝 Updated avatar");
    }

    await admin.save();
    console.log("✅ Admin saved to database");

    res.json({
      success: true,
      message: "Profile updated successfully",
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        profileImage: admin.profileImage,
        contactNumber: admin.contactNumber,
        address: admin.address,
        avatar: admin.avatar,
        createdAt: admin.createdAt,
      },
    });

    console.log("✅ Response sent successfully");
  } catch (error) {
    console.error("❌ Error updating admin profile:", error);
    res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
};

/**
 * Change admin password
 * PUT /api/admin/change-password
 */
export const changePassword = async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body;

    if (!email || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, current password, and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    if (!admin.password) {
      return res.status(400).json({
        success: false,
        message: "This account was registered with Google. Cannot change password.",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    admin.password = hashedPassword;
    await admin.save();

    res.json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * PUT /api/admin/set-initial-password
 * For Google OAuth users to set their initial password
 */
export const setInitialPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    // Check if admin already has a password (not a Google OAuth user)
    if (admin.password) {
      return res.status(400).json({
        success: false,
        message: "This account already has a password. Use change-password endpoint instead.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    admin.password = hashedPassword;
    await admin.save();

    res.json({ success: true, message: "Password set successfully" });
  } catch (error) {
    console.error("Error setting initial password:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
