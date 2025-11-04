// route/donor_reg.js
import express from "express";
import bcrypt from "bcryptjs";
import Donor from "../models/Donor.js";
import Admin from "../models/Admin.js";

const router = express.Router();

// Register donor
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate inputs
    if (!name || !email || !password) {
      return res.json({ success: false, message: "All fields are required" });
    }

    // Check if email already exists in Admin collection
    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.json({
        success: false,
        message: "This email is already registered as an Admin. You cannot register as a Donor.",
      });
    }

    // Check if email already exists in Donor collection
    const existingDonor = await Donor.findOne({ email });
    if (existingDonor) {
      return res.json({
        success: false,
        message: "This email is already registered as a Donor.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new donor
    const newDonor = new Donor({
      name,
      email,
      password: hashedPassword,
    });

    await newDonor.save();
    res.json({ success: true, message: "Donor registration successful!" });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Login donor
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email exists in Admin collection
    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.json({
        success: false,
        message: "This email is registered as an Admin. Please log in through the Admin portal.",
      });
    }

    // Find donor
    const donor = await Donor.findOne({ email });
    if (!donor) {
      return res.json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, donor.password);
    if (!isMatch) {
      return res.json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Success
    res.json({
      success: true,
      message: "Donor login successful!",
      donor: {
        name: donor.name,
        email: donor.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
