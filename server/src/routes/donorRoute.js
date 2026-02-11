import express from "express";
import * as donorAuthController from "../controllers/donorAuthController.js";
import * as donorProfileController from "../controllers/donorProfileController.js";
import * as campaignExploreController from "../controllers/campaignExploreController.js";
import * as donationController from "../controllers/donationController.js";

const router = express.Router();

// ======================
// DONOR AUTH ROUTES
// ======================
router.post("/register", donorAuthController.registerDonor);
router.post("/login", donorAuthController.loginDonor);

// ======================
// CAMPAIGN EXPLORATION ROUTES
// ======================
router.get("/explore", campaignExploreController.getApprovedCampaigns);
router.get("/campaigns/:id", campaignExploreController.getCampaignById);
router.get("/categories", campaignExploreController.getAllCategories);

// ======================
// DONATION ROUTES
// ======================
router.post("/donations", donationController.submitDonation);
router.get("/donations/:donorEmail", donationController.getDonorDonationHistory);
router.post("/submit-campaign", donationController.submitCampaign);

// ======================
// DONOR PROFILE ROUTES
// ======================
router.get("/profile/:id", donorProfileController.getDonorProfile);
router.put("/profile", donorProfileController.updateDonorProfile);
router.put("/change-password", donorProfileController.changeDonorPassword);
router.put("/set-initial-password", donorProfileController.setDonorInitialPassword);

export default router;
