import express from "express";
import authMiddleware from "../middleware/auth.js";
import * as superAdminAuthController from "../controllers/superAdminAuthController.js";
import * as superAdminManagementController from "../controllers/superAdminManagementController.js";

const router = express.Router();


// ============================================
// SUPERADMIN AUTHENTICATION
// ============================================
router.post("/login", superAdminAuthController.loginSuperAdmin);
router.post("/register", authMiddleware, superAdminAuthController.registerSuperAdmin);
router.get("/profile", authMiddleware, superAdminAuthController.getSuperAdminProfile);
router.put("/profile", authMiddleware, superAdminAuthController.updateSuperAdminProfile);
router.post("/change-password", authMiddleware, superAdminAuthController.changeSuperAdminPassword);

// ============================================
// SUPERADMIN MANAGEMENT
// ============================================
router.get("/all", authMiddleware, superAdminManagementController.getAllSuperAdmins);
router.post("/deactivate/:id", authMiddleware, superAdminManagementController.deactivateSuperAdmin);
router.post("/activate/:id", authMiddleware, superAdminManagementController.activateSuperAdmin);
router.post("/convert-admin", authMiddleware, superAdminManagementController.convertAdminToSuperAdmin);

export default router;
