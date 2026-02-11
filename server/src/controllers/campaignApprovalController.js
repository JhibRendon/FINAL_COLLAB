// controllers/campaignApprovalController.js
// Handles campaign approval, rejection, archiving, restoration, and deletion

import Campaign from "../models/Campaign.js";
import ActivityLog from "../models/ActivityLog.js";
import nodemailer from "nodemailer";

/**
 * Get all campaigns
 * GET /api/admin/campaigns
 */
export const getAllCampaigns = async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ createdAt: -1 });
    res.json({ success: true, campaigns });
  } catch (error) {
    console.error("Error fetching campaigns:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Approve campaign
 * PUT /api/admin/campaigns/:id/approve
 */
export const approveCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      { status: "Approved" },
      { new: true }
    );
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Campaign Approved",
      details: `Approved campaign: ${campaign.title}`,
      resourceType: "campaign",
      resourceId: campaign._id.toString(),
    });

    res.json({ success: true, message: "Campaign approved", campaign });
  } catch (error) {
    console.error("Error approving campaign:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Reject campaign
 * PUT /api/admin/campaigns/:id/reject
 */
export const rejectCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      { status: "Rejected" },
      { new: true }
    );
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Campaign Rejected",
      details: `Rejected campaign: ${campaign.title}`,
      resourceType: "campaign",
      resourceId: campaign._id.toString(),
    });

    res.json({ success: true, message: "Campaign rejected", campaign });
  } catch (error) {
    console.error("Error rejecting campaign:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Archive campaign (soft delete)
 * PUT /api/admin/campaigns/:id/archive
 */
export const archiveCampaign = async (req, res) => {
  try {
    const { archiveReason, adminId, adminName } = req.body;

    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      { status: "Archived" },
      { new: true }
    );
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: adminId || "system",
      userName: adminName || "Admin",
      action: "Campaign Archived",
      details: `Archived campaign: ${campaign.title}`,
      resourceType: "campaign",
      resourceId: campaign._id.toString(),
    });

    // Send email notification to campaign creator
    if (campaign.email) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: campaign.email,
          subject: `Campaign Archived: ${campaign.title}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #4f46e5;">Campaign Archive Notification</h2>
              <p>Dear Campaign Creator,</p>
              <p>We are writing to inform you that your campaign <strong>"${campaign.title}"</strong> has been archived by an administrator.</p>
              ${
                archiveReason
                  ? `<div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Reason for archiving:</strong></p>
                <p style="margin: 5px 0 0 0;">${archiveReason}</p>
              </div>`
                  : ""
              }
              <p>If you have any questions or concerns, please contact the administration.</p>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
              <p style="color: #6b7280; font-size: 12px;">This is an automated message from the Student Donation Drive Management System.</p>
            </div>
          `,
        };

        await transporter.sendMail(mailOptions);
        console.log(`Archive notification email sent to ${campaign.email}`);
      } catch (emailError) {
        console.error("Error sending archive notification email:", emailError);
        // Don't fail the archive operation if email fails
      }
    }

    res.json({ success: true, message: "Campaign archived", campaign });
  } catch (error) {
    console.error("Error archiving campaign:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Restore archived campaign
 * PUT /api/admin/campaigns/:id/restore
 */
export const restoreCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      { status: "Pending" },
      { new: true }
    );
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Campaign Restored",
      details: `Restored campaign: ${campaign.title}`,
      resourceType: "campaign",
      resourceId: campaign._id.toString(),
    });

    res.json({ success: true, message: "Campaign restored to Pending", campaign });
  } catch (error) {
    console.error("Error restoring campaign:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Permanently delete campaign
 * DELETE /api/admin/campaigns/:id
 */
export const deleteCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    // Only allow deletion of archived campaigns
    if (campaign.status !== "Archived") {
      return res.status(400).json({
        success: false,
        message: "Only archived campaigns can be permanently deleted",
      });
    }

    // Log activity before deletion
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Campaign Deleted",
      details: `Permanently deleted campaign: ${campaign.title}`,
      resourceType: "campaign",
      resourceId: campaign._id.toString(),
    });

    // Delete the campaign
    await Campaign.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: "Campaign permanently deleted" });
  } catch (error) {
    console.error("Error deleting campaign:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
