import SuperAdmin from "../models/SuperAdmin.js";
import Admin from "../models/Admin.js";
import ActivityLog from "../models/ActivityLog.js";

export const getAllSuperAdmins = async (req, res) => {
  try {
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const superAdmins = await SuperAdmin.find().select("-password");

    return res.json({
      success: true,
      count: superAdmins.length,
      data: superAdmins,
    });
  } catch (error) {
    console.error("Error fetching SuperAdmins:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const deactivateSuperAdmin = async (req, res) => {
  try {
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (req.user.id === req.params.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account",
      });
    }

    const superAdmin = await SuperAdmin.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    // Log activity
    await ActivityLog.create({
      userName: requester.name,
      userType: "admin",
      action: "Deactivate SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin deactivated account for ${superAdmin.name}`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "SuperAdmin deactivated",
      data: superAdmin,
    });
  } catch (error) {
    console.error("Error deactivating SuperAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const activateSuperAdmin = async (req, res) => {
  try {
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const superAdmin = await SuperAdmin.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );

    // Log activity
    await ActivityLog.create({
      userName: requester.name,
      userType: "admin",
      action: "Activate SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin activated account for ${superAdmin.name}`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "SuperAdmin activated",
      data: superAdmin,
    });
  } catch (error) {
    console.error("Error activating SuperAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const convertAdminToSuperAdmin = async (req, res) => {
  try {
    // Verify the requester is a SuperAdmin
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return res.status(403).json({
        success: false,
        message: "Only SuperAdmins can perform this action",
      });
    }

    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Admin email is required",
      });
    }

    // Find the admin in Admin collection
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    // Check if already exists as SuperAdmin
    const existingSuperAdmin = await SuperAdmin.findOne({
      email: email.toLowerCase()
    });
    if (existingSuperAdmin) {
      return res.status(400).json({
        success: false,
        message: "This email already exists as a SuperAdmin",
      });
    }

    // Create new SuperAdmin entry with admin's data
    const newSuperAdmin = new SuperAdmin({
      name: admin.name,
      email: admin.email.toLowerCase(),
      password: admin.password, // Use the same password hash
      role: "SuperAdmin",
      permissions: [
        "create_campaign",
        "view_campaigns",
        "approve_campaign",
        "reject_campaign",
        "delete_campaign",
        "edit_campaign",
        "view_donations",
        "manage_donations",
        "create_admin",
        "view_admins",
        "edit_admin",
        "delete_admin",
        "view_donors",
        "manage_donors",
        "manage_categories",
        "view_activity_logs",
        "manage_system_settings",
      ],
      accessLevel: 100,
      profileImage: admin.profileImage || null,
      contactNumber: admin.contactNumber || "",
      address: admin.address || "",
      city: admin.city || "",
      zipCode: admin.zipCode || "",
      department: "System Administration",
      isActive: true,
    });

    await newSuperAdmin.save();

    // Log the conversion activity
    await ActivityLog.create({
      userName: requester.name,
      userType: "admin",
      userId: requester._id.toString(),
      action: "Convert Admin to SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin converted admin ${admin.name} (${admin.email}) to SuperAdmin role`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "Admin successfully converted to SuperAdmin",
      superAdmin: {
        id: newSuperAdmin._id,
        name: newSuperAdmin.name,
        email: newSuperAdmin.email,
        role: newSuperAdmin.role,
        accessLevel: newSuperAdmin.accessLevel,
      },
    });
  } catch (error) {
    console.error("Error converting admin to SuperAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again.",
    });
  }
};
