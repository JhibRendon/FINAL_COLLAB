// route/admin_reg.js
import express from "express";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import Admin from "../models/Admin.js";
import Donor from "../models/Donor.js";

const router = express.Router();

// Temporary OTP store (optional: replace with DB later)
const adminOtpStore = {};

// ADMIN REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.json({ success: false, message: "All fields are required" });
    }

    const donorExists = await Donor.findOne({ email });
    if (donorExists) {
      return res.json({
        success: false,
        message:
          "This email is already registered as a Donor. You cannot register as an Admin.",
      });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.json({ success: false, message: "Email already registered as Admin" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newAdmin = new Admin({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });

    await newAdmin.save();

    return res.json({
      success: true,
      message: "Admin registration successful!",
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Server error. Please try again." });
  }
});

// ADMIN LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.json({ success: false, message: "Missing email or password" });
    }

    const donorExists = await Donor.findOne({ email });
    if (donorExists) {
      return res.json({
        success: false,
        message:
          "This email is registered as a Donor. Please log in through the Donor portal.",
      });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.json({ success: false, message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Invalid credentials" });
    }

    return res.json({
      success: true,
      message: "Admin login successful!",
      admin: {
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

//
// ADMIN FORGOT PASSWORD (Step 1: Send OTP)
//
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin email not found!" });
    }

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000);

    // Save OTP temporarily (can expire after 5 mins)
    adminOtpStore[email] = { otp, expiresAt: Date.now() + 5 * 60 * 1000 };

    // Setup Nodemailer
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "wenwensapsap@gmail.com",
        pass: "zogk xgbq cavc asjc", 
      },
    });

    const mailOptions = {
      from: "wenwensapsap@gmail.com",
      to: email,
      subject: "Admin Password Reset Code",
      text: `Your password reset code is: ${otp}`,
    };

    await transporter.sendMail(mailOptions);

    return res.json({
      success: true,
      message: "Verification code sent to your email!",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ success: false, message: "Error sending OTP." });
  }
});

//
// ADMIN VERIFY OTP (Step 2)
//
router.post("/verify-otp", (req, res) => {
  const { email, otp } = req.body;
  const record = adminOtpStore[email];

  if (!record) {
    return res.status(400).json({ success: false, message: "No OTP found for this email." });
  }

  // Check expiration
  if (Date.now() > record.expiresAt) {
    delete adminOtpStore[email];
    return res.status(400).json({ success: false, message: "OTP expired. Please request again." });
  }

  if (record.otp.toString() !== otp) {
    return res.status(400).json({ success: false, message: "Invalid OTP." });
  }

  return res.json({ success: true, message: "OTP verified successfully!" });
});

//
// ADMIN RESET PASSWORD (Step 3)
//
router.post("/reset-password", async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await Admin.updateOne({ email }, { password: hashedPassword });

    // Remove OTP from memory
    delete adminOtpStore[email];

    return res.json({ success: true, message: "Password reset successful!" });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ success: false, message: "Error resetting password." });
  }
});

export default router;
