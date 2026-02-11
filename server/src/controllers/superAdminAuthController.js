import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import SuperAdmin from "../models/SuperAdmin.js";
import Admin, { PERMISSIONS } from "../models/Admin.js";
import ActivityLog from "../models/ActivityLog.js";
import {
  checkIfLocked,
  recordFailedAttempt,
  resetLoginAttempts,
  formatLockoutTime,
} from "../utils/loginSecurity.js";

dotenv.config();

export const loginSuperAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Try to find SuperAdmin in SuperAdmin collection first
    let superAdmin = await SuperAdmin.findOne({ email: email.toLowerCase() });

    // If not found in SuperAdmin collection, check Admin collection for SuperAdmin role
    if (!superAdmin) {
      const adminSuperAdmin = await Admin.findOne({
        email: email.toLowerCase(),
        role: "SuperAdmin"
      });

      if (adminSuperAdmin) {
        superAdmin = adminSuperAdmin;
      }
    }

    if (!superAdmin) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Check if account is active
    if (!superAdmin.isActive && superAdmin.isActive !== undefined) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated",
      });
    }

    // 🔒 Check if account is locked
    const { isLocked, remainingTime } = checkIfLocked(superAdmin);
    if (isLocked) {
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to too many failed login attempts. Try again in ${formatLockoutTime(remainingTime)}.`,
        lockoutRemaining: remainingTime,
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, superAdmin.password);
    if (!isPasswordValid) {
      // Record failed attempt
      await recordFailedAttempt(superAdmin);

      // Refresh superAdmin from DB to get the latest lockoutUntil
      let updatedSuperAdmin = await SuperAdmin.findOne({ email: email.toLowerCase() });
      if (!updatedSuperAdmin) {
        updatedSuperAdmin = await Admin.findOne({
          email: email.toLowerCase(),
          role: "SuperAdmin"
        });
      }

      const { isLocked: nowLocked, remainingTime: newRemaining } = checkIfLocked(updatedSuperAdmin);

      if (nowLocked) {
        return res.status(429).json({
          success: false,
          message: `Too many failed login attempts. Account locked for ${formatLockoutTime(newRemaining)}.`,
          lockoutRemaining: newRemaining,
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
        attemptsRemaining: 5 - updatedSuperAdmin.failedLoginAttempts,
      });
    }

    // ✅ Login successful - reset failed attempts
    await resetLoginAttempts(superAdmin);

    // Generate JWT token
    if (!process.env.JWT_SECRET) {
      console.error("❌ FATAL ERROR: JWT_SECRET not set in .env file");
      return res.status(500).json({ message: "Server configuration error" });
    }
    const token = jwt.sign(
      { id: superAdmin._id, role: "SuperAdmin", email: superAdmin.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Update last login
    if (superAdmin.updateOne && typeof superAdmin.updateOne === 'function') {
      // If it's a Mongoose document, use save
      superAdmin.lastLogin = new Date();
      await superAdmin.save();
    } else {
      // Fallback: use findByIdAndUpdate
      await Admin.findByIdAndUpdate(superAdmin._id, {
        lastLogin: new Date(),
      });
    }

    // Log activity
    await ActivityLog.create({
      userName: superAdmin.name,
      userType: "admin",
      userId: superAdmin._id.toString(),
      action: "Login",
      resourceType: "system",
      details: `SuperAdmin ${superAdmin.name} logged in`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "Login successful",
      token,
      admin: {
        id: superAdmin._id,
        name: superAdmin.name,
        email: superAdmin.email,
        role: superAdmin.role || "SuperAdmin",
        permissions: superAdmin.permissions || Object.values(PERMISSIONS),
        permissionCount: (superAdmin.permissions || Object.values(PERMISSIONS)).length,
        tierLevel: superAdmin.tierLevel || 4,
        profileImage: superAdmin.profileImage,
        accessLevel: 100,
      },
    });
  } catch (error) {
    console.error("SuperAdmin login error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again.",
    });
  }
};

export const registerSuperAdmin = async (req, res) => {
  try {
    // Verify the user is a SuperAdmin
    const existingSuperAdmin = await SuperAdmin.findById(req.user.id);
    if (!existingSuperAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only SuperAdmins can register new SuperAdmins",
      });
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    // Check if email already exists
    const existingEmail = await SuperAdmin.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: "Email already registered as SuperAdmin",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // ============================================
    // Create new SuperAdmin with ALL PERMISSIONS
    // ============================================
    const allPermissions = Object.values(PERMISSIONS); // Get all 18 permissions

    const newSuperAdmin = new SuperAdmin({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      permissions: allPermissions, // Explicitly set all permissions
      accessLevel: 100,             // 100% access
      tierLevel: 4,                 // Tier 4 (SuperAdmin)
    });

    await newSuperAdmin.save();

    // Log activity
    await ActivityLog.create({
      userName: existingSuperAdmin.name,
      userType: "admin",
      action: "Create SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin created new SuperAdmin account for ${name} with full permissions (${allPermissions.length}/18)`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "SuperAdmin registration successful - Full permissions granted",
      superAdmin: {
        id: newSuperAdmin._id,
        name: newSuperAdmin.name,
        email: newSuperAdmin.email,
        role: newSuperAdmin.role,
        permissionCount: allPermissions.length,
        tierLevel: 4,
        accessLevel: 100,
      },
    });
  } catch (error) {
    console.error("SuperAdmin registration error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again.",
    });
  }
};

export const getSuperAdminProfile = async (req, res) => {
  try {
    const superAdmin = await SuperAdmin.findById(req.user.id).select(
      "-password"
    );

    if (!superAdmin) {
      return res.status(404).json({
        success: false,
        message: "SuperAdmin not found",
      });
    }

    // Ensure permissions are populated
    const permissions = superAdmin.permissions && superAdmin.permissions.length > 0 
      ? superAdmin.permissions 
      : Object.values(PERMISSIONS);

    return res.json({
      success: true,
      data: {
        ...superAdmin.toObject(),
        permissions,
        permissionCount: permissions.length,
        tierLevel: superAdmin.tierLevel || 4,
        accessLevel: 100,
      },
    });
  } catch (error) {
    console.error("Error fetching profile:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const updateSuperAdminProfile = async (req, res) => {
  try {
    const { name, contactNumber, address, city, zipCode, profileImage } =
      req.body;

    const superAdmin = await SuperAdmin.findByIdAndUpdate(
      req.user.id,
      {
        name,
        contactNumber,
        address,
        city,
        zipCode,
        profileImage,
      },
      { new: true }
    ).select("-password");

    // Log activity
    await ActivityLog.create({
      userName: superAdmin.name,
      userType: "admin",
      action: "Update Profile",
      resourceType: "system",
      details: `SuperAdmin updated profile`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "Profile updated successfully",
      data: superAdmin,
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const changeSuperAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const superAdmin = await SuperAdmin.findById(req.user.id);
    if (!superAdmin) {
      return res.status(404).json({
        success: false,
        message: "SuperAdmin not found",
      });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, superAdmin.password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    superAdmin.password = hashedPassword;
    await superAdmin.save();

    // Log activity
    await ActivityLog.create({
      userName: superAdmin.name,
      userType: "admin",
      action: "Change Password",
      resourceType: "system",
      details: `SuperAdmin changed password`,
      status: "success",
    });

    return res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Error changing password:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
