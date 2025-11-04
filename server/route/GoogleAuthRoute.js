// routes/googleAuthRoute.js
import express from "express";
import { OAuth2Client } from "google-auth-library";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const Admin = mongoose.model("Admin");
const Donor = mongoose.model("Donor");

const router = express.Router();
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// =============================
// 🔹 GOOGLE AUTH ENDPOINT
// =============================
router.post("/google", async (req, res) => {
  try {
    const { token, userType } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, message: "No token provided." });
    }

    // Verify Google token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture } = payload;

    console.log("Google user verified:", email);

    // 1. ADMIN LOGIN / REGISTER
    if (userType === "admin") {
      // Block admin registration if already a donor
      const donorExists = await Donor.findOne({ email });
      if (donorExists) {
        return res.status(403).json({
          success: false,
          message:
            "This email is already registered as a Donor. You cannot log in or register as an Admin.",
        });
      }

      let admin = await Admin.findOne({ email });

      if (!admin) {
        admin = new Admin({
          name,
          email,
          password: "google-auth", // password placeholder
          profileImage: picture || "",
        });
        await admin.save();
        console.log("New admin created:", email);
      }

      return res.status(200).json({
        success: true,
        userType: "admin",
        message: "Admin login successful.",
        user: {
          name: admin.name,
          email: admin.email,
          profileImage: admin.profileImage || picture,
        },
      });
    }

    // 2. DONOR LOGIN / REGISTER
    if (userType === "donor") {
      // Block donor registration if already an admin
      const adminExists = await Admin.findOne({ email });
      if (adminExists) {
        return res.status(403).json({
          success: false,
          message:
            "This email is already registered as an Admin. You cannot log in or register as a Donor.",
        });
      }

      let donor = await Donor.findOne({ email });

      if (!donor) {
        donor = new Donor({
          name,
          email,
          password: "google-auth", // placeholder
          profileImage: picture || "",
        });
        await donor.save();
        console.log("New donor created:", email);
      }

      return res.status(200).json({
        success: true,
        userType: "donor",
        message: "Donor login successful.",
        user: {
          name: donor.name,
          email: donor.email,
          profileImage: donor.profileImage || picture,
        },
      });
    }

    // 3. Invalid userType
    return res.status(400).json({
      success: false,
      message: "Invalid user type. Must be 'admin' or 'donor'.",
    });
  } catch (err) {
    console.error("Google Auth Error:", err.message);
    res.status(500).json({ success: false, message: "Google login failed." });
  }
});

export default router;
