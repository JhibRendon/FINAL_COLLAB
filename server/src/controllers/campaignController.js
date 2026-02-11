import Campaign from "../models/Campaign.js";

/**
 * DEPRECATED CONTROLLER
 * This controller is being phased out. Most functions have been migrated to:
 * - campaignExploreController.js (donor campaign browsing)
 * - campaignApprovalController.js (admin campaign management)
 * - donationController.js (public campaign submission)
 * 
 * Remaining function:
 * - createCampaign() - Kept for backward compatibility
 */

/**
 * Create a new campaign (PUBLIC - No authentication required)
 * This creates a campaign that requires admin approval before appearing
 * 
 * DEPRECATED: Use donationController.submitCampaign instead
 * POST /api/donor/create (legacy endpoint for backward compatibility)
 * 
 * @param {Object} req - Express request with campaign data in body
 * @param {Object} res - Express response
 * 
 * @deprecated Use POST /api/donor/submit-campaign instead
 */
export const createCampaign = async (req, res) => {
  try {
    const campaignData = req.body;

    console.log('📝 Campaign creation request received:');
    console.log('- Donation Type:', campaignData.donationType);
    console.log('- Campaign data keys:', Object.keys(campaignData));
    console.log('- Full campaign data:', JSON.stringify(campaignData, null, 2));

    // Validate required fields based on donation type
    if (!campaignData.title) {
      console.warn('❌ Validation failed: title is required');
      return res.status(400).json({ success: false, message: "Campaign title is required" });
    }
    if (!campaignData.shortDescription) {
      console.warn('❌ Validation failed: shortDescription is required');
      return res.status(400).json({ success: false, message: "Short description is required" });
    }
    if (!campaignData.fullDescription) {
      console.warn('❌ Validation failed: fullDescription is required');
      return res.status(400).json({ success: false, message: "Full description is required" });
    }
    if (!campaignData.donationType) {
      console.warn('❌ Validation failed: donationType is required');
      return res.status(400).json({ success: false, message: "Donation type is required" });
    }
    if (!campaignData.campaignPhoto) {
      console.warn('❌ Validation failed: campaignPhoto is required');
      return res.status(400).json({ success: false, message: "Campaign photo is required" });
    }
    if (!campaignData.beneficiaryName) {
      console.warn('❌ Validation failed: beneficiaryName is required');
      return res.status(400).json({ success: false, message: "Beneficiary name is required" });
    }
    if (!campaignData.email) {
      console.warn('❌ Validation failed: email is required');
      return res.status(400).json({ success: false, message: "Email is required" });
    }
    if (!campaignData.contactNumber) {
      console.warn('❌ Validation failed: contactNumber is required');
      return res.status(400).json({ success: false, message: "Contact number is required" });
    }

    console.log('✓ Basic validation passed');

    // Validate donation type specific fields
    if (campaignData.donationType === "Cash") {
      console.log('Validating Cash donation fields...');
      if (!campaignData.goalAmount) {
        console.warn('❌ Cash validation failed: goalAmount is required');
        return res.status(400).json({ success: false, message: "Goal amount is required for Cash donations" });
      }
      if (!campaignData.gcashName) {
        console.warn('❌ Cash validation failed: gcashName is required');
        return res.status(400).json({ success: false, message: "GCash name is required for Cash donations" });
      }
      if (!campaignData.gcashNumber) {
        console.warn('❌ Cash validation failed: gcashNumber is required');
        return res.status(400).json({ success: false, message: "GCash number is required for Cash donations" });
      }
      if (!campaignData.gcashQr) {
        console.warn('❌ Cash validation failed: gcashQr is required');
        return res.status(400).json({ success: false, message: "GCash QR code is required for Cash donations" });
      }
      console.log('✓ Cash donation validation passed');
    }
    
    if (campaignData.donationType === "In-Kind") {
      console.log('Validating In-Kind donation fields...');
      console.log('- acceptedGoods:', campaignData.acceptedGoods);
      console.log('- goodsPhoto:', campaignData.goodsPhoto);
      if (!campaignData.acceptedGoods) {
        console.warn('❌ In-Kind validation failed: acceptedGoods is required');
        return res.status(400).json({ success: false, message: "Accepted goods description is required for In-Kind donations" });
      }
      if (!campaignData.goodsPhoto) {
        console.warn('❌ In-Kind validation failed: goodsPhoto is required');
        return res.status(400).json({ success: false, message: "Goods photo is required for In-Kind donations" });
      }
      console.log('✓ In-Kind donation validation passed');
    }

    if (campaignData.donationType === "Services") {
      console.log('Validating Services donation fields...');
      if (!campaignData.acceptedGoods) {
        console.warn('❌ Services validation failed: acceptedGoods is required');
        return res.status(400).json({ success: false, message: "Services description is required for Services donations" });
      }
      console.log('✓ Services donation validation passed');
    }

    console.log('✓ All validations passed');

    // Convert number fields
    if (campaignData.goalAmount) campaignData.goalAmount = Number(campaignData.goalAmount);

    // Explicitly set status to Pending (requires admin approval)
    campaignData.status = "Pending";

    const newCampaign = await Campaign.create(campaignData);
    
    console.log('✅ Campaign created with ID:', newCampaign._id);
    
    res.status(201).json({ success: true, campaign: newCampaign });
  } catch (error) {
    console.error("❌ Error creating campaign:", error.message);
    console.error(error);
    res.status(500).json({ success: false, message: error.message || "Failed to create campaign" });
  }
};

/**
 * DEPRECATED FUNCTIONS - These have been moved to other controllers:
 * 
 * getAllCampaigns() → campaignApprovalController.getAllCampaigns()
 * getCampaignById() → campaignExploreController.getCampaignById()
 * 
 * See the refactored controllers for current implementations.
 */
