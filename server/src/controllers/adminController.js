/**
 * ============================================
 * ADMIN MANAGEMENT CONTROLLER
 * ============================================
 * 
 * Handles CRUD operations for admins with RBAC
 * Only SuperAdmin can create, edit, and delete admins
 */

import Admin, { ADMIN_ROLES, PERMISSIONS, ROLE_PERMISSIONS } from "../models/Admin.js";
import bcrypt from "bcryptjs";
import ActivityLog from "../models/ActivityLog.js";
import { sendSuccess, sendError, HTTP_CODES } from "../utils/responseHandler.js";
import { calculateDynamicRole, calculateAccessLevel, validateAndCleanPermissions, enrichAdminObject } from "../utils/rbacCalculator.js";

/**
 * Get all admins (SuperAdmin only)
 */
export const getAllAdmins = async (req, res) => {
  try {
    const admins = await Admin.find().select("-password -resetCode -resetCodeExpire");
    
    // Enrich with dynamic role and access level calculation
    const enrichedAdmins = admins.map((admin) => enrichAdminObject(admin));

    return sendSuccess(res, enrichedAdmins, "Admins fetched successfully", HTTP_CODES.OK);
  } catch (error) {
    console.error("Error fetching admins:", error);
    return sendError(res, "Failed to fetch admins", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Get admin by ID
 */
export const getAdminById = async (req, res) => {
  try {
    const { id } = req.params;

    const admin = await Admin.findById(id).select("-password -resetCode -resetCodeExpire");
    if (!admin) {
      return sendError(res, "Admin not found", HTTP_CODES.NOT_FOUND);
    }

    const enrichedAdmin = enrichAdminObject(admin);

    return sendSuccess(res, enrichedAdmin, "Admin fetched successfully", HTTP_CODES.OK);
  } catch (error) {
    console.error("Error fetching admin:", error);
    return sendError(res, "Failed to fetch admin", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Create a new admin (SuperAdmin only)
 */
export const createAdmin = async (req, res) => {
  try {
    const { name, email, password, role, permissions } = req.body;

    // Validation
    if (!name || !email || !password) {
      return sendError(res, "Name, email, and password are required", HTTP_CODES.BAD_REQUEST);
    }

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return sendError(res, "Admin with this email already exists", HTTP_CODES.CONFLICT);
    }

    // Validate and clean permissions
    // FIX: Check if permissions array has items (empty arrays are truthy in JS!)
    const assignedPermissions = (permissions && Array.isArray(permissions) && permissions.length > 0) 
      ? validateAndCleanPermissions(permissions) 
      : [];

    // NEW VALIDATION: Prevent creating regular Admin with zero permissions
    // SuperAdmin role is allowed with any number of permissions
    // Regular Admin MUST have at least 1 permission
    if (role !== ADMIN_ROLES.SUPER_ADMIN && assignedPermissions.length === 0) {
      return sendError(
        res, 
        "Regular admin accounts must have at least one permission. SuperAdmin accounts automatically have all permissions.", 
        HTTP_CODES.BAD_REQUEST
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // ============================================
    // DYNAMIC ROLE CALCULATION
    // ============================================
    // Calculate role automatically based on permission count
    const { role: calculatedRole, tierLevel } = calculateDynamicRole(assignedPermissions);

    // Create new admin
    const newAdmin = new Admin({
      name,
      email,
      password: hashedPassword,
      role: calculatedRole, // Use auto-calculated role
      permissions: assignedPermissions,
      accessLevel: calculateAccessLevel(assignedPermissions, calculatedRole),
      createdBy: req.admin.id, // SuperAdmin who created this admin
    });

    await newAdmin.save();

    // Log activity - use correct field names from ActivityLog schema
    try {
      await ActivityLog.create({
        userType: "admin",
        userId: req.admin.id.toString(),
        userName: req.admin.name || "SuperAdmin",
        action: "ADMIN_CREATED",
        details: `Admin '${name}' created with role '${calculatedRole}' (${assignedPermissions.length} permissions)`,
        resourceType: "admin",
        resourceId: newAdmin._id.toString(),
      });
    } catch (logError) {
      console.warn("Failed to create activity log:", logError);
      // Don't fail the whole operation if activity logging fails
    }

    const enrichedResponse = enrichAdminObject(newAdmin);

    return sendSuccess(res, enrichedResponse, "Admin created successfully - role auto-calculated based on permissions", HTTP_CODES.CREATED);
  } catch (error) {
    console.error("❌ Error creating admin:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
      code: error.code,
    });
    return sendError(res, error.message || "Failed to create admin", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Update admin (DEPRECATED - Use roleManagementController.updateAdminRole instead)
 * 
 * ⚠️ DEPRECATED: This endpoint should no longer be used
 * Edit operations have been moved to /api/admin/manage-roles/admins/:id
 * This function is kept for backward compatibility only
 */
export const updateAdmin = async (req, res) => {
  return res.status(410).json({
    success: false,
    message: "This endpoint is deprecated. Use PUT /api/admin/manage-roles/admins/:id instead",
    code: "ENDPOINT_DEPRECATED",
    newEndpoint: "PUT /api/admin/manage-roles/admins/:id",
  });
};

/**
 * Delete admin (SuperAdmin only)
 */
export const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    // Can't delete yourself
    if (String(id) === String(req.admin.id)) {
      return sendError(res, "Cannot delete your own account", HTTP_CODES.BAD_REQUEST);
    }

    // Find and delete admin
    const admin = await Admin.findByIdAndDelete(id);
    if (!admin) {
      return sendError(res, "Admin not found", HTTP_CODES.NOT_FOUND);
    }

    // Log activity with correct field names
    await ActivityLog.create({
      userType: "admin",
      userId: req.admin.id.toString(),
      userName: req.admin.name || "SuperAdmin",
      action: "ADMIN_DELETED",
      details: `Admin '${admin.name}' (${admin.email}) deleted`,
      resourceType: "admin",
      resourceId: id.toString(),
    });

    return sendSuccess(res, null, "Admin deleted successfully", HTTP_CODES.OK);
  } catch (error) {
    console.error("Error deleting admin:", error);
    return sendError(res, "Failed to delete admin", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Grant permissions to admin (SuperAdmin only)
 */
export const grantPermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    if (!Array.isArray(permissions)) {
      return sendError(res, "Permissions must be an array", HTTP_CODES.BAD_REQUEST);
    }

    // Validate all permissions
    const validPermissions = permissions.filter((perm) =>
      Object.values(PERMISSIONS).includes(perm)
    );

    const admin = await Admin.findById(id);
    if (!admin) {
      return sendError(res, "Admin not found", HTTP_CODES.NOT_FOUND);
    }

    // Can't downgrade SuperAdmin
    if (admin.role === ADMIN_ROLES.SUPER_ADMIN) {
      return sendError(res, "Cannot modify SuperAdmin permissions", HTTP_CODES.FORBIDDEN);
    }

    admin.permissions = validPermissions;
    admin.accessLevel = calculateAccessLevel(validPermissions, admin.role);
    admin.updatedAt = new Date();

    await admin.save();

    // Log activity
    await ActivityLog.create({
      action: "PERMISSIONS_GRANTED",
      description: `Granted ${validPermissions.length} permissions to '${admin.name}'`,
      performedBy: req.admin.id,
      targetType: "Admin",
      targetId: admin._id,
    });

    return sendSuccess(res, {
      _id: admin._id,
      name: admin.name,
      permissions: admin.permissions,
      accessLevel: admin.accessLevel,
    }, "Permissions granted successfully", HTTP_CODES.OK);
  } catch (error) {
    console.error("Error granting permissions:", error);
    return sendError(res, "Failed to grant permissions", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Revoke permissions from admin (SuperAdmin only)
 */
export const revokePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    if (!Array.isArray(permissions)) {
      return sendError(res, "Permissions must be an array", HTTP_CODES.BAD_REQUEST);
    }

    const admin = await Admin.findById(id);
    if (!admin) {
      return sendError(res, "Admin not found", HTTP_CODES.NOT_FOUND);
    }

    // Can't downgrade SuperAdmin
    if (admin.role === ADMIN_ROLES.SUPER_ADMIN) {
      return sendError(res, "Cannot modify SuperAdmin permissions", HTTP_CODES.FORBIDDEN);
    }

    // Remove specified permissions
    admin.permissions = admin.permissions.filter(
      (perm) => !permissions.includes(perm)
    );
    admin.accessLevel = calculateAccessLevel(admin.permissions, admin.role);
    admin.updatedAt = new Date();

    await admin.save();

    // Log activity
    await ActivityLog.create({
      action: "PERMISSIONS_REVOKED",
      description: `Revoked ${permissions.length} permissions from '${admin.name}'`,
      performedBy: req.admin.id,
      targetType: "Admin",
      targetId: admin._id,
    });

    return sendSuccess(res, {
      _id: admin._id,
      name: admin.name,
      permissions: admin.permissions,
      accessLevel: admin.accessLevel,
    }, "Permissions revoked successfully", HTTP_CODES.OK);
  } catch (error) {
    console.error("Error revoking permissions:", error);
    return sendError(res, "Failed to revoke permissions", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Get all available permissions
 */
export const getAvailablePermissions = async (req, res) => {
  try {
    return sendSuccess(res, Object.values(PERMISSIONS), "Permissions fetched successfully", HTTP_CODES.OK);
  } catch (error) {
    console.error("Error fetching permissions:", error);
    return sendError(res, "Failed to fetch permissions", HTTP_CODES.INTERNAL_ERROR, error);
  }
};

/**
 * Get all admin roles (for selection/dropdown)
 */
export const getAllRoles = async (req, res) => {
  try {
    const roles = Object.values(ADMIN_ROLES);
    res.json({ success: true, roles });
  } catch (error) {
    console.error("Error fetching roles:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get all admins with detailed information (for admin management)
 */
export const getAllAdminsForManagement = async (req, res) => {
  try {
    const admins = await Admin.find().select("-password").sort({ createdAt: -1 });
    
    // Enrich all admins with recalculated accessLevel based on permissions
    const adminList = admins.map(admin => {
      const enriched = enrichAdminObject(admin);
      console.log(`✅ ENRICHED: ${admin.name} - ${enriched.permissionCount} perms → ${enriched.accessLevel}%`);
      return {
        _id: enriched._id,
        name: enriched.name,
        email: enriched.email,
        role: enriched.role,
        accessLevel: enriched.accessLevel, // ✅ Now recalculated from permissions
        permissions: enriched.permissions || [],
        permissionCount: enriched.permissionCount,
        contactNumber: enriched.contactNumber,
        createdAt: enriched.createdAt,
        updatedAt: enriched.updatedAt,
        __v: enriched.__v,
      };
    });

    res.json({ success: true, admins: adminList });
  } catch (error) {
    console.error("Error fetching admins:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Update admin role with transaction support
 */
export const updateAdminRole = async (req, res) => {
  const session = await Admin.collection.startSession();
  session.startTransaction();
  
  try {
    const { adminId } = req.params;
    const { role, permissions, accessLevel } = req.body;

    // Validate role
    if (!["Admin", "SuperAdmin"].includes(role)) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: "Invalid role" });
    }

    const admin = await Admin.findById(adminId);
    if (!admin) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    // Prevent downgrading the only SuperAdmin
    if (admin.role === "SuperAdmin" && role === "Admin") {
      const superAdminCount = await Admin.countDocuments({ role: "SuperAdmin" });
      if (superAdminCount === 1) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({ 
          success: false, 
          message: "Cannot downgrade the only SuperAdmin. Please create another SuperAdmin first." 
        });
      }
    }

    // Update admin
    admin.role = role;
    
    // If SuperAdmin, give all permissions
    if (role === "SuperAdmin") {
      admin.permissions = Object.values(PERMISSIONS);
      admin.accessLevel = 100;
    } else {
      // For regular admins, set custom permissions and access level
      if (permissions && Array.isArray(permissions)) {
        admin.permissions = permissions;
      }
      if (accessLevel !== undefined && accessLevel >= 0 && accessLevel <= 100) {
        admin.accessLevel = accessLevel;
      }
    }

    // Increment version for optimistic concurrency control
    admin.version = (admin.version || 0) + 1;

    await admin.save({ session });

    // Log activity within the same transaction
    await ActivityLog.create(
      [{
        userType: "admin",
        userId: req.admin?.id || "system",
        userName: req.admin?.name || "SuperAdmin",
        action: "Admin Role Updated",
        details: `Updated ${admin.email} role to ${role}`,
        resourceType: "system",
        resourceId: admin._id.toString(),
      }]
    );

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    res.json({ 
      success: true, 
      message: "Admin role updated successfully",
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        accessLevel: admin.accessLevel,
        permissions: admin.permissions,
        version: admin.version,
      }
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error("Error updating admin role:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Update admin permissions with transaction support
 */
export const updateAdminPermissions = async (req, res) => {
  const session = await Admin.collection.startSession();
  session.startTransaction();
  
  try {
    const { adminId } = req.params;
    const { permissions, accessLevel } = req.body;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    // Cannot modify SuperAdmin permissions (they have all permissions)
    if (admin.role === "SuperAdmin") {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ 
        success: false, 
        message: "Cannot modify SuperAdmin permissions" 
      });
    }

    // Update permissions
    if (permissions && Array.isArray(permissions)) {
      const validPermissions = Object.values(PERMISSIONS);
      const invalidPerms = permissions.filter(p => !validPermissions.includes(p));
      
      if (invalidPerms.length > 0) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({ 
          success: false, 
          message: `Invalid permissions: ${invalidPerms.join(", ")}` 
        });
      }
      
      admin.permissions = permissions;
    }

    // Update access level
    if (accessLevel !== undefined) {
      if (accessLevel < 0 || accessLevel > 100) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({ 
          success: false, 
          message: "Access level must be between 0 and 100" 
        });
      }
      admin.accessLevel = accessLevel;
    }

    // Increment version for optimistic concurrency control
    admin.version = (admin.version || 0) + 1;

    await admin.save({ session });

    // Log activity
    await ActivityLog.create(
      [{
        userType: "admin",
        userId: req.admin?.id || "system",
        userName: req.admin?.name || "SuperAdmin",
        action: "Admin Permissions Updated",
        details: `Updated permissions for ${admin.email}`,
        resourceType: "system",
        resourceId: admin._id.toString(),
      }]
    );

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    res.json({ 
      success: true, 
      message: "Admin permissions updated successfully",
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        accessLevel: admin.accessLevel,
        permissions: admin.permissions,
        version: admin.version,
      }
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error("Error updating admin permissions:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get available permissions for selection
 */
export const getAvailablePermissionsForSelection = async (req, res) => {
  try {
    const permissionsList = Object.entries(PERMISSIONS).map(([key, value]) => ({
      key: key,
      value: value,
      label: key.replace(/_/g, " ").toLowerCase()
        .split(" ")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
    }));

    res.json({ success: true, permissions: permissionsList });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Deactivate admin account
 */
export const deactivateAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    // Prevent deactivating the only SuperAdmin
    if (admin.role === "SuperAdmin") {
      const superAdminCount = await Admin.countDocuments({ role: "SuperAdmin" });
      if (superAdminCount === 1) {
        return res.status(400).json({ 
          success: false, 
          message: "Cannot deactivate the only SuperAdmin" 
        });
      }
    }

    // Add isActive field to disable the admin
    admin.isActive = false;
    await admin.save();

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.admin?.id || "system",
      userName: req.admin?.name || "SuperAdmin",
      action: "Admin Deactivated",
      details: `Deactivated admin: ${admin.email}`,
      resourceType: "system",
      resourceId: admin._id.toString(),
    });

    res.json({ 
      success: true, 
      message: "Admin deactivated successfully"
    });
  } catch (error) {
    console.error("Error deactivating admin:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Activate admin account
 */
export const activateAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    admin.isActive = true;
    await admin.save();

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.admin?.id || "system",
      userName: req.admin?.name || "SuperAdmin",
      action: "Admin Activated",
      details: `Activated admin: ${admin.email}`,
      resourceType: "system",
      resourceId: admin._id.toString(),
    });

    res.json({ 
      success: true, 
      message: "Admin activated successfully"
    });
  } catch (error) {
    console.error("Error activating admin:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
