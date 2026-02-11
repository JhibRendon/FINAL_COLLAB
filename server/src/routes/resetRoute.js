import express from "express";
import * as resetController from "../controllers/resetController.js";

const router = express.Router();

router.post("/send-code", resetController.sendResetCode);
router.post("/verify-code", resetController.verifyResetCode);
router.post("/reset-password", resetController.resetPassword);

export default router;
