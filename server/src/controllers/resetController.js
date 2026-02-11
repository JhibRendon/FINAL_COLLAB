import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import Admin from "../models/Admin.js";
import Donor from "../models/Donor.js";
import ResetToken from "../models/ResetToken.js";

dotenv.config();

// Email setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send 4-digit reset code to user email
 * POST /api/reset/send-code
 * Body: { email, role }
 */
export const sendResetCode = async (req, res) => {
  try {
    const { email, role } = req.body;
    const Model = role === "admin" ? Admin : Donor;

    const user = await Model.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "Email not found" });
    }

    const code = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Store the reset token in the dedicated ResetToken collection
    const resetToken = new ResetToken({
      email: email,
      token: code,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000) // valid for 5 minutes
    });
    
    await resetToken.save();

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Password Reset Code",
      text: `Your reset code is ${code}. It expires in 5 minutes.`,
    });

    res.json({ success: true, message: "Reset code sent to email" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Verify reset code validity
 * POST /api/reset/verify-code
 * Body: { email, role, code }
 */
export const verifyResetCode = async (req, res) => {
  try {
    const { email, role, code } = req.body;

    // Find the reset token
    const resetToken = await ResetToken.findOne({ 
      email: email, 
      token: code,
      expiresAt: { $gt: new Date() } // Check if not expired
    });

    if (!resetToken) {
      return res.status(400).json({ message: "Invalid or expired code" });
    }

    res.json({ success: true, message: "Code verified successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Reset user password with new password
 * POST /api/reset/reset-password
 * Body: { email, role, newPassword }
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, role, newPassword } = req.body;
    const Model = role === "admin" ? Admin : Donor;

    const user = await Model.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify that a valid reset token exists
    const resetToken = await ResetToken.findOne({ 
      email: email,
      expiresAt: { $gt: new Date() } // Check if not expired
    });

    if (!resetToken) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    await user.save();

    // Delete the used reset token
    await ResetToken.deleteMany({ email: email });

    res.json({ success: true, message: "Password has been updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};