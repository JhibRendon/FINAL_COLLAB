import Campaign from "../models/Campaign.js";
import Donation from "../models/Donation.js";
import Donor from "../models/Donor.js";
import ActivityLog from "../models/ActivityLog.js";
import Notification from "../models/Notification.js";

export const submitDonation = async (req, res) => {
  try {
    const { driveId, type, cashAmount, goodsDescription, goodsPhoto, gcashReceipt, donor, deliveryDate } = req.body;

    if (!driveId || !donor || !donor.email) {
      return res.status(400).json({ success: false, message: "Missing required donation data" });
    }

    // Find donor by email to get donorId
    const donorDoc = await Donor.findOne({ email: donor.email.toLowerCase() });
    if (!donorDoc) {
      return res.status(400).json({ success: false, message: "Donor not found" });
    }

    // Get campaign to check current amount
    const campaign = await Campaign.findById(driveId);
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    const donation = new Donation({
      driveId,
      type,
      cashAmount: cashAmount || 0,
      goodsDescription: goodsDescription || "",
      goodsPhoto: goodsPhoto || "",
      gcashReceipt: gcashReceipt || "",
      donor,
      donorId: donorDoc._id,
      deliveryDate: deliveryDate || null,
      status: "Pending", // Default status
    });

    await donation.save();

    // Log donor donation
    await ActivityLog.create({
      userType: "donor",
      userId: donorDoc._id.toString(),
      userName: donorDoc.name,
      action: "Donation Submitted",
      details: `Donated to campaign: ${campaign.title} | Amount: ${cashAmount || 0}`,
      resourceType: "donation",
      resourceId: donation._id.toString(),
    });

    // Create notification for donor
    try {
      const notification = await Notification.create({
        donorId: donorDoc._id.toString(),
        message: `Your donation to '${campaign.title}' was submitted successfully!`,
        type: "success"
      });
      console.log("[DEBUG] Notification created:", notification);
    } catch (notifErr) {
      console.error("[DEBUG] Error creating notification:", notifErr);
    }

    // Update campaign's currentAmount if cash donation
    let updatedCampaign;
    if (cashAmount && cashAmount > 0) {
      updatedCampaign = await Campaign.findByIdAndUpdate(
        driveId,
        { $inc: { currentAmount: cashAmount } },
        { new: true }
      );
    } else {
      updatedCampaign = campaign;
    }

    // Check if campaign is now fully funded (currentAmount >= goalAmount)
    // If so, update all donations for this campaign to "Complete"
    if (updatedCampaign.goalAmount && updatedCampaign.currentAmount >= updatedCampaign.goalAmount) {
      await Donation.updateMany(
        { driveId: driveId },
        { $set: { status: "Complete" } }
      );
    }

    res.json({ success: true, message: "Donation submitted successfully!" });
  } catch (err) {
    console.error("Error submitting donation:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getDonorDonationHistory = async (req, res) => {
  try {
    const { donorEmail } = req.params;
    const donations = await Donation.find({ "donor.email": donorEmail })
      .populate("driveId", "title image shortDescription deadline donationType goalAmount currentAmount category beneficiaryName")
      .sort({ createdAt: -1 }); // Most recent first

    // Update donation status based on campaign completion
    for (let donation of donations) {
      if (donation.driveId && donation.driveId.goalAmount && donation.driveId.currentAmount) {
        // If campaign is fully funded, set status to Complete
        if (donation.driveId.currentAmount >= donation.driveId.goalAmount) {
          if (donation.status !== "Complete") {
            donation.status = "Complete";
            await donation.save();
          }
        }
      }
    }

    res.json(donations);
  } catch (err) {
    console.error("Error fetching donor donations:", err);
    res.status(500).json({ message: "Server error while fetching donations" });
  }
};

export const submitCampaign = async (req, res) => {
  try {
    const {
      title,
      shortDescription,
      fullDescription,
      goalAmount,
      category,
      donationType,
      isHighPriority,
      campaignPhoto,
      gcashName,
      gcashNumber,
      gcashQr,
      bankName,
      bankNumber,
      paypalLink,
      acceptedGoods,
      goodsPhoto,
      beneficiaryName,
      email,
      contactNumber,
    } = req.body;

    // Validate required fields
    if (!title || !shortDescription || !fullDescription || !beneficiaryName || !email || !contactNumber) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: title, shortDescription, fullDescription, beneficiaryName, email, contactNumber"
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address" });
    }

    // Validate goal amount for Cash donations
    if (donationType === "Cash" && (!goalAmount || goalAmount <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Goal amount is required and must be greater than 0 for Cash donations"
      });
    }

    // Create new campaign
    const newCampaign = new Campaign({
      title: title.trim(),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      goalAmount: goalAmount || null,
      category: category || "Community",
      donationType: donationType || "Cash",
      isHighPriority: isHighPriority || false,
      campaignPhoto: campaignPhoto || null,
      gcashName: gcashName || null,
      gcashNumber: gcashNumber || null,
      gcashQr: gcashQr || null,
      bankName: bankName || null,
      bankNumber: bankNumber || null,
      paypalLink: paypalLink || null,
      acceptedGoods: acceptedGoods || null,
      goodsPhoto: goodsPhoto || null,
      beneficiaryName: beneficiaryName.trim(),
      email: email.toLowerCase().trim(),
      contactNumber: contactNumber.trim(),
      status: "Pending", // New campaigns start as Pending
      currentAmount: 0,
      donors: 0,
    });

    await newCampaign.save();

    // Log campaign submission
    await ActivityLog.create({
      userType: "public",
      userId: "anonymous",
      userName: beneficiaryName,
      action: "Campaign Submitted",
      details: `New campaign submitted: ${title} by ${email}`,
      resourceType: "campaign",
      resourceId: newCampaign._id.toString(),
    });

    res.status(201).json({
      success: true,
      message: "Campaign submitted successfully! It will be reviewed by our admins.",
      campaign: {
        _id: newCampaign._id,
        title: newCampaign.title,
        shortDescription: newCampaign.shortDescription,
        fullDescription: newCampaign.fullDescription,
        goalAmount: newCampaign.goalAmount,
        category: newCampaign.category,
        donationType: newCampaign.donationType,
        beneficiaryName: newCampaign.beneficiaryName,
        email: newCampaign.email,
        contactNumber: newCampaign.contactNumber,
        status: newCampaign.status,
        createdAt: newCampaign.createdAt,
      },
    });
  } catch (err) {
    console.error("Error submitting campaign:", err);
    res.status(500).json({ success: false, message: "Server error while submitting campaign" });
  }
};
