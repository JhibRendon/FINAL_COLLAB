// routes/adminRoute.js
// Admin routes - orchestrates all admin-related endpoints with controllers
// THIS FILE NOW CONTAINS ONLY ROUTE DEFINITIONS (routes -> controllers)

import express from "express";
import { PERMISSIONS, ADMIN_ROLES } from "../models/Admin.js";
import authMiddleware from "../middleware/auth.js";
import {
  onlySuperAdmin,
  hasPermission,
} from "../middleware/authorize.js";

// Import all controllers
import * as adminAuthController from "../controllers/adminAuthController.js";
import * as adminDashboardController from "../controllers/adminDashboardController.js";
import * as campaignApprovalController from "../controllers/campaignApprovalController.js";
import * as categoryController from "../controllers/categoryController.js";
import * as donorManagementController from "../controllers/donorManagementController.js";
import * as reportStorageController from "../controllers/reportStorageController.js";
import * as adminController from "../controllers/adminController.js";

const router = express.Router();

// ======================
// AUTHENTICATION ROUTES
// ======================

router.post("/register", adminAuthController.registerAdmin);
router.post("/login", adminAuthController.loginAdmin);
router.get("/refresh-admin", authMiddleware, adminAuthController.refreshAdminData);
router.post("/forgot-password", adminAuthController.forgotPassword);
router.post("/verify-otp", adminAuthController.verifyOTP);
router.post("/reset-password", adminAuthController.resetPassword);

// ======================
// ADMIN PROFILE ROUTES
// ======================

router.get("/profile", adminAuthController.getAdminProfile);
router.put("/profile", authMiddleware, adminAuthController.updateAdminProfile);
router.put("/change-password", adminAuthController.changePassword);
router.put("/set-initial-password", authMiddleware, adminAuthController.setInitialPassword);

// ======================
// DASHBOARD & STATS
// ======================

router.get("/dashboard/stats", adminDashboardController.getDashboardStats);

// ======================
// CAMPAIGN MANAGEMENT
// ======================

router.get(
  "/campaigns",
  authMiddleware,
  hasPermission(PERMISSIONS.VIEW_CAMPAIGNS),
  campaignApprovalController.getAllCampaigns
);

router.put(
  "/campaigns/:id/approve",
  authMiddleware,
  hasPermission(PERMISSIONS.APPROVE_CAMPAIGN),
  campaignApprovalController.approveCampaign
);

router.put(
  "/campaigns/:id/reject",
  authMiddleware,
  hasPermission(PERMISSIONS.REJECT_CAMPAIGN),
  campaignApprovalController.rejectCampaign
);

router.put(
  "/campaigns/:id/archive",
  authMiddleware,
  hasPermission(PERMISSIONS.DELETE_CAMPAIGN),
  campaignApprovalController.archiveCampaign
);

router.put("/campaigns/:id/restore", campaignApprovalController.restoreCampaign);

router.delete(
  "/campaigns/:id",
  authMiddleware,
  hasPermission(PERMISSIONS.DELETE_CAMPAIGN),
  campaignApprovalController.deleteCampaign
);

// ======================
// REPORTS
// ======================

router.get("/reports/donations", authMiddleware, adminDashboardController.getDonationReports);
router.get("/reports/campaigns", authMiddleware, adminDashboardController.getCampaignReports);

// ======================
// CATEGORY MANAGEMENT
// ======================

router.get("/categories", categoryController.getAllCategories);
router.post("/categories", categoryController.createCategory);
router.put("/categories/:id", categoryController.updateCategory);
router.delete("/categories/:id", categoryController.deleteCategory);

// ======================
// ACTIVITY LOGS
// ======================

router.get("/activity-logs", adminDashboardController.getActivityLogs);

// ======================
// DONOR MANAGEMENT
// ======================

router.get("/donors", donorManagementController.getAllDonors);
router.get("/donors/:id", donorManagementController.getDonorDetails);
router.put("/donors/:id", donorManagementController.updateDonor);


// ======================
// RBAC - ADMIN MANAGEMENT
// ======================

router.get("/rbac/admins", authMiddleware, onlySuperAdmin, adminController.getAllAdmins);
router.get("/rbac/admins/:id", authMiddleware, onlySuperAdmin, adminController.getAdminById);
router.post("/rbac/admins", authMiddleware, onlySuperAdmin, adminController.createAdmin);
router.put("/rbac/admins/:id", authMiddleware, onlySuperAdmin, adminController.updateAdmin);
router.delete("/rbac/admins/:id", authMiddleware, onlySuperAdmin, adminController.deleteAdmin);

router.post(
  "/rbac/admins/:id/permissions/grant",
  authMiddleware,
  onlySuperAdmin,
  adminController.grantPermissions
);

router.post(
  "/rbac/admins/:id/permissions/revoke",
  authMiddleware,
  onlySuperAdmin,
  adminController.revokePermissions
);

router.get("/rbac/roles", authMiddleware, onlySuperAdmin, adminController.getAllRoles);
router.get(
  "/rbac/permissions",
  authMiddleware,
  onlySuperAdmin,
  adminController.getAvailablePermissions
);

// ======================
// ADMIN MANAGEMENT (SUPERADMIN)
// ======================

router.get("/all-admins", authMiddleware, onlySuperAdmin, adminController.getAllAdminsForManagement);
router.put("/update-admin-role/:adminId", authMiddleware, onlySuperAdmin, adminController.updateAdminRole);
router.put(
  "/update-admin-permissions/:adminId",
  authMiddleware,
  onlySuperAdmin,
  adminController.updateAdminPermissions
);
router.get(
  "/available-permissions",
  authMiddleware,
  onlySuperAdmin,
  adminController.getAvailablePermissionsForSelection
);
router.put(
  "/deactivate-admin/:adminId",
  authMiddleware,
  onlySuperAdmin,
  adminController.deactivateAdmin
);
router.put(
  "/activate-admin/:adminId",
  authMiddleware,
  onlySuperAdmin,
  adminController.activateAdmin
);

// ======================
// PDF REPORT STORAGE
// ======================

router.post("/reports/save-pdf", authMiddleware, reportStorageController.savePDFReport);
router.get("/reports/download-pdf/:reportId", authMiddleware, reportStorageController.downloadPDFReport);
router.get("/reports/history", authMiddleware, reportStorageController.getReportHistory);
router.delete("/reports/:reportId", authMiddleware, reportStorageController.deleteReport);

export default router;
