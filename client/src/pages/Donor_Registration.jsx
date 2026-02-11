import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import ReCAPTCHA from "react-google-recaptcha";
import { GoogleLogin } from "@react-oauth/google";
import { Heart, ArrowLeft } from "lucide-react";
import { setDonorData, setDonorToken } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const Donor_Registration = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [captchaValue, setCaptchaValue] = useState(null);
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState("donor");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCaptchaChange = (value) => {
    setCaptchaValue(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!formData.firstname || !formData.lastname) {
      setMessage("❌ Please enter both first name and last name.");
      return;
    }

    if (!formData.email) {
      setMessage("❌ Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setMessage("❌ Please enter a valid email address.");
      return;
    }

    if (!formData.password) {
      setMessage("❌ Please enter a password.");
      return;
    }

    if (formData.password.length < 6) {
      setMessage("❌ Password must be at least 6 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("❌ Passwords do not match!");
      return;
    }

    if (!captchaValue) {
      setMessage("❌ Please verify the reCAPTCHA before proceeding.");
      return;
    }

    try {
      setMessage("⏳ Registering your account...");

      const res = await axios.post(`${API_CONFIG.DONOR}/register`, {
        name: `${formData.firstname} ${formData.lastname}`.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });

      if (res.data.success) {
        setMessage("Registration successful! Redirecting to login...");
        // Store email temporarily for login page (optional)
        sessionStorage.setItem("registeredEmail", formData.email.trim().toLowerCase());
        setTimeout(() => navigate("/donor-login"), 2000);
      } else {
        setMessage(res.data.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      console.error("Registration error:", error);
      let errorMessage = "Server error. Please try again later.";
      if (error.response) {
        errorMessage = error.response.data?.message || error.response.data?.error || errorMessage;
      } else if (error.request) {
        errorMessage = "Cannot connect to server. Please check if the server is running.";
      } else {
        errorMessage = error.message || errorMessage;
      }
      setMessage(errorMessage);
    }
  };

const handleGoogleLogin = async (credentialResponse) => {
  try {
    const response = await axios.post(`${API_CONFIG.AUTH}/google`, {
      token: credentialResponse.credential,
      userType: "donor",
    });

    const data = response.data;

    if (!data.success) {
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: "Google login failed. Please try again.",
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    // ✅ Accepts both structures from initial auth response
    const donor = data.donor || data.user;

    if (!donor || !donor._id) {
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: "Invalid donor data received. Please try again.",
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    const donorId = donor._id;
    // ✅ Capture email from Google Auth (primary source for email)
    const googleEmail = donor.email || data.email || "";

    // ✅ Fetch full donor profile for complete data
    let profileData = donor; // Default fallback
    try {
      const profileRes = await axios.get(
        `${API_CONFIG.DONOR}/profile/${donorId}`
      );
      profileData = profileRes.data?.donor || profileRes.data?.user || donor;
    } catch (profileErr) {
      console.warn("⚠️ Could not fetch full profile, using initial data:", profileErr);
      // Continue with donor data if profile fetch fails
    }

    // ✅ Build complete donor object with proper fallbacks
    const completeDonor = {
      _id: profileData._id || donorId,
      donorId: profileData._id || donorId,
      // Save as both 'name' and 'donorName' for compatibility
      name: profileData.name || donor.name || "Donor",
      donorName: profileData.name || donor.name || "Donor",
      // Save as both 'email' and 'donorEmail' for compatibility
      email: googleEmail || profileData.email || donor.email || "",
      donorEmail: googleEmail || profileData.email || donor.email || "",
      donorAvatar: profileData.profileImage || profileData.avatar || donor.profileImage || donor.avatar || "",
      contactNumber: profileData.contactNumber || donor.contactNumber || "",
      address: profileData.address || donor.address || "",
      gender: profileData.gender || donor.gender || "",
      birthday: profileData.birthday || donor.birthday || "",
      profileImage: profileData.profileImage || donor.profileImage || "",
      avatar: profileData.avatar || donor.avatar || "",
    };

    console.log("✅ Google Login - Complete Donor Data:", completeDonor);

    // ✅ Save to sessionStorage using helper
    setDonorData(completeDonor);
    setDonorToken(data.token);
    sessionStorage.setItem("currentDonorId", completeDonor._id);
    sessionStorage.setItem("userType", "donor");

    Swal.fire({
      icon: "success",
      title: "Login Successful!",
      text: "Welcome to the donor portal!",
      timer: 1500,
      showConfirmButton: false,
    });
    setTimeout(() => navigate("/donor-dashboard"), 200);

  } catch (err) {
    console.error("Google Login Error:", err);
    Swal.fire({
      icon: "error",
      title: "Login Failed",
      text: "Google login failed. Please try again.",
      timer: 1500,
      showConfirmButton: false,
    });
  }
};


  return (
    <div className="p-0 m-0 min-h-screen bg-gray-300" id="BODY">
      {/* HEADER */}
      <header className="bg-indigo-950 text-white flex justify-between items-center px-10 py-4 shadow-md">
        <div className="flex items-center gap-3">
          <img src="/logo_white.png" alt="Logo" className="w-10 h-10" />
          <h1 className="text-2xl font-bold">SDDMS</h1>
        </div>
        <nav className="flex gap-8 text-lg font-semibold">
          <a href="#" className="hover:text-indigo-300">ABOUT US</a>
          <a href="#" className="hover:text-indigo-300">CONTACT</a>
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <div
        className="relative lg:min-h-screen w-full flex items-center justify-center bg-cover bg-center"
        style={{ backgroundImage: "url('/BUKSU.jpg')" }}
      >
        <div className="absolute inset-0 bg-indigo-950/55"></div>

        {/* Registration Card */}
        <div className="relative z-10 bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          {/* Back Button */}
          <button
            onClick={() => navigate("/")}
            className="absolute top-4 left-4 text-slate-600 hover:text-slate-900 transition flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-200"
            title="Back to Home"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back</span>
          </button>

          {/* Logo Circle with Heart Icon */}
          <div className="w-20 h-20 mx-auto mb-6 bg-indigo-950/20 rounded-full flex items-center justify-center backdrop-blur-md shadow-lg">
            <Heart size={40} className="text-indigo-950" strokeWidth={1.5} fill="currentColor" />
          </div>
          <h2 className="text-center text-xl font-bold text-slate-900 mb-6">
            DONOR REGISTRATION
          </h2>

          {/* ROLE SWITCH */}
          <div className="flex justify-center items-center gap-3 mb-6">
            <button
              onClick={() => setActiveTab("donor")}
                className={`py-2.5 px-8 rounded-full text-sm font-bold shadow-md focus:outline-none transition ${
                activeTab === "donor"
                  ? "bg-indigo-950 text-white"
                  : "bg-indigo-100 text-indigo-950 hover:bg-indigo-950 hover:text-white"
              }`}
            >
              DONOR
            </button>

            <button
              onClick={() => navigate("/admin-registration")}
              className="py-2.5 px-8 rounded-full text-sm font-bold shadow-md bg-slate-100 text-slate-700 hover:bg-orange-600 hover:text-white transition"
            >
              ADMINISTRATOR
            </button>
          </div>

          {/* FORM */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-3">
              <input
                type="text"
                name="firstname"
                placeholder="Firstname"
                value={formData.firstname}
                onChange={handleChange}
                className="w-1/2 border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                required
                autoComplete="given-name"
              />
              <input
                type="text"
                name="lastname"
                placeholder="Lastname"
                value={formData.lastname}
                onChange={handleChange}
                className="w-1/2 border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
                required
                autoComplete="family-name"
              />
            </div>

            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
              required
              autoComplete="email"
            />

            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
              required
              autoComplete="current-password"
            />

            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition text-slate-900 placeholder-slate-500"
              required
              autoComplete="new-password"
            />

            {/* reCAPTCHA */}
            <div className="flex justify-center py-2">
              <ReCAPTCHA
                sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                onChange={handleCaptchaChange}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-950 text-white py-3 rounded-lg text-sm font-bold mt-4 hover:bg-indigo-900 transition shadow-md"
            >
              CREATE ACCOUNT
            </button>

            {/* Google Login */}
            <div className="flex justify-center scale-90 origin-center -mx-3">
              <GoogleLogin
                onSuccess={handleGoogleLogin}
                onError={() => console.log("Google Login Failed 😢")}
              />
            </div>

            <div className="text-center mt-4">
              <a
                onClick={() => navigate("/donor-login")}
                className="text-sm font-medium text-indigo-950 hover:text-indigo-900 cursor-pointer hover:underline"
              >
                Already have an account? Login
              </a>
            </div>
          </form>

          {message && (
            <p
              className={`text-center text-xs mt-2 ${
                message.includes("✅")
                  ? "text-green-600 font-semibold"
                  : message.includes("⏳")
                  ? "text-indigo-950 font-semibold"
                  : "text-red-600 font-semibold"
              }`}
            >
              {message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Donor_Registration;
