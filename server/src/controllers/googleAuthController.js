// controllers/googleAuthController.js
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import Admin, { ADMIN_ROLES, ROLE_PERMISSIONS } from "../models/Admin.js";
import Donor from "../models/Donor.js";
import { calculateDynamicRole } from "../utils/rbacCalculator.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Function to generate JWT token
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Handle Google authentication
export const handleGoogleAuth = async (req, res) => {
  try {
    console.log("\n🔐 [BACKEND] Google Auth Route - START");
    
    const { token, userType } = req.body;
    
    console.log("📥 Received:", { userType, tokenLength: token?.length });

    if (!token) {
      console.log("❌ No token provided");
      return res.status(400).json({ success: false, message: "No token provided." });
    }

    console.log("🔍 Verifying Google token...");
    // ✅ Verify Google Token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;
    const normalizedEmail = email.toLowerCase();

    console.log(`✅ Google Verified: ${normalizedEmail} as ${userType}`);

    // ============================================================
    // ✅ ADMIN LOGIN / REGISTER
    // ============================================================
    if (userType === "admin") {
      // Find existing admin by email or Google ID
      let admin = await Admin.findOne({ 
        $or: [
          { email: normalizedEmail },
          { googleId }
        ]
      });

      if (admin) {
        // Update existing admin with Google info if needed
        if (!admin.googleId || admin.googleId !== googleId) {
          admin.googleId = googleId;
          admin.name = name;
          admin.profileImage = picture;
          await admin.save();
        }
      } else {
        // Check if this email exists as a Donor (prevent cross-model conflicts)
        const existingDonor = await Donor.findOne({ email: normalizedEmail });
        
        if (existingDonor) {
          // Email already in use by Donor, cannot create admin account
          console.log(`⚠️ Email ${normalizedEmail} is already registered as a Donor. Cannot create Admin account.`);
          return res.status(400).json({
            success: false,
            message: "This email is already registered as a Donor. Please use a different email for Admin account.",
          });
        }

        // Create new admin account with default permission
        const defaultPermissions = ["manage_system_settings"];
        const { role: calculatedRole } = calculateDynamicRole(defaultPermissions);
        
        admin = new Admin({
          name,
          email: normalizedEmail,
          googleId,
          profileImage: picture,
          role: calculatedRole, // Auto-calculated from 1 permission = JuniorAdmin
          permissions: defaultPermissions, // Default: manage_system_settings
          accessLevel: 6, // 1/18 permissions ≈ 6%
          failedLoginAttempts: 0,
          lockoutUntil: undefined,
        });
        await admin.save();
        
        // NEW ADMIN: Don't auto-login, redirect to login page
        console.log("✨ NEW ADMIN CREATED via Google - Redirecting to login page");
        console.log("📤 New admin email:", admin.email);
        console.log("✅ [BACKEND] Google Auth Route - COMPLETE\n");
        
        return res.status(200).json({
          success: true,
          message: "Admin account created successfully with default system settings permission! Please go to login page to sign in.",
          isNewAdmin: true,
          token: null, // No auto-login for new admins
          admin: {
            _id: admin._id,
            email: admin.email,
            name: admin.name,
          },
        });
      }

      // EXISTING ADMIN: Auto-login with JWT token
      const jwtToken = generateToken(admin._id, admin.role);

      // Prepare response data
      const responseData = {
        success: true,
        message: "Admin Google login successful.",
        token: jwtToken,
        admin: {
          _id: admin._id,
          name: admin.name,
          email: admin.email,
          profileImage: admin.profileImage || admin.avatar || "",
          avatar: admin.avatar || admin.profileImage || "",
          role: admin.role,
          permissions: admin.permissions,
          accessLevel: admin.accessLevel,
          failedLoginAttempts: admin.failedLoginAttempts,
          lockoutUntil: admin.lockoutUntil,
        },
      };
      
      console.log("📤 Sending response with admin email:", responseData.admin.email);
      console.log("🔐 RBAC Info - Role:", admin.role, "Access Level:", admin.accessLevel);
      console.log("✅ [BACKEND] Google Auth Route - COMPLETE\n");
      
      return res.status(200).json(responseData);
    }
    
    // ============================================================
    // ✅ DONOR LOGIN / REGISTER
    // ============================================================
    else if (userType === "donor") {
      // Find existing donor by email or Google ID
      let donor = await Donor.findOne({ 
        $or: [
          { email: normalizedEmail },
          { googleId }
        ]
      });

      if (donor) {
        // Update existing donor with Google info if needed
        if (!donor.googleId || donor.googleId !== googleId) {
          donor.googleId = googleId;
          donor.name = name;
          donor.profileImage = picture;
          await donor.save();
        }
      } else {
        // Check if this email exists as an Admin (prevent cross-model conflicts)
        const existingAdmin = await Admin.findOne({ email: normalizedEmail });
        
        if (existingAdmin) {
          // Email already in use by Admin, cannot create donor account
          console.log(`⚠️ Email ${normalizedEmail} is already registered as an Admin. Cannot create Donor account.`);
          return res.status(400).json({
            success: false,
            message: "This email is already registered as an Admin. Please use a different email for Donor account.",
          });
        }

        // Create new donor account
        donor = new Donor({
          name: name,
          email: normalizedEmail,
          googleId,
          profileImage: picture,
          contactNumber: "",
          address: "",
          createdAt: new Date(),
        });
        await donor.save();
      }

      // Generate JWT token
      const jwtToken = generateToken(donor._id, "Donor");

      // Prepare response data - same structure as donor login controller
      const responseData = {
        success: true,
        message: "Donor Google login successful.",
        token: jwtToken,
        donor: {
          _id: donor._id,
          name: donor.name,
          email: donor.email,
          profileImage: donor.profileImage || donor.avatar || "",
          avatar: donor.avatar || donor.profileImage || "",
          contactNumber: donor.contactNumber || "",
          address: donor.address || "",
          createdAt: donor.createdAt,
        },
      };
      
      console.log("📤 Sending response with donor email:", responseData.donor.email);
      console.log("✅ [BACKEND] Google Auth Route - COMPLETE\n");
      
      return res.status(200).json(responseData);
    }

    // Invalid user type
    console.log("❌ Invalid user type:", userType);
    return res.status(400).json({
      success: false,
      message: "Invalid user type specified."
    });
  } catch (error) {
    console.error("❌ Google Auth Error:", error);
    
    // Specific error handling for Google token verification failures
    if (error.message && error.message.includes('Token used too late')) {
      return res.status(400).json({
        success: false,
        message: "Google token expired. Please try logging in again."
      });
    }
    
    if (error.message && (error.message.includes('Invalid Value') || error.message.includes('Wrong number of segments'))) {
      return res.status(400).json({
        success: false,
        message: "Invalid Google token. Please try logging in again."
      });
    }
    
    return res.status(500).json({
      success: false,
      message: "Google authentication failed. Please try again.",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};