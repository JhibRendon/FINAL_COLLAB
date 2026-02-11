// routes/googleAuthRoute.js
import express from "express";
import * as googleAuthController from "../controllers/googleAuthController.js";

const router = express.Router();

router.post("/google", googleAuthController.handleGoogleAuth);

export default router;
