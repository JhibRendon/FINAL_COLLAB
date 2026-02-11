// routes/manualAuthRoute.js
import express from "express";
import * as manualAuthController from "../controllers/manualAuthController.js";

const router = express.Router();

// =============================
// 🔹 MANUAL REGISTER
// =============================
router.post("/register", manualAuthController.registerUser);

// =============================
// 🔹 MANUAL LOGIN
// =============================
router.post("/login", manualAuthController.loginUser);

export default router;
