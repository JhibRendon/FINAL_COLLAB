import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import SuperAdmin from "../models/SuperAdmin.js";
import Admin from "../models/Admin.js";
import authMiddleware from "../middleware/auth.js";
import ActivityLog from "../models/ActivityLog.js";
import {
  sendSuccess,
  sendCreated,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden,
  sendNotFound,
  sendServerError,
  sendError,
  handleError,
} from "../utils/responseHandler.js";

dotenv.config();
const router = express.Router();

// ============================================
// SUPERADMIN AUTHENTICATION
// ============================================

/**
 * SuperAdmin Login
 * POST /api/superadmin/login
 * Status Codes:
 * - 200: Login successful
 * - 400: Missing email or password
 * - 401: Invalid credentials or account deactivated
 * - 500: Server error
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation: email and password required
    if (!email || !password) {
      return sendBadRequest(res, "Email and password are required");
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

    // Check if SuperAdmin exists
    if (!superAdmin) {
      return sendUnauthorized(res, "Invalid credentials");
    }

    // Check if account is active
    if (!superAdmin.isActive && superAdmin.isActive !== undefined) {
      return sendForbidden(res, "Account is deactivated. Please contact system administrator");
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, superAdmin.password);
    if (!isPasswordValid) {
      return sendUnauthorized(res, "Invalid credentials");
    }

    // Verify JWT_SECRET is set
    if (!process.env.JWT_SECRET) {
      console.error("FATAL ERROR: JWT_SECRET not set in .env file");
      return sendServerError(res, "Server configuration error");
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: superAdmin._id, role: "SuperAdmin", email: superAdmin.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Update last login
    if (superAdmin.updateOne && typeof superAdmin.updateOne === 'function') {
      superAdmin.lastLogin = new Date();
      await superAdmin.save();
    } else {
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

    return sendSuccess(res, {
      token,
      admin: {
        id: superAdmin._id,
        name: superAdmin.name,
        email: superAdmin.email,
        role: superAdmin.role || "SuperAdmin",
        permissions: superAdmin.permissions,
        profileImage: superAdmin.profileImage,
        accessLevel: superAdmin.accessLevel || 100,
      },
    }, "Login successful", 200);
  } catch (error) {
    console.error("SuperAdmin login error:", error);
    return handleError(res, error, "Login failed");
  }
});

/**
 * SuperAdmin Registration (Protected - Only existing SuperAdmins can register new ones)
 * POST /api/superadmin/register
 * Status Codes:
 * - 201: SuperAdmin created successfully
 * - 400: Validation error (missing fields or duplicate email)
 * - 403: Unauthorized (only SuperAdmins can create new ones)
 * - 500: Server error
 */
router.post("/register", authMiddleware, async (req, res) => {
  try {
    // Verify the user is a SuperAdmin
    const existingSuperAdmin = await SuperAdmin.findById(req.user.id);
    if (!existingSuperAdmin) {
      return sendForbidden(res, "Only SuperAdmins can register new SuperAdmins");
    }

    const { name, email, password } = req.body;

    // Validation: all fields required
    if (!name || !email || !password) {
      return sendBadRequest(res, "Name, email, and password are required");
    }

    // Validation: name not empty
    if (typeof name !== "string" || name.trim() === "") {
      return sendBadRequest(res, "Name must be a non-empty string");
    }

    // Validation: email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendBadRequest(res, "Invalid email format");
    }

    // Validation: password length
    if (password.length < 6) {
      return sendBadRequest(res, "Password must be at least 6 characters");
    }

    // Check if email already exists
    const existingEmail = await SuperAdmin.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return sendBadRequest(res, "Email already registered as SuperAdmin");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new SuperAdmin
    const newSuperAdmin = new SuperAdmin({
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashedPassword,
    });

    await newSuperAdmin.save();

    // Log activity
    await ActivityLog.create({
      userName: existingSuperAdmin.name,
      userType: "admin",
      userId: existingSuperAdmin._id.toString(),
      action: "Create SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin created new SuperAdmin account for ${newSuperAdmin.name}`,
      status: "success",
    });

    return sendCreated(res, {
      id: newSuperAdmin._id,
      name: newSuperAdmin.name,
      email: newSuperAdmin.email,
      role: newSuperAdmin.role,
    }, "SuperAdmin registration successful");
  } catch (error) {
    console.error("SuperAdmin registration error:", error);
    return handleError(res, error, "Registration failed");
  }
});

/**
 * Get SuperAdmin Profile
 * GET /api/superadmin/profile
 * Status Codes:
 * - 200: Profile retrieved successfully
 * - 401: Unauthorized (token invalid/expired)
 * - 404: SuperAdmin not found
 * - 500: Server error
 */
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const superAdmin = await SuperAdmin.findById(req.user.id).select("-password");

    if (!superAdmin) {
      return sendNotFound(res, "SuperAdmin profile not found");
    }

    return sendSuccess(res, superAdmin, "Profile retrieved successfully");
  } catch (error) {
    console.error("Error fetching SuperAdmin profile:", error);
    return handleError(res, error, "Failed to fetch profile");
  }
});

