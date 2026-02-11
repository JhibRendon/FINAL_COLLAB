import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Heart, Gift, Coins, LogOut, Settings, User, Mail, Phone, MapPin, Save, Upload, Lock, Eye, EyeOff } from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";
import NotificationBell from "../components/NotificationBell.jsx";
import { notify } from "../utils/notifications";
import { getDonorData, getDonorToken, getDonorEmail, clearDonorStorage, setDonorData } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

// Suppress known 3rd-party library warnings
if (typeof window !== "undefined") {
  const originalWarn = console.warn;
  console.warn = function(...args) {
    // Suppress translationService and specific external warnings
    if (args[0]?.toString().includes("translationService") || 
        args[0]?.toString().includes("Cannot read properties of undefined")) {
      return;
    }
    originalWarn.apply(console, args);
  };
}

const DonorSettings = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  // Separate states for each form
  const [accountLoading, setAccountLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    contactNumber: "",
    address: "",
    avatar: "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Get user info from localStorage - Enhanced version
  useEffect(() => {
    console.log("🔍 DonorSettings - Loading user data from localStorage");
    
    const donor = getDonorData();

    if (donor) {
      try {
        console.log("📦 Raw donor data from localStorage:", donor);
        
        // Handle both Google Auth (name/email) and regular signup (donorName/donorEmail)
        const fullName = donor.name || donor.donorName || "Donor";
        const emailAddress = donor.email || donor.donorEmail || "";
        const firstName = fullName.split(" ")[0];
        const avatar = donor.avatar || donor.donorAvatar || donor.profileImage || "";
        const contactNumber = donor.contactNumber || "";
        const address = donor.address || "";
        
        console.log("📋 Extracted values:", { fullName, emailAddress, firstName, avatar, contactNumber, address });
        console.log("🔍 Name sources - donor.name:", donor.name, "donor.donorName:", donor.donorName);
        console.log("🔍 Email sources - donor.email:", donor.email, "donor.donorEmail:", donor.donorEmail);
        
        // Validate email is not empty
        if (!emailAddress || emailAddress.trim() === "") {
          console.warn("⚠️ WARNING: Email is empty! Using as fallback.");
        }
        
        setUser({ name: fullName, firstName, email: emailAddress, _id: donor._id, avatar: avatar });
        setFormData({
          name: fullName,
          email: emailAddress,  // Make sure email is set here
          contactNumber: contactNumber,
          address: address,
          avatar: avatar,
        });
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        return;
      } catch (err) {
        console.error("❌ Error parsing donor (donor):", err);
      }
    }

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        console.log("📦 User data from localStorage:", parsedUser);
        
        const firstName = parsedUser.name ? parsedUser.name.split(" ")[0] : "Donor";
        setUser({ ...parsedUser, firstName });
        setFormData({
          name: parsedUser.name || "",
          email: parsedUser.email || "",
          contactNumber: parsedUser.contactNumber || "",
          address: parsedUser.address || "",
          avatar: parsedUser.avatar || "",
        });
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        return;
      } catch (err) {
        console.error("❌ Error parsing user:", err);
      }
    }

    if (storedDonorProfile) {
      try {
        const donor = JSON.parse(storedDonorProfile);
        console.log("📦 Donor profile data from localStorage:", donor);
        
        const fullName = donor.fullName || donor.name || "Donor";
        const firstName = fullName.split(" ")[0];
        setUser({ name: fullName, firstName, email: donor.email, avatar: donor.avatar || "" });
        setFormData({
          name: fullName,
          email: donor.email || "",
          contactNumber: donor.contactNumber || "",
          address: donor.address || "",
          avatar: donor.avatar || "",
        });
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } catch (err) {
        console.error("❌ Error parsing donorProfile:", err);
      }
    }

    console.log("⚠️ No donor data found in localStorage");
  }, []);

  const handleLogout = () => {
    Swal.fire({
      title: "Logout?",
      text: "Are you sure you want to logout?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, logout",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) {
        clearDonorStorage();
        navigate("/donor-login");
      }
    });
  };

  const handleSidebar = (path) => navigate(path);
  const isActive = (path) => location.pathname === path;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAvatar(true);
    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", "donateflow_uploads");

    try {
      const res = await fetch(
        "https://api.cloudinary.com/v1_1/dlbggnbeu/image/upload",
        { method: "POST", body: data }
      );
      const fileData = await res.json();
      const avatarUrl = fileData.secure_url;
      
      // Update BOTH formData and user state for immediate sidebar update
      setFormData(prev => ({ ...prev, avatar: avatarUrl }));
      setUser(prev => ({ ...prev, avatar: avatarUrl }));
      
      // 🔄 Update sessionStorage immediately so other pages see the change
      const donor = getDonorData() || {};
      const updatedDonor = { ...donor, avatar: avatarUrl };
      setDonorData(updatedDonor);
      
      // 📢 Dispatch event to update all donor pages in real-time
      window.dispatchEvent(new CustomEvent("donorDataUpdated", {
        detail: { 
          avatar: avatarUrl,
          name: user?.name,
          email: user?.email,
          firstName: user?.firstName
        },
        bubbles: true,
        cancelable: true
      }));
      console.log("🔔 Avatar updated event dispatched to all pages");
      
      // ✅ Create notification for avatar update
      await createNotification("Your avatar has been updated successfully! 📸", "success");
      
      notify.success("Avatar Updated!", "Your avatar has been uploaded successfully.");
    } catch (err) {
      console.error("Upload failed:", err);
      notify.error("Upload Failed", "Failed to upload avatar. Please try again.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Predefined avatar options
  const avatarOptions = [
    "https://api.dicebear.com/7.x/avataaars/svg?seed=user1",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=user2",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=user3",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=user4",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=user5",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=user6",
  ];

  const selectAvatar = (avatarUrl) => {
    // Update BOTH formData and user state for immediate sidebar update
    setFormData(prev => ({ ...prev, avatar: avatarUrl }));
    setUser(prev => ({ ...prev, avatar: avatarUrl }));
    
    // 🔄 Update sessionStorage immediately so other pages see the change
    const donor = getDonorData() || {};
    const updatedDonor = { ...donor, avatar: avatarUrl };
    setDonorData(updatedDonor);
    
    // 📢 Dispatch event to update all donor pages in real-time
    window.dispatchEvent(new CustomEvent("donorDataUpdated", {
      detail: { 
        avatar: avatarUrl,
        name: user?.name,
        email: user?.email,
        firstName: user?.firstName
      },
      bubbles: true,
      cancelable: true
    }));
    console.log("🔔 Avatar selected event dispatched to all pages");
    
    // ✅ Create notification for preset avatar selection
    createNotification("You selected a new profile avatar.", "success");
    notify.success("Avatar Selected!", "Your avatar has been selected.");
  };

  // ✅ Helper function to create notifications
  const createNotification = async (message, type = "info") => {
    try {
      const donor = getDonorData() || {};
      const donorId = donor._id || donor.donorId;
      
      console.log("📢 createNotification called with:", { message, type, donorId });
      
      if (!donorId) {
        console.warn("⚠️ Cannot create notification: donorId not found in:", donor);
        return;
      }

      const response = await axios.post(`${API_CONFIG.NOTIFICATIONS}`, {
        donorId: donorId,
        message: message,
        type: type
      });
      console.log("✅ Notification created successfully:", response.data);
    } catch (err) {
      console.error("⚠️ Failed to create notification:", err.message);
      console.error("Error details:", err.response?.data);
      // Don't block the operation if notification fails
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAccountLoading(true);

    console.log("💾 Submitting form data:", formData);

    try {
      const token = getDonorToken();
      
      // Get email with proper validation
      let email = formData.email || user?.email || getDonorEmail();
      
      // Check if email exists and is valid
      if (!email || email.trim() === "") {
        console.error("❌ Email is required but not found!");
        Swal.fire({
          icon: "error",
          title: "Email Required",
          text: "Email is required. Please refresh and try again.",
        });
        setAccountLoading(false);
        return;
      }
      
      console.log("📤 Sending to backend:", { email: email.toLowerCase(), name: formData.name, contactNumber: formData.contactNumber, address: formData.address, avatar: formData.avatar });
      
      // Update backend with all account info including avatar
      const response = await axios.put(
        `${API_CONFIG.DONOR}/profile`,
        {
          email: email.toLowerCase(),
          name: formData.name,
          contactNumber: formData.contactNumber,
          address: formData.address,
          avatar: formData.avatar,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log("✅ Backend response:", response.data);

      if (response.data.success) {
        // ✅ Create notification for account update
        await createNotification("Your account information has been updated successfully! 🎉", "success");

        // Update sessionStorage with complete donor data
        const donorData = response.data.donor;
        const firstName = donorData.name ? donorData.name.split(" ")[0] : "Donor";
        const updatedUser = {
          _id: donorData._id,
          name: donorData.name,
          email: donorData.email,
          contactNumber: donorData.contactNumber,
          address: donorData.address,
          avatar: formData.avatar || donorData.avatar || donorData.profileImage,
          profileImage: donorData.profileImage,
          createdAt: donorData.createdAt,
          firstName: firstName,
        };
        
        // Save to sessionStorage using helper function
        setDonorData({
          _id: donorData._id,
          name: donorData.name,
          email: donorData.email,
          contactNumber: donorData.contactNumber,
          address: donorData.address,
          avatar: formData.avatar || donorData.avatar || donorData.profileImage,
          profileImage: donorData.profileImage,
          createdAt: donorData.createdAt,
        });
        
        console.log("✅ Updated sessionStorage with:", { name: donorData.name, email: donorData.email });
        
        // Use setTimeout to ensure event is dispatched after state updates
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent("donorDataUpdated", { 
            detail: { 
              name: donorData.name, 
              email: donorData.email,
              firstName: donorData.name.split(" ")[0]
            },
            bubbles: true,
            cancelable: true
          }));
          console.log("🔔 Custom event 'donorDataUpdated' dispatched");
        }, 100);
        
        setUser({ ...user, ...updatedUser });
        setFormData({ ...formData, ...updatedUser });
        
        Swal.fire({
          icon: "success",
          title: "Profile Updated!",
          text: "Your account information has been updated successfully.",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("❌ Error updating profile:", error);
      const errorMsg = error.response?.data?.message || "Failed to update profile. Please try again.";
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: errorMsg,
        timer: 1500,
        showConfirmButton: false,
      });
    } finally {
      setAccountLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordLoading(true);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Swal.fire({
        icon: "warning",
        title: "Password Mismatch",
        text: "New passwords do not match",
        timer: 1500,
        showConfirmButton: false,
      });
      setPasswordLoading(false);
      return;
    }

    if (passwordData.newPassword.length < 6) {
      Swal.fire({
        icon: "warning",
        title: "Password Too Short",
        text: "Password must be at least 6 characters long",
        timer: 1500,
        showConfirmButton: false,
      });
      setPasswordLoading(false);
      return;
    }

    try {
      const email = formData.email || user?.email || getDonorEmail();
      if (!email) {
        Swal.fire({
          icon: "error",
          title: "Email Required",
          text: "Email not found. Please refresh and try again.",
        });
        setPasswordLoading(false);
        return;
      }

      let endpoint = `${API_CONFIG.DONOR}/change-password`;
      let requestData = {
        email: email.toLowerCase(),
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      };

      // If no current password provided, try to set initial password (for Google OAuth users)
      if (!passwordData.currentPassword || passwordData.currentPassword.trim() === "") {
        endpoint = `${API_CONFIG.DONOR}/set-initial-password`;
        requestData = {
          email: email.toLowerCase(),
          newPassword: passwordData.newPassword,
        };
      }

      const response = await axios.put(endpoint, requestData);

      if (response.data.success) {
        // ✅ Create notification for password change
        await createNotification("Your password has been changed successfully! 🔐", "success");

        Swal.fire({
          icon: "success",
          title: "Password Changed!",
          text: "Your password has been changed successfully.",
          timer: 1500,
          showConfirmButton: false,
        });
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      }
    } catch (error) {
      console.error("Error changing password:", error);
      const errorMsg = error.response?.data?.message || "Failed to change password. Please try again.";
      Swal.fire({
        icon: "error",
        title: "Change Failed",
        text: errorMsg,
        timer: 1500,
        showConfirmButton: false,
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <aside className="w-60 bg-indigo-950 text-white flex flex-col py-6 fixed left-0 top-0 h-screen">
        <div className="flex flex-col items-center flex-1">
          <div className="text-center mb-6">
            <img src="/logo_white.png" alt="Logo" className="w-14 mx-auto mb-2" />
            <h1 className="text-sm font-medium leading-tight text-center">
              Student Donation Drive <br /> Management System
            </h1>
          </div>
          <div className="flex items-center justify-center bg-indigo-900 rounded-full px-3 py-2 mb-5 w-44">
            {user?.avatar || formData?.avatar ? (
              <img 
                src={user?.avatar || formData?.avatar} 
                alt="Profile" 
                className="w-8 h-8 rounded-full mr-2 flex-shrink-0 object-cover border-2 border-white"
                onError={(e) => {
                  console.warn("⚠️ Avatar image failed to load, using placeholder");
                  e.target.style.display = "none";
                }}
              />
            ) : null}
            {!user?.avatar && !formData?.avatar ? (
              <div className="w-8 h-8 bg-white rounded-full mr-2 flex-shrink-0"></div>
            ) : null}
            <span className="font-semibold text-sm text-center truncate justify-center">
              {user?.firstName || "Donor"}
            </span>
          </div>
          <h2 className="text-lg font-bold mb-3 tracking-wide text-center">DONOR</h2>
          <hr className="border-white/30 w-3/4 mb-5 mx-auto" />
          <nav className="w-full flex flex-col items-center space-y-1 flex-1">
            <SidebarBtn
              icon={<Heart className="w-4 h-4" />}
              text="Dashboard"
              onClick={() => handleSidebar("/donor-dashboard")}
              active={isActive("/donor-dashboard")}
            />
            <SidebarBtn
              icon={<Gift className="w-4 h-4" />}
              text="Explore Donations"
              onClick={() => handleSidebar("/donation-camp")}
              active={isActive("/donation-camp")}
            />
            <SidebarBtn
              icon={<Coins className="w-4 h-4" />}
              text="My Donations"
              onClick={() => handleSidebar("/my-donations")}
              active={isActive("/my-donations")}
            />
            <SidebarBtn
              icon={<Settings className="w-4 h-4" />}
              text="Settings"
              onClick={() => handleSidebar("/donor-settings")}
              active={isActive("/donor-settings")}
            />
          </nav>
        </div>

  {/* LOGOUT BUTTON - Fixed at bottom */}
  <div className="border-t border-indigo-900 pt-4 px-4">
    <button
      onClick={handleLogout}
      className="w-full text-left px-4 py-3 rounded-lg hover:bg-indigo-900 transition flex items-center gap-3 text-red-400 hover:text-red-300"
    >
      <LogOut size={20} />
      Logout
    </button>
  </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-60">
        {/* PROFESSIONAL HEADER */}
        <header className="flex justify-between items-start border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950 mb-1">Settings</h1>
            <p className="text-gray-600 font-medium">
              Manage <span className="text-indigo-950 font-semibold">{user?.firstName || "Donor"}'s</span> account information and preferences
            </p>
          </div>
          <NotificationBell />
        </header>

        {/* TWO COLUMN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT COLUMN - AVATAR SECTION */}
          <div className="space-y-6">
            {/* AVATAR CARD */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl shadow-xl border-2 border-indigo-200 p-8 hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl shadow-lg">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-indigo-950">Profile Picture</h2>
                  <p className="text-sm text-gray-600">Upload or choose an avatar</p>
                </div>
              </div>

              <div className="flex flex-col items-center mb-6">
                <div className="relative mb-6">
                  <div className="w-40 h-40 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 mb-4 overflow-hidden border-4 border-white shadow-xl ring-4 ring-indigo-200">
                    {formData.avatar ? (
                      <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-200 to-purple-200">
                        <User className="w-20 h-20 text-indigo-400" />
                      </div>
                    )}
                  </div>
                  {formData.avatar && (
                    <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white text-xs px-2 py-1 rounded-full shadow-lg">
                      ✓ Active
                    </div>
                  )}
                </div>

                <label className="cursor-pointer bg-gradient-to-r from-indigo-950 to-purple-950 text-white px-6 py-3 rounded-xl hover:from-indigo-900 hover:to-purple-900 transition-all duration-200 flex items-center gap-2 mb-4 shadow-lg hover:shadow-xl font-semibold">
                  <Upload className="w-5 h-5" />
                  {uploadingAvatar ? "Uploading..." : "Upload Avatar"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    disabled={uploadingAvatar}
                  />
                </label>

                <div className="w-full mt-6">
                  <p className="text-sm font-semibold text-gray-700 mb-4 text-center">Or choose a preset avatar:</p>
                  <div className="grid grid-cols-6 gap-3">
                    {avatarOptions.map((avatarUrl, idx) => (
                      <button
                        key={idx}
                        onClick={() => selectAvatar(avatarUrl)}
                        className={`w-14 h-14 rounded-full overflow-hidden border-3 transition-all transform hover:scale-110 ${
                          formData.avatar === avatarUrl
                            ? "border-indigo-600 ring-4 ring-indigo-300 shadow-lg scale-110"
                            : "border-gray-300 hover:border-indigo-400 hover:shadow-md"
                        }`}
                      >
                        <img src={avatarUrl} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
                
                <button
                  onClick={async () => {
                    setUploadingAvatar(true);
                    try {
                      const email = formData.email || user?.email || getDonorEmail();
                      const response = await axios.put(`${API_CONFIG.DONOR}/profile`, {
                        email: email.toLowerCase(),
                        avatar: formData.avatar,
                      });
                      if (response.data.success) {
                        const updatedUser = { ...user, avatar: formData.avatar };
                        // Update sessionStorage with new avatar
                        const donor = getDonorData() || {};
                        setDonorData({
                          ...donor,
                          avatar: formData.avatar,
                        });
                        setUser(updatedUser);
                        notify.success("Avatar Updated!", "Your profile picture has been updated successfully.");
                      }
                    } catch (error) {
                      notify.error("Update Failed", error.response?.data?.message || "Failed to update avatar.");
                    } finally {
                      setUploadingAvatar(false);
                    }
                  }}
                  disabled={uploadingAvatar || !formData.avatar}
                  className="mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:hover:scale-100"
                >
                  <Save className="w-5 h-5" />
                  {uploadingAvatar ? "Saving..." : "Update Avatar Only"}
                </button>
              </div>
            </div>

            {/* QUICK STATS CARD */}
            <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-2xl shadow-xl border-2 border-orange-200 p-6 hover:shadow-2xl transition-all duration-300">
              <h3 className="text-lg font-bold text-orange-950 mb-4 flex items-center gap-2">
                <Coins className="w-5 h-5" />
                Account Overview
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white rounded-lg shadow-sm">
                  <span className="text-sm text-gray-600">Member Since</span>
                  <span className="text-sm font-semibold text-gray-800">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Recently"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white rounded-lg shadow-sm">
                  <span className="text-sm text-gray-600">Account Status</span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                    Active
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white rounded-lg shadow-sm">
                  <span className="text-sm text-gray-600">Profile Complete</span>
                  <span className="text-sm font-semibold text-indigo-600">
                    {formData.name && formData.contactNumber ? "100%" : "60%"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN - ACCOUNT INFO & PASSWORD */}
          <div className="space-y-6">
            {/* PROFILE SECTION */}
            <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-xl border-2 border-gray-200 p-8 hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl shadow-lg">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-indigo-950">Account Information</h2>
                  <p className="text-sm text-gray-600">Update your personal details</p>
                </div>
              </div>

              {/* Account Info message removed - now using SweetAlert2 */}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input
                      type="text"
                      name="name"
                      value={formData.name || user?.name || ""}
                      onChange={handleChange}
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white shadow-sm hover:shadow-md"
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email || user?.email || getDonorEmail() || ""}
                      readOnly
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 bg-gray-100 cursor-not-allowed shadow-sm"
                      placeholder="Email (cannot be changed)"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Email cannot be changed for security reasons
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Contact Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input
                      type="text"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, "");
                        if (value.length <= 11) {
                          handleChange({ target: { name: "contactNumber", value } });
                        }
                      }}
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white shadow-sm hover:shadow-md"
                      placeholder="09XX XXX XXXX"
                      maxLength={11}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Address
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-4 w-5 h-5 text-indigo-400" />
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      rows="3"
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none bg-white shadow-sm hover:shadow-md"
                      placeholder="Enter your address"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <button
                    type="submit"
                    disabled={accountLoading}
                    className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 transform hover:scale-105 disabled:hover:scale-100"
                  >
                    <Save className="w-5 h-5" />
                    {accountLoading ? "Saving..." : "Update Account Info"}
                  </button>
                </div>
              </form>
            </div>

            {/* PASSWORD SECTION */}
            <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-xl border-2 border-gray-200 p-8 hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl shadow-lg">
                  <Lock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-indigo-950">Change Password</h2>
                  <p className="text-sm text-gray-600">Update your account password</p>
                </div>
              </div>

              {/* Password message removed - now using SweetAlert2 */}

              <form onSubmit={handlePasswordSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Current Password <span className="text-red-500">*</span>
                    <span className="text-xs text-gray-500 font-normal ml-2">(Leave blank if signed up with Google)</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input
                      type={showPasswords.current ? "text" : "password"}
                      name="currentPassword"
                      value={passwordData.currentPassword}
                      onChange={handlePasswordChange}
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 pr-12 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white shadow-sm hover:shadow-md"
                      placeholder="Enter current password"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-indigo-600 transition-colors"
                    >
                      {showPasswords.current ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    New Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input
                      type={showPasswords.new ? "text" : "password"}
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 pr-12 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white shadow-sm hover:shadow-md"
                      placeholder="Enter new password (min 6 characters)"
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-indigo-600 transition-colors"
                    >
                      {showPasswords.new ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Confirm New Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-indigo-400" />
                    <input
                      type={showPasswords.confirm ? "text" : "password"}
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      className="w-full border-2 border-gray-300 rounded-xl px-12 py-3 pr-12 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white shadow-sm hover:shadow-md"
                      placeholder="Confirm new password"
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-indigo-600 transition-colors"
                    >
                      {showPasswords.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white font-semibold rounded-xl hover:from-red-700 hover:to-pink-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 transform hover:scale-105 disabled:hover:scale-100"
                  >
                    <Lock className="w-5 h-5" />
                    {passwordLoading ? "Changing..." : "Change Password"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// Sidebar Button Component
const SidebarBtn = ({ icon, text, onClick, active }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-md w-48 font-medium text-sm transition ${
      active ? "bg-gray-700" : "hover:bg-gray-700/60"
    }`}
  >
    {icon}
    <span>{text}</span>
  </button>
);

export default DonorSettings;

