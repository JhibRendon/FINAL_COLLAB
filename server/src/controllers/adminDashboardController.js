// controllers/adminDashboardController.js
// Handles admin dashboard statistics, reports, and analytics

import Campaign from "../models/Campaign.js";
import Donation from "../models/Donation.js";
import Donor from "../models/Donor.js";
import ActivityLog from "../models/ActivityLog.js";
import Admin from "../models/Admin.js";

/**
 * Get dashboard statistics
 * GET /api/admin/dashboard/stats
 */
export const getDashboardStats = async (req, res) => {
  try {
    const totalCampaigns = await Campaign.countDocuments();
    const totalDonors = await Donor.countDocuments();
    const activeCampaigns = await Campaign.countDocuments({ status: "Approved" });
    const pendingCampaigns = await Campaign.countDocuments({ status: "Pending" });

    // Get campaigns over time (last 7 months)
    const now = new Date();
    const sevenMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    const campaignsOverTime = await Campaign.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1 },
      },
    ]);

    // Get donations per category
    const donationsPerCategory = await Campaign.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get recent campaigns for status overview
    const recentCampaigns = await Campaign.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select("title category donationType createdAt status beneficiaryName");

    // Get recent donations
    const recentDonations = await Donation.find()
      .populate("driveId", "title category")
      .sort({ createdAt: -1 })
      .limit(10)
      .select("donor driveId type cashAmount goodsDescription createdAt");

    res.json({
      success: true,
      stats: {
        totalCampaigns,
        totalDonors,
        activeCampaigns,
        pendingCampaigns,
      },
      campaignsOverTime,
      donationsPerCategory,
      recentCampaigns,
      recentDonations,
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get donation reports
 * GET /api/admin/reports/donations
 */
export const getDonationReports = async (req, res) => {
  try {
    const { startDate, endDate, category, campaignId } = req.query;

    // Generate unique report ID
    const reportId = `RPT-DONATION-${Date.now()}`;

    let matchQuery = {};
    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }
    if (campaignId) matchQuery.driveId = campaignId;

    const donations = await Donation.find(matchQuery)
      .populate("driveId", "title category")
      .populate("donorId", "name email contactNumber address")
      .sort({ createdAt: -1 });

    // Filter by category if provided
    let filteredDonations = donations;
    if (category) {
      filteredDonations = donations.filter((d) => d.driveId?.category === category);
    }

    // Ensure cashAmount is numeric and properly formatted (NO HASHING)
    const processedDonations = filteredDonations.map((d) => {
      const obj = d.toObject();
      const cashAmt = parseFloat(String(obj.cashAmount || 0).replace(/[^\d.-]/g, "")) || 0;
      return {
        ...obj,
        cashAmount: cashAmt,
        _id: obj._id?.toString(),
        driveId: obj.driveId
          ? {
              ...obj.driveId,
              _id: obj.driveId._id?.toString(),
            }
          : null,
        donorId: obj.donorId
          ? {
              ...obj.donorId,
              _id: obj.donorId._id?.toString(),
            }
          : null,
      };
    });

    // Calculate totals with clean numbers
    const totalCash = filteredDonations.reduce((sum, d) => {
      const amount = parseFloat(String(d.cashAmount || 0).replace(/[^\d.-]/g, "")) || 0;
      return sum + (d.type?.toLowerCase().includes("cash") ? amount : 0);
    }, 0);

    const totalDonations = filteredDonations.length;
    const cashDonations = filteredDonations.filter((d) =>
      d.type?.toLowerCase().includes("cash")
    ).length;
    const goodsDonations = filteredDonations.filter((d) =>
      d.type?.toLowerCase().includes("goods")
    ).length;

    res.json({
      success: true,
      reportId,
      generatedAt: new Date().toISOString(),
      total: totalDonations,
      totalAmount: Math.round(totalCash * 100) / 100,
      averageAmount:
        Math.round((totalDonations > 0 ? totalCash / totalDonations : 0) * 100) / 100,
      summary: {
        totalDonations,
        totalCash: Math.round(totalCash * 100) / 100,
        cashDonations,
        goodsDonations,
      },
      donations: processedDonations,
    });
  } catch (error) {
    console.error("Error fetching donation reports:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get campaign reports
 * GET /api/admin/reports/campaigns
 */
export const getCampaignReports = async (req, res) => {
  try {
    const { startDate, endDate, status, category } = req.query;

    // Generate unique report ID
    const reportId = `RPT-CAMPAIGN-${Date.now()}`;

    let matchQuery = {};
    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }
    if (status) matchQuery.status = status;
    if (category) matchQuery.category = category;

    const campaigns = await Campaign.find(matchQuery).sort({ createdAt: -1 });

    // Process campaigns to ensure all numeric values are clean (NO HASHING)
    const processedCampaigns = campaigns.map((c) => {
      const obj = c.toObject();
      const goalAmt = parseFloat(String(obj.goalAmount || 0).replace(/[^\d.-]/g, "")) || 0;
      const currentAmt = parseFloat(String(obj.currentAmount || 0).replace(/[^\d.-]/g, "")) || 0;
      const progress = goalAmt > 0 ? (currentAmt / goalAmt) * 100 : 0;

      return {
        ...obj,
        goalAmount: Math.round(goalAmt * 100) / 100,
        currentAmount: Math.round(currentAmt * 100) / 100,
        progressPercentage: Math.round(progress * 100) / 100,
        _id: obj._id?.toString(),
      };
    });

    const totalCampaigns = campaigns.length;
    const totalGoal = Math.round(
      campaigns.reduce((sum, c) => {
        const amt = parseFloat(String(c.goalAmount || 0).replace(/[^\d.-]/g, "")) || 0;
        return sum + amt;
      }, 0) * 100
    ) / 100;

    const totalRaised = Math.round(
      campaigns.reduce((sum, c) => {
        const amt = parseFloat(String(c.currentAmount || 0).replace(/[^\d.-]/g, "")) || 0;
        return sum + amt;
      }, 0) * 100
    ) / 100;

    const approvedCampaigns = campaigns.filter((c) => c.status === "Approved").length;
    const pendingCampaigns = campaigns.filter((c) => c.status === "Pending").length;
    const completionRate =
      totalGoal > 0 ? Math.round((totalRaised / totalGoal) * 10000) / 100 : 0;

    res.json({
      success: true,
      reportId,
      generatedAt: new Date().toISOString(),
      total: totalCampaigns,
      totalGoal,
      totalRaised,
      averageGoal:
        totalCampaigns > 0 ? Math.round((totalGoal / totalCampaigns) * 100) / 100 : 0,
      summary: {
        totalCampaigns,
        totalGoal,
        totalRaised,
        approvedCampaigns,
        pendingCampaigns,
        completionRate,
      },
      campaigns: processedCampaigns,
    });
  } catch (error) {
    console.error("Error fetching campaign reports:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get activity logs
 * GET /api/admin/activity-logs
 */
export const getActivityLogs = async (req, res) => {
  try {
    const { userType, resourceType, startDate, endDate, limit = 100 } = req.query;

    let matchQuery = {};
    if (userType) matchQuery.userType = userType;
    if (resourceType) matchQuery.resourceType = resourceType;
    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }

    const logs = await ActivityLog.find(matchQuery)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    // Enhance logs with user profile images
    const enhancedLogs = await Promise.all(
      logs.map(async (log) => {
        let userImage = null;

        try {
          // Skip if userId is "system" or empty
          if (log.userId === "system" || !log.userId) {
            return {
              ...log.toObject(),
              userImage: null,
            };
          }

          if (log.userType === "admin") {
            const admin = await Admin.findById(log.userId).select("profileImage avatar name");
            userImage = admin?.profileImage || admin?.avatar || null;
          } else if (log.userType === "donor") {
            const donor = await Donor.findById(log.userId).select(
              "avatar profileImage name"
            );
            userImage = donor?.avatar || donor?.profileImage || null;
          }
        } catch (err) {
          // Silently skip errors for invalid ObjectIds
        }

        return {
          ...log.toObject(),
          userImage: userImage,
        };
      })
    );

    res.json({ success: true, logs: enhancedLogs });
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
