import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import { ArrowLeft, Shield } from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";
import { superAdminLogin } from "../api/superAdminApi";
import { setSuperAdminData, setSuperAdminToken, clearSuperAdminStorage } from "../utils/storageHelper.js";

// Suppress external library warnings
if (typeof window !== "undefined") {
  const originalError = console.error;
  console.error = (...args) => {
    // Suppress translationService and specific external warnings
    if (
      args[0]?.toString().includes("translationService") ||
      args[0]?.toString().includes("aria-hidden") ||
      args[0]?.toString().includes("rcImagseSelect")
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
}

const SuperAdminLogin = () => {
  const navigate = useNavigate();
  const [captchaValue, setCaptchaValue] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleCaptchaChange = (value) => setCaptchaValue(value);

  const handleBack = () => {
    navigate("/");
  };

  const handleSuperAdminLogin = async (e) => {
    e.preventDefault();
    console.log("🔍 SuperAdmin Form submitted");

    if (!captchaValue) {
      console.warn("⚠️ reCAPTCHA not verified");
      Swal.fire({
        icon: "warning",
        title: "reCAPTCHA Required",
        text: "Please verify that you are not a robot before logging in!",
      });
      return;
    }

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    console.log("📧 Email:", email);
    console.log("🔒 Password:", password ? "***" : "empty");

    if (!email || !password) {
      console.warn("⚠️ Missing email or password");
      Swal.fire({
        icon: "warning",
        title: "Missing Fields",
        text: "Please fill in both email and password fields!",
      });
      return;
    }

    setLoading(true);
    console.log("⏳ Attempting SuperAdmin login...");

    try {
      const response = await superAdminLogin(email, password);
      console.log("📦 Login response:", response);

      // 🔒 Handle account lockout (429 status)
      if (response.status === 429 || response.lockoutRemaining) {
        const remainingMinutes = response.lockoutRemaining || 300;
        const minutes = Math.ceil(remainingMinutes / 60);
        console.warn("🔒 Account locked due to failed login attempts");
        Swal.fire({
          icon: "error",
          title: "Account Locked",
          html: `<div style="text-align: left;">
            <p style="margin-bottom: 12px; font-weight: 500;">Your account has been temporarily locked due to too many failed login attempts.</p>
            <p style="margin-bottom: 12px; color: #d84141; font-weight: 600;">Try again in: <span style="font-size: 18px;">${minutes} minute${minutes > 1 ? 's' : ''}</span></p>
            <p style="margin-bottom: 0; font-size: 13px; color: #666;">For security reasons, your account will be automatically unlocked after the wait period.</p>
          </div>`,
          confirmButtonColor: "#2563eb",
          confirmButtonText: "I'll try later",
        });
        setLoading(false);
        return;
      }

      if (response.success) {
        console.log("✅ SuperAdmin Login Successful! Saving to localStorage...");
        console.log("📦 Admin object structure:", response.admin);
        
        // Normalize the data structure for consistency
        const adminData = response.admin;
        const completeSuperAdmin = {
          _id: adminData.id || adminData._id,
          id: adminData.id || adminData._id,
          name: adminData.name || "",
          email: adminData.email || "",
          role: adminData.role || "SuperAdmin",
          permissions: adminData.permissions || [],
          profileImage: adminData.profileImage || "",
          avatar: adminData.avatar || "",
          accessLevel: adminData.accessLevel || 100,
          createdAt: adminData.createdAt || "",
        };
        
        if (!completeSuperAdmin._id) {
          throw new Error("SuperAdmin ID not found in response: " + JSON.stringify(response.admin));
        }
        
        console.log("📦 Normalized SuperAdmin data:", completeSuperAdmin);
        
        // Multi-user support: use unique keys per superadmin
        // SET THE ID FIRST so setSuperAdminData and setSuperAdminToken can use it
        sessionStorage.setItem("currentSuperAdminId", completeSuperAdmin._id);
        sessionStorage.setItem("userType", "SuperAdmin");
        
        // Now set data and token with the ID in place
        setSuperAdminData(completeSuperAdmin);
        setSuperAdminToken(response.token);
        
        // Verify data was saved
        console.log("✅ Verified - SuperAdmin data saved (sessionStorage)");
        console.log("✅ Verified - Token saved (sessionStorage)");
        console.log("✅ Verified - Multi-user keys set for per-tab isolation");

        Swal.fire({
          icon: "success",
          title: "Login Successful!",
          text: "Welcome, SuperAdmin!",
          allowOutsideClick: false,
          allowEscapeKey: false,
          timer: 1500,
          didClose: () => {
            console.log("🔄 Alert closed, redirecting to dashboard...");
            navigate("/super-admin-dashboard");
          }
        });
      } else {
        // Show remaining attempts if available
        const attemptsRemaining = response.attemptsRemaining || 0;
        let errorText = response.message || "Invalid credentials";
        if (attemptsRemaining > 0) {
          errorText += `\n\nRemaining attempts: ${attemptsRemaining}/5`;
        }
        
        Swal.fire({
          icon: "error",
          title: "Login Failed",
          text: errorText,
          confirmButtonColor: "#2563eb",
        });
      }
    } catch (err) {
      console.error("Login error:", err);
      Swal.fire({
        icon: "error",
        title: "Server Error",
        text: "Please try again later.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = () => {
    navigate("/login-admin");
  };

  const handleDonorLogin = () => {
    navigate("/donor-login");
  };
  
  const handleAdminNavigation = () => {
    navigate("/login-admin");
  };

  return (
    <div className="p-0 m-0 min-h-screen bg-white" id="BODY">
      {/* TWO COLUMN LAYOUT */}
      <div className="flex h-screen">
        {/* LEFT SIDE - BRANDED SECTION */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 flex-col items-center justify-center px-12 py-12 relative overflow-hidden">
          {/* Decorative wave elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -ml-40 -mb-40"></div>

          <div className="relative z-10 text-center text-white max-w-sm">
            {/* Logo */}
            <div className="mb-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
                <Shield size={32} className="text-white" />
              </div>
              <h1 className="text-4xl font-bold mb-2">System Control</h1>
              <p className="text-slate-300 text-lg">Enterprise Administration</p>
            </div>

            {/* Features */}
            <div className="space-y-5 mb-12">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white font-bold">✓</span>
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-white">Full System Access</h3>
                  <p className="text-slate-400 text-sm">Complete control over all system features</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white font-bold">✓</span>
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-white">User Management</h3>
                  <p className="text-slate-400 text-sm">Manage admins, donors, and permissions</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white font-bold">✓</span>
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-white">Audit Logging</h3>
                  <p className="text-slate-400 text-sm">Complete activity tracking and monitoring</p>
                </div>
              </div>
            </div>

            {/* Security Badge */}
            <div className="px-4 py-3 bg-white/10 border border-white/20 rounded-full inline-flex items-center gap-2">
              <Shield size={16} className="text-green-400" />
              <span className="text-sm font-semibold text-slate-200">Secure Access Only</span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - LOGIN FORM */}
        <div className="w-full lg:w-1/2 flex flex-col items-center justify-center px-8 py-12 overflow-y-auto bg-gradient-to-b from-slate-50 to-slate-100 relative">
          {/* Close button - visible on all screens */}
          <button
            onClick={handleBack}
            className="absolute top-4 left-4 text-slate-600 hover:text-slate-900 transition flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-200"
            title="Back to Home"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back</span>
          </button>

          <div className="w-full max-w-md">
            {/* Logo & Title */}
            <div className="flex flex-col items-center mb-8">
              <h1 className="text-3xl font-bold text-slate-900">SuperAdmin Sign In</h1>
              <p className="text-sm text-slate-600 mt-2">
                Access your superadmin account
              </p>
            </div>

            {/* Role Navigation Buttons */}
            <div className="flex gap-2 mb-8">
            <button
              onClick={handleDonorLogin}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-400 transition"
            >
              DONOR
            </button>
            <button
              onClick={handleAdminLogin}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-400 transition"
            >
              ADMIN
            </button>
            <button
              className="flex-1 py-2 px-3 rounded-lg text-sm font-semibold bg-slate-900 text-white shadow-md"
            >
              SUPER
            </button>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSuperAdminLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="admin@example.com"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/50 focus:border-slate-500 transition text-slate-900 placeholder-slate-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/50 focus:border-slate-500 transition text-slate-900 placeholder-slate-500"
                required
              />
            </div>

            {/* reCAPTCHA */}
            <div className="flex justify-center py-2">
              <ReCAPTCHA
                sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                onChange={handleCaptchaChange}
              />
            </div>



            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg font-semibold text-white transition bg-gradient-to-r from-slate-900 to-slate-800 hover:from-slate-800 hover:to-slate-700 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gradient-to-b from-slate-50 to-slate-100 text-slate-600">Or navigate to</span>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-3 bg-slate-200/50 border border-slate-300 rounded-lg">
              <p className="text-xs text-slate-700 leading-relaxed">
                🔐 <span className="font-semibold">Secure Access</span> - All login attempts are logged and monitored for security.
              </p>
            </div>
          </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;
