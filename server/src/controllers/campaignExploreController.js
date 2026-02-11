import Campaign from "../models/Campaign.js";
import Donation from "../models/Donation.js";
import Category from "../models/Category.js";

export const getApprovedCampaigns = async (req, res) => {
  try {
    // Get donor email from query parameter
    const donorEmail = req.query.donorEmail;

    // Only show approved campaigns (admin must approve first)
    // AND only show campaigns that are NOT fully funded (currentAmount < goalAmount)
    let allCampaigns = await Campaign.find({ status: "Approved" });

    // Filter out fully funded campaigns (currentAmount >= goalAmount)
    let campaigns = allCampaigns.filter(campaign => {
      // If no goal amount or goal is 0, always show
      if (!campaign.goalAmount || campaign.goalAmount === 0) {
        return true;
      }
      // Only show if currentAmount < goalAmount
      const currentAmount = campaign.currentAmount || 0;
      return currentAmount < campaign.goalAmount;
    });

    // If donor email is provided, filter out campaigns they've already donated to
    if (donorEmail) {
      // Find all campaign IDs the donor has donated to
      const donations = await Donation.find({
        "donor.email": donorEmail.toLowerCase()
      });

      // Extract campaign IDs, filtering out any null/undefined values
      const donatedCampaignIds = donations
        .filter(d => d.driveId) // Only include donations with valid driveId
        .map(d => d.driveId.toString());

      // Filter out campaigns the donor has already donated to
      campaigns = campaigns.filter(campaign =>
        !donatedCampaignIds.includes(campaign._id.toString())
      );
    }

    res.json(campaigns);
  } catch (err) {
    console.error("Error fetching campaigns:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getCampaignById = async (req, res) => {
  try {
    const { id } = req.params;
    const campaign = await Campaign.findById(id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    res.json(campaign);
  } catch (err) {
    console.error("Error fetching campaign:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Add import for Category model at the top
// Need to add this to the imports at the top of the file
// import Category from "../models/Category.js";

export const getAllCategories = async (req, res) => {
  try {
    // Get all categories that are active
    const categories = await Category.find({}).sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    console.error("Error fetching categories:", err);
    res.status(500).json({ message: "Server error" });
  }
};