/**
 * Update SuperAdmin Profile
 * PUT /api/superadmin/profile
 * Status Codes:
 * - 200: Profile updated successfully
 * - 400: Validation error (missing or invalid fields)
 * - 401: Unauthorized (token invalid/expired)
 * - 404: SuperAdmin not found
 * - 500: Server error
 */
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const { name, contactNumber, address, city, zipCode, profileImage } =
      req.body;

    // Validation: at least one field must be provided
    if (!name && !contactNumber && !address && !city && !zipCode && !profileImage) {
      return sendBadRequest(res, "At least one field is required to update profile");
    }

    // Validation: name should not be empty string if provided
    if (name !== undefined && (typeof name !== "string" || name.trim() === "")) {
      return sendBadRequest(res, "Name must be a non-empty string");
    }

    // Validation: contactNumber format
    if (contactNumber !== undefined && contactNumber !== null && contactNumber !== "") {
      if (!/^\d{10,}$/.test(contactNumber.replace(/\D/g, ""))) {
        return sendBadRequest(res, "Contact number must be at least 10 digits");
      }
    }

    // Validation: zipCode format (should be numeric)
    if (zipCode !== undefined && zipCode !== null && zipCode !== "") {
      if (!/^\d{4,}$/.test(zipCode.toString())) {
        return sendBadRequest(res, "Zip code must be numeric");
      }
    }

    // Find and update SuperAdmin
    const superAdmin = await SuperAdmin.findByIdAndUpdate(
      req.user.id,
      {
        ...(name && { name: name.trim() }),
        ...(contactNumber && { contactNumber }),
        ...(address && { address: address.trim() }),
        ...(city && { city: city.trim() }),
        ...(zipCode && { zipCode }),
        ...(profileImage && { profileImage }),
      },
      { new: true }
    ).select("-password");

    // Check if SuperAdmin was found
    if (!superAdmin) {
      return sendNotFound(res, "SuperAdmin profile not found");
    }

    // Log activity
    await ActivityLog.create({
      userName: superAdmin.name,
      userType: "admin",
      userId: superAdmin._id.toString(),
      action: "Update Profile",
      resourceType: "system",
      details: `SuperAdmin ${superAdmin.name} updated profile`,
      status: "success",
    });

    return sendSuccess(res, superAdmin, "Profile updated successfully", 200);
  } catch (error) {
    console.error("Error updating SuperAdmin profile:", error);
    return handleError(res, error, "Failed to update profile");
  }
});

/**
 * Change SuperAdmin Password
 * POST /api/superadmin/change-password
 * Status Codes:
 * - 200: Password changed successfully
 * - 400: Validation error (missing fields or password mismatch)
 * - 401: Current password is incorrect
 * - 404: SuperAdmin not found
 * - 500: Server error
 */
router.post("/change-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validation: all fields required
    if (!currentPassword || !newPassword || !confirmPassword) {
      return sendBadRequest(res, "All fields (currentPassword, newPassword, confirmPassword) are required");
    }

    // Validation: passwords match
    if (newPassword !== confirmPassword) {
      return sendBadRequest(res, "New passwords do not match");
    }

    // Validation: password length
    if (newPassword.length < 6) {
      return sendBadRequest(res, "Password must be at least 6 characters");
    }

    // Validation: current and new passwords are different
    if (currentPassword === newPassword) {
      return sendBadRequest(res, "New password must be different from current password");
    }

    // Find SuperAdmin
    const superAdmin = await SuperAdmin.findById(req.user.id);
    if (!superAdmin) {
      return sendNotFound(res, "SuperAdmin not found");
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, superAdmin.password);
    if (!isValid) {
      return sendUnauthorized(res, "Current password is incorrect");
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    superAdmin.password = hashedPassword;
    await superAdmin.save();

    // Log activity
    await ActivityLog.create({
      userName: superAdmin.name,
      userType: "admin",
      userId: superAdmin._id.toString(),
      action: "Change Password",
      resourceType: "system",
      details: `SuperAdmin ${superAdmin.name} changed password`,
      status: "success",
    });

    return sendSuccess(res, null, "Password changed successfully");
  } catch (error) {
    console.error("Error changing SuperAdmin password:", error);
    return handleError(res, error, "Failed to change password");
  }
});

/**
 * Get All SuperAdmins (Protected - Only SuperAdmins)
 * GET /api/superadmin/all
 * Status Codes:
 * - 200: SuperAdmins retrieved successfully
 * - 401: Unauthorized (token invalid)
 * - 403: Forbidden (not a SuperAdmin)
 * - 500: Server error
 */
