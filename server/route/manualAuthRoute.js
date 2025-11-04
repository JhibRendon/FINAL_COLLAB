// routes/manualAuthRoute.js
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import Admin from "../models/Admin.js";
import Donor from "../models/Donor.js";

dotenv.config();
const router = express.Router();

// =============================
// 🔹 MANUAL REGISTER
// =============================
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, userType } = req.body;

    if (!name || !email || !password || !userType) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    const Model = userType === "admin" ? Admin : Donor;

    // Check if user already exists
    const existingUser = await Model.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new Model({
      name,
      email,
      password: hashedPassword,
    });
    await newUser.save();

    res.status(201).json({
      success: true,
      message: `${userType} registered successfully.`,
      user: { name: newUser.name, email: newUser.email },
    });
  } catch (err) {
    console.error("Registration Error:", err.message);
    res.status(500).json({ success: false, message: "Server error during registration." });
  }
});

// =============================
// 🔹 MANUAL LOGIN
// =============================
router.post("/login", async (req, res) => {
  try {
    const { email, password, userType } = req.body;

    if (!email || !password || !userType) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    const Model = userType === "admin" ? Admin : Donor;

    // Find user
    const user = await Model.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid password." });
    }

    // Create token (optional)
    const token = jwt.sign(
      { id: user._id, email: user.email, role: userType },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: `${userType} login successful.`,
      token,
      user: { name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login Error:", err.message);
    res.status(500).json({ success: false, message: "Server error during login." });
  }
});

export default router;
