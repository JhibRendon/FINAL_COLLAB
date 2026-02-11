// controllers/donorManagementController.js
// Handles donor management operations

import Donor from "../models/Donor.js";
import Donation from "../models/Donation.js";
import ActivityLog from "../models/ActivityLog.js";

/**
 * Get all donors
 * GET /api/admin/donors
 */
export const getAllDonors = async (req, res) => {
  try {
    const donors = await Donor.find().select("-password").sort({ createdAt: -1 });

    // Get donation counts for each donor
    const donorsWithStats = await Promise.all(
      donors.map(async (donor) => {
        const donationCount = await Donation.countDocuments({ "donor.email": donor.email });
        const totalDonated = await Donation.aggregate([
          { $match: { "donor.email": donor.email } },
          { $group: { _id: null, total: { $sum: "$cashAmount" } } },
        ]);

        return {
          ...donor.toObject(),
          donationCount,
          totalDonated: totalDonated[0]?.total || 0,
        };
      })
    );

    res.json({ success: true, donors: donorsWithStats });
  } catch (error) {
    console.error("Error fetching donors:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get donor details by ID
 * GET /api/admin/donors/:id
 */
export const getDonorDetails = async (req, res) => {
  try {
    const donor = await Donor.findById(req.params.id).select("-password");
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    const donations = await Donation.find({ "donor.email": donor.email })
      .populate("driveId", "title category status")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      donor,
      donations,
      stats: {
        totalDonations: donations.length,
        totalAmount: donations.reduce((sum, d) => sum + (Number(d.cashAmount) || 0), 0),
      },
    });
  } catch (error) {
    console.error("Error fetching donor details:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Update donor information
 * PUT /api/admin/donors/:id
 */
export const updateDonor = async (req, res) => {
  try {
    const { name, contactNumber, address, isActive } = req.body;

    const donor = await Donor.findById(req.params.id);
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    if (name) donor.name = name;
    if (contactNumber !== undefined) donor.contactNumber = contactNumber;
    if (address !== undefined) donor.address = address;

    await donor.save();

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Donor Updated",
      details: `Updated donor: ${donor.email}`,
      resourceType: "donor",
      resourceId: donor._id.toString(),
    });

    res.json({ success: true, message: "Donor updated successfully", donor });
  } catch (error) {
    console.error("Error updating donor:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
