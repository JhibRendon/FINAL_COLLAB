import bcrypt from "bcryptjs";
import Donor from "../models/Donor.js";
import ActivityLog from "../models/ActivityLog.js";

export const getDonorProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const donor = await Donor.findById(id);

    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    res.json({
      success: true,
      donor: {
        _id: donor._id,
        donorId: donor._id,
        donorName: donor.name,
        donorEmail: donor.email,
        donorAvatar: donor.profileImage || donor.avatar || "",
        contactNumber: donor.contactNumber || "",
        address: donor.address || "",
        gender: donor.gender || "",
        birthday: donor.birthday || "",
        profileImage: donor.profileImage || "",
        avatar: donor.avatar || "",
      },
    });
  } catch (err) {
    console.error("Error fetching donor profile:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updateDonorProfile = async (req, res) => {
  try {
    const { email, name, contactNumber, address, avatar } = req.body;

    console.log("📝 Profile update request:", { email, name, contactNumber, address });

    // Validate email
    if (!email || typeof email !== "string" || email.trim() === "") {
      console.log("❌ Email validation failed:", email);
      return res.status(400).json({ success: false, message: "Valid email is required" });
    }

    const donor = await Donor.findOne({ email: email.toLowerCase() });
    if (!donor) {
      console.log("❌ Donor not found:", email);
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    console.log("✅ Found donor:", donor.email);

    // Update fields
    if (name && typeof name === "string") {
      donor.name = name;
      console.log("📝 Updated name to:", name);
    }
    if (contactNumber !== undefined) {
      donor.contactNumber = contactNumber;
      console.log("📝 Updated contact to:", contactNumber);
    }
    if (address !== undefined) {
      donor.address = address;
      console.log("📝 Updated address to:", address);
    }
    if (avatar !== undefined) {
      donor.avatar = avatar;
      console.log("📝 Updated avatar");
    }

    await donor.save();
    console.log("✅ Donor saved to database");

    // Log donor profile update
    await ActivityLog.create({
      userType: "donor",
      userId: donor._id.toString(),
      userName: donor.name,
      action: "Profile Updated",
      details: `Updated profile information for donor: ${donor.email}`,
      resourceType: "donor",
      resourceId: donor._id.toString(),
    });

    console.log("✅ Activity log created");

    res.json({
      success: true,
      message: "Profile updated successfully",
      donor: {
        _id: donor._id,
        name: donor.name,
        email: donor.email,
        contactNumber: donor.contactNumber,
        address: donor.address,
        avatar: donor.avatar,
        profileImage: donor.profileImage,
        createdAt: donor.createdAt,
      },
    });

    console.log("✅ Response sent successfully");
  } catch (error) {
    console.error("❌ Error updating donor profile:", error);
    res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
};

export const changeDonorPassword = async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body;

    if (!email || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, current password, and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    const donor = await Donor.findOne({ email: email.toLowerCase() });
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    if (!donor.password) {
      return res.status(400).json({
        success: false,
        message: "This account was registered with Google. Cannot change password.",
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, donor.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Update password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    donor.password = hashedPassword;
    await donor.save();

    res.json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * PUT /api/donor/set-initial-password
 * For Google OAuth users to set their initial password
 */
export const setDonorInitialPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const donor = await Donor.findOne({ email: email.toLowerCase() });
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    // Check if donor already has a password (not a Google OAuth user)
    if (donor.password) {
      return res.status(400).json({
        success: false,
        message: "This account already has a password. Use change-password endpoint instead.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    donor.password = hashedPassword;
    await donor.save();

    res.json({ success: true, message: "Password set successfully" });
  } catch (error) {
    console.error("Error setting initial password:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