router.get("/all", authMiddleware, async (req, res) => {
  try {
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return sendForbidden(res, "Only SuperAdmins can access this resource");
    }

    const superAdmins = await SuperAdmin.find().select("-password");

    return sendSuccess(res, {
      count: superAdmins.length,
      superAdmins,
    }, "SuperAdmins retrieved successfully");
  } catch (error) {
    console.error("Error fetching SuperAdmins:", error);
    return handleError(res, error, "Failed to fetch SuperAdmins");
  }
});

/**
 * Deactivate SuperAdmin Account (Protected - Only SuperAdmins)
 * POST /api/superadmin/deactivate/:id
 * Status Codes:
 * - 200: SuperAdmin deactivated successfully
 * - 400: Validation error (cannot deactivate own account)
 * - 401: Unauthorized (token invalid)
 * - 403: Forbidden (not a SuperAdmin)
 * - 404: SuperAdmin not found
 * - 500: Server error
 */
router.post("/deactivate/:id", authMiddleware, async (req, res) => {
  try {
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return sendForbidden(res, "Only SuperAdmins can perform this action");
    }

    // Validation: cannot deactivate own account
    if (req.user.id === req.params.id) {
      return sendBadRequest(res, "You cannot deactivate your own account");
    }

    const superAdmin = await SuperAdmin.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!superAdmin) {
      return sendNotFound(res, "SuperAdmin not found");
    }

    // Log activity
    await ActivityLog.create({
      userName: requester.name,
      userType: "admin",
      userId: requester._id.toString(),
      action: "Deactivate SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin deactivated account for ${superAdmin.name}`,
      status: "success",
    });

    return sendSuccess(res, superAdmin, "SuperAdmin deactivated successfully");
  } catch (error) {
    console.error("Error deactivating SuperAdmin:", error);
    return handleError(res, error, "Failed to deactivate SuperAdmin");
  }
});

/**
 * Reactivate SuperAdmin Account (Protected - Only SuperAdmins)
 * POST /api/superadmin/activate/:id
 * Status Codes:
 * - 200: SuperAdmin activated successfully
 * - 401: Unauthorized (token invalid)
 * - 403: Forbidden (not a SuperAdmin)
 * - 404: SuperAdmin not found
 * - 500: Server error
 */
router.post("/activate/:id", authMiddleware, async (req, res) => {
  try {
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return sendForbidden(res, "Only SuperAdmins can perform this action");
    }

    const superAdmin = await SuperAdmin.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );

    if (!superAdmin) {
      return sendNotFound(res, "SuperAdmin not found");
    }

    // Log activity
    await ActivityLog.create({
      userName: requester.name,
      userType: "admin",
      userId: requester._id.toString(),
      action: "Activate SuperAdmin",
      resourceType: "system",
      details: `SuperAdmin activated account for ${superAdmin.name}`,
      status: "success",
    });

    return sendSuccess(res, superAdmin, "SuperAdmin activated successfully");
  } catch (error) {
    console.error("Error activating SuperAdmin:", error);
    return handleError(res, error, "Failed to activate SuperAdmin");
  }
});

/**
 * Convert Admin to SuperAdmin (Protected - Only SuperAdmins)
 * POST /api/superadmin/convert-admin
 * 
 * Converts an existing admin account to a SuperAdmin account
 * by creating a new SuperAdmin entry in the SuperAdmin collection
 * with the same credentials.
 * 
 * Status Codes:
 * - 201: Admin converted to SuperAdmin successfully
 * - 400: Validation error (missing email or already SuperAdmin)
 * - 401: Unauthorized (token invalid)
 * - 403: Forbidden (not a SuperAdmin)
 * - 404: Admin not found
 * - 500: Server error
 */
router.post("/convert-admin", authMiddleware, async (req, res) => {
  try {
    // Verify the requester is a SuperAdmin
    const requester = await SuperAdmin.findById(req.user.id);
    if (!requester) {
      return sendForbidden(res, "Only SuperAdmins can perform this action");
    }

    const { email } = req.body;

    // Validation: email required
    if (!email) {
      return sendBadRequest(res, "Admin email is required");
    }

    // Validation: email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendBadRequest(res, "Invalid email format");
    }

    // Find the admin in Admin collection
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return sendNotFound(res, "Admin not found");
    }

    // Check if already exists as SuperAdmin
    const existingSuperAdmin = await SuperAdmin.findOne({ 
      email: email.toLowerCase() 
    });
    if (existingSuperAdmin) {
      return sendBadRequest(res, "This email already exists as a SuperAdmin");
    }

    // Create new SuperAdmin entry with admin's data
    const newSuperAdmin = new SuperAdmin({
      name: admin.name,
      email: admin.email.toLowerCase(),
      password: admin.password,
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

    return sendCreated(res, {
      id: newSuperAdmin._id,
      name: newSuperAdmin.name,
      email: newSuperAdmin.email,
      role: newSuperAdmin.role,
      accessLevel: newSuperAdmin.accessLevel,
    }, "Admin successfully converted to SuperAdmin");
  } catch (error) {
    console.error("Error converting admin to SuperAdmin:", error);
    return handleError(res, error, "Conversion failed");
  }
});

export default router;
