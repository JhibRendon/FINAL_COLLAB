import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import { ArrowLeft, Check, Heart, X } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
import Swal from "sweetalert2";
import { setDonorData, setDonorToken, clearDonorStorage } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const DonorLogin = () => {
  const navigate = useNavigate();
  const [captchaValue, setCaptchaValue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  
  // Registration form state
  const [regFormData, setRegFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [regCaptchaValue, setRegCaptchaValue] = useState(null);
  const [regMessage, setRegMessage] = useState("");
  const [regLoading, setRegLoading] = useState(false);

  // Suppress non-critical warnings that don't affect functionality
  useEffect(() => {
    const originalError = console.error;
    console.error = function(...args) {
      const errorStr = args[0]?.toString?.() || "";
      // Silently filter out known safe warnings from external libraries
      if (errorStr.includes("translationService") || 
          errorStr.includes("recaptcha") ||
          errorStr.includes("Cross-Origin-Opener-Policy")) {
        return; // Suppress these warnings
      }
      originalError.apply(console, args);
    };
    return () => {
      console.error = originalError;
    };
  }, []);

  const handleCaptchaChange = (value) => setCaptchaValue(value);

  const handleBack = () => navigate("/");

  // ============================================
  // DONOR LOGIN HANDLER
  // ============================================
  const handleDonorLogin = async (e) => {
    e.preventDefault();
    console.log("🔍 Form submitted, captchaValue:", captchaValue);

    if (!captchaValue) {
      console.warn("⚠️ reCAPTCHA not verified");
      Swal.fire({
        icon: "warning",
        title: "reCAPTCHA Required",
        text: "Please verify that you are not a robot",
      });
      return;
    }

    const email = document.getElementById("email")?.value?.trim() || "";
    const password = document.getElementById("password")?.value?.trim() || "";

    console.log("📧 Email:", email);
    console.log("🔒 Password:", password ? "***" : "empty");

    if (!email || !password) {
      Swal.fire({
        icon: "warning",
        title: "Missing Fields",
        text: "Please fill in both email and password",
      });
      return;
    }

    setLoading(true);
    console.log("⏳ Attempting login...");
    try {
      const response = await fetch(`${API_CONFIG.DONOR}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      console.log("📦 Response:", data);
      const donor = data.data?.donor || data.donor;
      const token = data.data?.token || data.token;

      // 🔒 Handle account lockout (429 status)
      if (response.status === 429 || data.lockoutRemaining) {
        const remainingMinutes = data.lockoutRemaining || 300;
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
          confirmButtonColor: "#f97316",
          confirmButtonText: "I'll try later",
        });
        setLoading(false);
        return;
      }

      if (data.success && donor) {
        console.log("✅ Login successful!");
        // Store with unique keys per user to support multiple simultaneous logins
        // SET THE ID FIRST so setDonorData and setDonorToken can use it
        const userId = donor._id;
        sessionStorage.setItem("currentDonorId", userId);
        sessionStorage.setItem("userType", "donor");
        
        // Now set data and token with the ID in place
        setDonorData(donor);
        setDonorToken(token);

        Swal.fire({
          icon: "success",
          title: "Login Successful!",
          text: "Welcome back!",
          timer: 1500,
        });

        // Check if there's a redirect URL from Explore page
        const redirectUrl = sessionStorage.getItem("redirectAfterLogin");
        if (redirectUrl) {
          sessionStorage.removeItem("redirectAfterLogin");
          navigate(redirectUrl);
        } else {
          navigate("/donor-dashboard");
        }
      } else {
        console.error("❌ Login failed:", data.message);
        // Show remaining attempts if available
        const attemptsRemaining = data.attemptsRemaining || 0;
        let errorText = data.message || "Invalid credentials";
        if (attemptsRemaining > 0) {
          errorText += `\n\nRemaining attempts: ${attemptsRemaining}/5`;
        }
        
        Swal.fire({
          icon: "error",
          title: "Login Failed",
          text: errorText,
          confirmButtonColor: "#f97316",
        });
      }
    } catch (err) {
      console.error("🔴 Donor login error:", err);
      Swal.fire({
        icon: "error",
        title: "Login Error",
        text: "Please try again later",
      });
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // GOOGLE LOGIN HANDLER (with profile fetch)
  // ============================================
  const handleGoogleLogin = async (credentialResponse) => {
    console.log("🔐 Google Login initiated...");
    if (!credentialResponse?.credential) {
      console.error("❌ No credential in response");
      Swal.fire({
        icon: "error",
        title: "Authentication Error",
        text: "Google authentication failed. Please try again.",
      });
      return;
    }

    try {
      console.log("📤 Sending Google token to backend...");
      
      // Add timeout to prevent hanging requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const res = await axios.post(
        `${API_CONFIG.AUTH}/google`,
        {
          token: credentialResponse.credential,
          userType: "donor",
        },
        { signal: controller.signal }
      );

      clearTimeout(timeoutId);
      const data = res.data;
      console.log("📦 Backend response:", data);

      if (!data.success) {
        console.error("❌ Google login failed:", data.message);
        Swal.fire({
          icon: "error",
          title: "Login Failed",
          text: data.message || "Google authentication failed. Please try again.",
        });
        return;
      }

      // ✅ Accepts both structures from initial auth response
      const donor = data.donor || data.user;

      if (!donor || !donor._id) {
        console.error("❌ Invalid donor data:", donor);
        Swal.fire({
          icon: "error",
          title: "Login Failed",
          text: "Invalid donor data received from server",
        });
        return;
      }

      console.log("✅ Google Auth Response Data:", donor);

      // ✅ Backend already sends complete profile data, just use it directly
      const completeDonor = {
        _id: donor._id || donor.donorId,
        donorId: donor._id || donor.donorId,
        // Save as both 'name' and 'donorName' for compatibility
        name: donor.name || donor.donorName || "Donor",
        donorName: donor.name || donor.donorName || "Donor",
        // Save as both 'email' and 'donorEmail' for compatibility
        email: donor.email || donor.donorEmail || "",
        donorEmail: donor.email || donor.donorEmail || "",
        // Avatar fields
        donorAvatar: donor.profileImage || donor.avatar || donor.donorAvatar || "",
        profileImage: donor.profileImage || "",
        avatar: donor.avatar || "",
        // Profile fields (all already sent by backend in Google response!)
        contactNumber: donor.contactNumber || "",
        address: donor.address || "",
        gender: donor.gender || "",
        birthday: donor.birthday || "",
        createdAt: donor.createdAt || "",
        googleId: donor.googleId || "",
      };

      console.log("✅ Google login successful! Complete data:", completeDonor);
      console.log("📊 Profile fields received - Contact:", completeDonor.contactNumber, "Address:", completeDonor.address, "Gender:", completeDonor.gender, "Birthday:", completeDonor.birthday);
      
      // Multi-user support: use unique keys per donor
      // SET THE ID FIRST so setDonorData and setDonorToken can use it
      const userId = completeDonor._id;
      sessionStorage.setItem("currentDonorId", userId);
      sessionStorage.setItem("userType", "donor");
      
      // Now set data and token with the ID in place
      setDonorData(completeDonor);
      setDonorToken(data.token);
      
      Swal.fire({
        icon: "success",
        title: "Login Successful!",
        text: "Welcome to the donor portal!",
        timer: 1500,
      });
      console.log("🔗 Redirecting to donor dashboard...");
      setTimeout(() => navigate("/donor-dashboard"), 200);
    } catch (err) {
      if (err.code === 'ECONNABORTED') {
        console.error("🔴 Google login timeout (10s):", err);
        Swal.fire({
          icon: "error",
          title: "Request Timeout",
          text: "Authentication request took too long. Please try again.",
        });
      } else {
        console.error("🔴 Google login error:", err);
        Swal.fire({
          icon: "error",
          title: "Login Failed",
          text: err.response?.data?.message || "Google authentication failed",
        });
      }
    }
  };

  // ============================================
  // ADMIN LOGIN HANDLER (REMOVED - Use /login-admin instead)
  // ============================================

  // Get the handler based on active tab
  const getFormHandler = () => {
    return handleDonorLogin;
  };

  // ============================================
  // DONOR REGISTRATION IN MODAL
  // ============================================
  const handleRegChange = (e) => {
    setRegFormData({ ...regFormData, [e.target.name]: e.target.value });
  };

  const handleRegCaptchaChange = (value) => {
    setRegCaptchaValue(value);
  };

  const handleRegSubmit = async (e) => {
    e.preventDefault();
    setRegMessage("");

    // Validation
    if (!regFormData.firstname || !regFormData.lastname) {
      setRegMessage("❌ Please enter both first name and last name.");
      return;
    }

    if (!regFormData.email) {
      setRegMessage("❌ Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(regFormData.email)) {
      setRegMessage("❌ Please enter a valid email address.");
      return;
    }

    if (!regFormData.password) {
      setRegMessage("❌ Please enter a password.");
      return;
    }

    if (regFormData.password.length < 6) {
      setRegMessage("❌ Password must be at least 6 characters long.");
      return;
    }

    if (regFormData.password !== regFormData.confirmPassword) {
      setRegMessage("❌ Passwords do not match!");
      return;
    }

    if (!regCaptchaValue) {
      setRegMessage("❌ Please verify the reCAPTCHA before proceeding.");
      return;
    }

    setRegLoading(true);
    setRegMessage("⏳ Creating your account...");

    try {
      const res = await axios.post(`${API_CONFIG.DONOR}/register`, {
        name: `${regFormData.firstname} ${regFormData.lastname}`.trim(),
        email: regFormData.email.trim().toLowerCase(),
        password: regFormData.password,
      });

      if (res.data.success) {
        setRegMessage("✅ Account created successfully!");
        
        Swal.fire({
          icon: "success",
          title: "Registration Successful!",
          text: "Account created. You can now log in.",
          timer: 2000,
        });

        // Close modal and reset form
        setTimeout(() => {
          setShowRegistrationModal(false);
          setRegFormData({
            firstname: "",
            lastname: "",
            email: "",
            password: "",
            confirmPassword: "",
          });
          setRegCaptchaValue(null);
          setRegMessage("");
          // Optionally pre-fill email in login form
          const emailInput = document.getElementById("email");
          if (emailInput) {
            emailInput.value = regFormData.email.trim().toLowerCase();
          }
        }, 2000);
      } else {
        setRegMessage(res.data.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      console.error("Registration error:", error);
      let errorMessage = "Server error. Please try again later.";
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.request) {
        errorMessage = "Cannot connect to server. Please check if the server is running.";
      }
      setRegMessage(`❌ ${errorMessage}`);
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="p-0 m-0 min-h-screen bg-white" id="BODY">
      {/* TWO COLUMN LAYOUT */}
      <div className="flex h-screen">
        {/* LEFT SIDE - BRANDED SECTION */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-900 flex-col items-center justify-center px-12 py-12 relative overflow-hidden">
          {/* Decorative wave elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -ml-40 -mb-40"></div>

          <div className="relative z-10 text-center text-white max-w-sm">
            {/* Logo */}
            <div className="mb-12">
              <div className="w-20 h-20 mx-auto mb-4 bg-white/30 rounded-full flex items-center justify-center backdrop-blur-md shadow-lg">
                <Heart size={40} className="text-white" strokeWidth={1.5} fill="currentColor" />
              </div>
              <h1 className="text-4xl font-bold mb-2">Make a Difference</h1>
              <p className="text-indigo-100 text-lg">Support causes that matter</p>
            </div>

            {/* Features */}
            <div className="space-y-5 mb-12">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-lg">
                  <Check size={18} className="text-white font-bold" strokeWidth={3} />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-white">Easy Donations</h3>
                  <p className="text-indigo-100 text-sm">Support causes with just a few clicks</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-lg">
                  <Check size={18} className="text-white font-bold" strokeWidth={3} />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-white">Track Impact</h3>
                  <p className="text-indigo-100 text-sm">See where your contributions go</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-lg">
                  <Check size={18} className="text-white font-bold" strokeWidth={3} />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-white">Secure & Safe</h3>
                  <p className="text-indigo-100 text-sm">Your data is protected</p>
                </div>
              </div>
            </div>

            {/* Badge */}
            <div className="px-4 py-3 bg-white/10 border border-white/20 rounded-full inline-flex items-center gap-2">
              <span className="text-green-400">●</span>
              <span className="text-sm font-semibold text-indigo-100">Secure Access - Trusted by thousands</span>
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
              <h1 className="text-3xl font-bold text-slate-900">Donor Sign In</h1>
              <p className="text-sm text-slate-600 mt-2">
                Access your donor account
              </p>
            </div>

            {/* Role Navigation Buttons */}
            <div className="flex gap-2 mb-8">
              <button
                type="button"
                disabled
                className="flex-1 py-2 px-3 rounded-md text-sm font-semibold bg-indigo-950 text-white shadow-md"
              >
                DONOR
              </button>
              <button
                type="button"
                onClick={() => navigate("/login-admin")}
                className="flex-1 py-2 px-3 rounded-md text-sm font-semibold text-slate-600 hover:text-slate-800 border border-slate-300 transition"
              >
                ADMIN
              </button>
              <button
                type="button"
                onClick={() => navigate("/superadmin-login")}
                className="flex-1 py-2 px-3 rounded-md text-sm font-semibold text-slate-600 hover:text-slate-800 border border-slate-300 transition"
              >
                SUPER
              </button>
            </div>

            {/* Login Form */}
            <form onSubmit={handleDonorLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
                <input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition"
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

              {/* Forgot Password */}
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => navigate("/donor-email")}
                  className="text-indigo-950 hover:text-indigo-900 font-medium transition-colors text-sm"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg font-semibold text-white transition bg-indigo-950 hover:bg-indigo-900 disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>

              {/* Google Login */}
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-slate-500">Or continue with</span>
                </div>
              </div>

              <div className="flex justify-center">
                <GoogleLogin 
                  onSuccess={handleGoogleLogin} 
                  onError={() => {
                    console.error("❌ Google Login Failed");
                    Swal.fire({
                      icon: "error",
                      title: "Google Login Failed",
                      text: "Please try again or use email/password login",
                    });
                  }} 
                />
              </div>
            </form>

            {/* Signup Link */}
            <p className="text-center text-sm text-slate-600 mt-6">
              Don't have an account?{" "}
              <button 
                onClick={() => setShowRegistrationModal(true)}
                className="text-indigo-950 font-semibold hover:text-indigo-900 cursor-pointer border-b-2 border-indigo-950 hover:border-indigo-900"
              >
                Sign up
              </button>
            </p>



            {/* Security Badge */}
            <div className="mt-6 p-3 bg-indigo-100 border border-indigo-300 rounded-lg">
              <p className="text-xs text-indigo-900 leading-relaxed">
                🔐 <span className="font-semibold">Secure Access</span> - All login attempts are monitored for security.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* REGISTRATION MODAL */}
      {showRegistrationModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={() => {
                setShowRegistrationModal(false);
                setRegMessage("");
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-2xl"
            >
              ✕
            </button>

            {/* Header */}
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Create Donor Account</h2>

            {/* Registration Form */}
            <form onSubmit={handleRegSubmit} className="space-y-4">
              {/* Name Fields */}
              <div className="flex gap-3">
                <input
                  type="text"
                  name="firstname"
                  placeholder="First Name"
                  value={regFormData.firstname}
                  onChange={handleRegChange}
                  className="w-1/2 border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                  required
                />
                <input
                  type="text"
                  name="lastname"
                  placeholder="Last Name"
                  value={regFormData.lastname}
                  onChange={handleRegChange}
                  className="w-1/2 border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                  required
                />
              </div>

              {/* Email */}
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={regFormData.email}
                onChange={handleRegChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                required
              />

              {/* Password */}
              <input
                type="password"
                name="password"
                placeholder="Password (min 6 chars)"
                value={regFormData.password}
                onChange={handleRegChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                required
              />

              {/* Confirm Password */}
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={regFormData.confirmPassword}
                onChange={handleRegChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                required
              />

              {/* reCAPTCHA */}
              <div className="flex justify-center py-2">
                <ReCAPTCHA
                  sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                  onChange={handleRegCaptchaChange}
                />
              </div>

              {/* Message */}
              {regMessage && (
                <p
                  className={`text-center text-sm py-2 px-3 rounded-lg ${
                    regMessage.includes("✅")
                      ? "bg-green-50 text-green-700 font-semibold"
                      : regMessage.includes("⏳")
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "bg-red-50 text-red-700 font-semibold"
                  }`}
                >
                  {regMessage}
                </p>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={regLoading}
                className="w-full bg-indigo-950 text-white py-2.5 rounded-lg text-sm font-semibold mt-4 hover:bg-indigo-900 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md"
              >
                {regLoading ? "Creating Account..." : "Create Account"}
              </button>

              {/* Login Link */}
              <p className="text-center text-xs text-slate-600 mt-4">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setShowRegistrationModal(false);
                    setRegMessage("");
                  }}
                  className="text-indigo-950 font-semibold hover:text-indigo-900"
                >
                  Sign In
                </button>
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonorLogin;
