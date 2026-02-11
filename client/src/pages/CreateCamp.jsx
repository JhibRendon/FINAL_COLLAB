import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Heart, Gift, Coins, LogOut, FileText, Users, HandCoins, Settings } from "lucide-react";
import Swal from "sweetalert2";
import "animate.css";
import { createCampaign } from "../api/donorApi";
import DonationCamp from "./DonationCamp";
import NotificationBell from "../components/NotificationBell.jsx";
import { notify } from "../utils/notifications";
import { clearDonorStorage, getDonorData } from "../utils/storageHelper.js";



const CreateCamp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    shortDescription: "",
    fullDescription: "",
    image: "",
    donationType: "",
    goalAmount: "",
    gcashName: "",
    gcashNumber: "",
    gcashQr: "",
    bankName: "",
    bankNumber: "",
    paypalLink: "",
    acceptedGoods: "",
    goodsPhoto: "",
    beneficiaryName: "",
    organization: "",
    role: "",
    email: "",
    location: "",
    contactNumber: "",
    confirm: false,
  });

  // Get user info from sessionStorage
  useEffect(() => {
    const donor = getDonorData();
    
    if (donor) {
      try {
        const firstName = donor.name ? donor.name.split(" ")[0] : "Donor";
        setUser({ ...donor, firstName });
      } catch (err) {
        console.error("Error parsing donor data:", err);
      }
    }
  }, []);

  // ----------------HANDLERS ----------------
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
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;
    
    console.log(`📤 Uploading file for field: ${fieldName}`, {
      fileName: file.name,
      fileSize: (file.size / 1024).toFixed(2) + ' KB',
      fileType: file.type
    });
    
    setUploading(true);

    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", "donateflow_uploads");

    try {
      const res = await fetch(
        "https://api.cloudinary.com/v1_1/dlbggnbeu/image/upload",
        { method: "POST", body: data }
      );
      const fileData = await res.json();
      
      if (fileData.secure_url) {
        console.log(`✅ Upload successful for ${fieldName}:`, {
          url: fileData.secure_url,
          fieldName: fieldName
        });
        setFormData((prev) => ({ ...prev, [fieldName]: fileData.secure_url }));
      } else {
        throw new Error('No URL returned from Cloudinary');
      }
    } catch (err) {
      console.error(`❌ Upload failed for ${fieldName}:`, err);
      alert("Image upload failed! " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Campaign title is required";
    if (!formData.shortDescription.trim()) newErrors.shortDescription = "Short description is required";
    if (!formData.fullDescription.trim()) newErrors.fullDescription = "Full description is required";
    if (!formData.category.trim()) newErrors.category = "Category is required";
    if (!formData.email.match(/^\S+@\S+\.\S+$/)) newErrors.email = "Enter a valid email";
    if (!formData.contactNumber.trim()) newErrors.contactNumber = "Contact number is required";
    if (!formData.beneficiaryName.trim()) newErrors.beneficiaryName = "Beneficiary name is required";
    if (!formData.image) newErrors.image = "Campaign image is required";

    if (formData.donationType === "Cash" || formData.donationType === "In-Kind" || formData.donationType === "Services") {
      if (!formData.donationType) newErrors.donationType = "Donation type is required";
    }

    if (formData.donationType === "Cash") {
      if (!formData.goalAmount || Number(formData.goalAmount) <= 0) newErrors.goalAmount = "Goal amount must be greater than 0";
      if (!formData.gcashName.trim()) newErrors.gcashName = "GCash Name is required";
      if (!formData.gcashNumber.trim()) newErrors.gcashNumber = "GCash Number is required";
      if (!formData.gcashQr) newErrors.gcashQr = "GCash QR is required";
    }

    if (formData.donationType === "In-Kind") {
      if (!formData.acceptedGoods.trim()) newErrors.acceptedGoods = "Accepted goods list is required";
      if (!formData.goodsPhoto) newErrors.goodsPhoto = "Goods photo is required";
    }

    if (formData.donationType === "Services") {
      if (!formData.acceptedGoods.trim()) newErrors.acceptedGoods = "Accepted services list is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      console.warn("Form validation failed. Errors:", errors);
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      console.log("Form data before submission:", formData);
      
      // Prepare payload matching backend schema
      const campaignPayload = {
        title: formData.title,
        shortDescription: formData.shortDescription,
        fullDescription: formData.fullDescription,
        category: formData.category,
        donationType: formData.donationType,
        goalAmount: parseFloat(formData.goalAmount),
        campaignPhoto: formData.image,  // Map image to campaignPhoto
        gcashName: formData.gcashName,
        gcashNumber: formData.gcashNumber,
        gcashQr: formData.gcashQr,  // Include QR code
        bankName: formData.bankName,
        bankNumber: formData.bankNumber,
        paypalLink: formData.paypalLink,
        acceptedGoods: formData.acceptedGoods,  // Include accepted goods
        goodsPhoto: formData.goodsPhoto,  // Include goods photo
        beneficiaryName: formData.beneficiaryName,
        email: formData.email,
        contactNumber: formData.contactNumber,
      };
      
      console.log("Campaign payload being sent:", campaignPayload);

      await createCampaign(campaignPayload);
      
      console.log("Campaign created successfully!");

  // Add notification
  notify.success(
    "Campaign Submitted!",
    `Your campaign "${formData.title}" has been submitted and is pending admin review.`,
    { type: "navigate", path: "/donation-camp" }
  );

  Swal.fire({
    title: "Campaign Submitted!",
    html: `
      <p style="font-size: 16px; color: #4b5563;">
        Your donation campaign has been sent and is now<br/>
        <strong style="color:#2563eb;">pending review by the admin.</strong>
      </p>
    `,
    icon: "success",
    iconColor: "#2563eb",
    confirmButtonText: "Great!",
    confirmButtonColor: "#2563eb",
    background: "#ffffff",
    color: "#1f2937",
    width: "420px",
    padding: "2rem 1rem",
    customClass: {
      popup: "animate__animated animate__fadeInDown animate__faster",
      confirmButton: "rounded-lg px-6 py-2 font-semibold shadow-md hover:shadow-lg",
    },
    timer: 1500,
    timerProgressBar: true,
  }).then(() => navigate("/donation-camp")); // <-- change here
} catch (err) {
  console.error("Full error details:", err);
  const errorMessage = err.response?.data?.message || err.message || "Failed to submit. Please try again.";
  setError(errorMessage);
  
  Swal.fire({
    title: "Submission Failed",
    html: `<p style="font-size: 15px; color:#6b7280;">${errorMessage}</p>`,
    icon: "error",
    iconColor: "#dc2626",
    confirmButtonText: "Try Again",
    confirmButtonColor: "#dc2626",
    background: "#ffffff",
    color: "#1f2937",
    width: "400px",
    padding: "2rem 1rem",
    customClass: {
      popup: "animate__animated animate__shakeX animate__faster",
      confirmButton: "rounded-lg px-6 py-2 font-semibold shadow-md hover:shadow-lg",
    },
  });
} finally {
  setIsSubmitting(false);
}

    setIsSubmitting(false);
  };

  const handleCancelClick = () => setShowCancelModal(true);
  const confirmCancel = () => {
    setShowCancelModal(false);
    navigate(-1);
  };

  // ---------------- RENDER ----------------
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <aside className="w-60 bg-indigo-950 text-white flex flex-col py-6 relative">
        <div className="flex flex-col items-center flex-1">
          <div className="text-center mb-6">
            <img src="/logo_white.png" alt="Logo" className="w-14 mx-auto mb-2" />
            <h1 className="text-sm font-medium leading-tight text-center">
              Student Donation Drive <br /> Management System
            </h1>
          </div>
          <div className="flex items-center justify-center bg-indigo-900 rounded-full px-3 py-2 mb-5 w-44">
            <div className="w-8 h-8 bg-white rounded-full mr-2 flex-shrink-0"></div>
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
              text="Explore Donations"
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

        {/* Logout - Fixed at bottom */}
        <div className="flex flex-col items-center mt-auto sticky bottom-0 bg-indigo-950 pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-orange-400 hover:bg-orange-500 text-white px-4 py-2 rounded-lg shadow-sm transition"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-semibold">Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6">
        {/* HEADER */}
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-3 mb-6">
          <div>
            <h1 className="text-xl font-semibold text-indigo-950">
              Create Donation Campaign
            </h1>
            <p className="text-gray-500 text-xs">
              Fill out the details below to create a new donation campaign.
            </p>
          </div>
          <NotificationBell />
        </header>

        {/* FULL FORM CARDS */}
        <div className="space-y-6">
          {/* CAMPAIGN INFORMATION CARD */}
          <CampaignInfoCard formData={formData} errors={errors} handleChange={handleChange} handleFileUpload={handleFileUpload} uploading={uploading} />

          {/* DONATION TYPE DETAILS CARD */}
          <DonationTypeCard formData={formData} errors={errors} handleChange={handleChange} handleFileUpload={handleFileUpload} uploading={uploading} />

          {/* BENEFICIARY DETAILS CARD */}
          <BeneficiaryCard formData={formData} errors={errors} handleChange={handleChange} />

          {/* CONFIRMATION & BUTTONS CARD */}
          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
            <div className="flex items-start gap-3 mb-6">
              <input
                type="checkbox"
                name="confirm"
                checked={formData.confirm}
                onChange={handleChange}
                className="mt-1 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
              />
              <label className="text-gray-700 text-sm">
                I confirm that all information provided is accurate and I understand that this campaign will be reviewed by the admin before being published.
              </label>
            </div>
            {errors.confirm && <p className="text-red-600 text-sm mb-4">{errors.confirm}</p>}

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={handleCancelClick}
                className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-6 py-2.5 bg-indigo-950 text-white font-semibold rounded-lg hover:bg-indigo-900 transition-all duration-200 shadow-md hover:shadow-lg"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating..." : "Create Campaign"}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* CANCEL MODAL */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 transform transition-all">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 text-2xl">⚠</span>
              </div>
              <h3 className="text-lg font-bold text-gray-800">Cancel Campaign Creation?</h3>
            </div>
            <p className="text-gray-600 mb-6 ml-16">Are you sure you want to cancel? All unsaved changes will be lost.</p>
            <div className="flex justify-end gap-3">
              <button
                className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all duration-200"
                onClick={() => setShowCancelModal(false)}
              >
                No, Continue
              </button>
              <button
                className="px-6 py-2.5 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-all duration-200 shadow-md hover:shadow-lg"
                onClick={confirmCancel}
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- COMPONENTS FOR CARDS ----------------

const CampaignInfoCard = ({ formData, errors, handleChange, handleFileUpload, uploading }) => (
  <section className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-300">
    <div className="bg-gradient-to-r from-indigo-50 to-blue-50 px-6 py-4 border-b border-gray-200">
      <h2 className="text-lg font-bold text-indigo-950 flex items-center gap-2">
        <div className="p-2 bg-indigo-950 rounded-lg">
          <FileText className="w-5 h-5 text-white" />
        </div>
        Campaign Information
      </h2>
      <p className="text-xs text-gray-600 mt-1 ml-12">Basic details about your donation campaign</p>
    </div>
    <div className="p-6">

    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Campaign Title <span className="text-red-500">*</span>
          </label>
          <input 
            type="text" 
            name="title" 
            value={formData.title} 
            onChange={handleChange} 
            className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all" 
            placeholder="Enter campaign title..." 
          />
          {errors.title && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
            <span>⚠</span> {errors.title}
          </p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Short Description <span className="text-red-500">*</span>
          </label>
          <textarea 
            name="shortDescription" 
            rows="3" 
            value={formData.shortDescription} 
            onChange={handleChange} 
            className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none" 
            placeholder="Provide a brief description that will appear in campaign cards..."
          ></textarea>
          {errors.shortDescription && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
            <span>⚠</span> {errors.shortDescription}
          </p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Full Story <span className="text-red-500">*</span>
          </label>
          <textarea 
            name="fullDescription" 
            rows="5" 
            value={formData.fullDescription} 
            onChange={handleChange} 
            className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none" 
            placeholder="Tell the complete story of your campaign..."
          ></textarea>
          {errors.fullDescription && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
            <span>⚠</span> {errors.fullDescription}
          </p>}
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Category <span className="text-red-500">*</span>
          </label>
          <select 
            name="category" 
            value={formData.category} 
            onChange={handleChange} 
            className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white"
          >
            <option value="">Select Category</option>
            <option>Education</option>
            <option>Health</option>
            <option>Environment</option>
            <option>Community</option>
            <option>Sports</option>
            <option>Arts</option>
          </select>
          {errors.category && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
            <span>⚠</span> {errors.category}
          </p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Campaign Image <span className="text-red-500">*</span>
          </label>
          <label className="block border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all duration-200 group">
            {formData.image ? (
              <div className="w-full">
                <img src={formData.image} alt="Preview" className="w-full h-40 object-cover rounded-lg mb-2" />
                <p className="text-xs text-center text-gray-600">Click to change image</p>
              </div>
            ) : uploading ? (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-2"></div>
                <p>Uploading...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-2 group-hover:bg-indigo-100 transition">
                  <FileText className="w-6 h-6 text-gray-400 group-hover:text-indigo-600" />
                </div>
                <p className="text-sm font-medium">Click to upload image</p>
                <p className="text-xs mt-1">PNG, JPG up to 10MB</p>
              </div>
            )}
            <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, "image")} className="hidden" />
          </label>
          {errors.image && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
            <span>⚠</span> {errors.image}
          </p>}
        </div>
      </div>
    </div>
    </div>
  </section>
);

const DonationTypeCard = ({ formData, errors, handleChange, handleFileUpload, uploading }) => (
  <section className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-300">
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4 border-b border-gray-200">
      <h2 className="text-lg font-bold text-indigo-950 flex items-center gap-2">
        <div className="p-2 bg-green-600 rounded-lg">
          <HandCoins className="w-5 h-5 text-white" />
        </div>
        Donation Type Details
      </h2>
      <p className="text-xs text-gray-600 mt-1 ml-12">Specify what type of donations you're accepting</p>
    </div>
    <div className="p-6">

    <div className="mb-6">
      <label className="block text-sm font-semibold text-gray-700 mb-3">
        Select Donation Type <span className="text-red-500">*</span>
      </label>
      <select 
        name="donationType" 
        value={formData.donationType} 
        onChange={handleChange} 
        className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white font-medium"
      >
        <option value="">Select Type</option>
        <option value="Cash">💰 Cash Only</option>
        <option value="In-Kind">📦 In-Kind / Goods Only</option>
        <option value="Services">🤝 Services Only</option>
      </select>
      {errors.donationType && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
        <span>⚠</span> {errors.donationType}
      </p>}
    </div>

    <div className="grid md:grid-cols-2 gap-6">
      {(formData.donationType === "Cash") && (
        <div className="bg-blue-50 rounded-lg p-5 border-2 border-blue-100 space-y-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">₱</span>
            </div>
            <h3 className="font-bold text-gray-800">Cash Donation Details</h3>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Goal Amount (₱) <span className="text-red-500">*</span>
            </label>
            <input 
              type="number" 
              name="goalAmount" 
              value={formData.goalAmount} 
              onChange={handleChange} 
              className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all" 
              placeholder="e.g., 50000" 
            />
            {errors.goalAmount && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
              <span>⚠</span> {errors.goalAmount}
            </p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              GCash Name <span className="text-red-500">*</span>
            </label>
            <input 
              type="text" 
              name="gcashName" 
              value={formData.gcashName} 
              onChange={handleChange} 
              className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all" 
              placeholder="Enter your GCash registered name..." 
            />
            {errors.gcashName && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
              <span>⚠</span> {errors.gcashName}
            </p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              GCash Number <span className="text-red-500">*</span>
            </label>
            <input 
              type="text" 
              name="gcashNumber" 
              value={formData.gcashNumber} 
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "");
                if (value.length <= 11) handleChange({ target: { name: "gcashNumber", value } });
              }} 
              className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all" 
              placeholder="09XX XXX XXXX" 
              maxLength={11}
            />
            {errors.gcashNumber && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
              <span>⚠</span> {errors.gcashNumber}
            </p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Upload GCash QR Code <span className="text-red-500">*</span>
            </label>
            <label className="block border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 group">
              {formData.gcashQr ? (
                <div className="w-full">
                  <img src={formData.gcashQr} alt="GCash QR" className="w-full h-32 object-contain rounded-lg mb-2" />
                  <p className="text-xs text-center text-gray-600">Click to change QR code</p>
                </div>
              ) : uploading ? (
                <div className="flex flex-col items-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                  <p>Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-2 group-hover:bg-blue-100 transition">
                    <FileText className="w-6 h-6 text-gray-400 group-hover:text-blue-600" />
                  </div>
                  <p className="text-sm font-medium">Click to upload QR code</p>
                  <p className="text-xs mt-1">PNG, JPG up to 10MB</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, "gcashQr")} className="hidden" />
            </label>
            {errors.gcashQr && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
              <span>⚠</span> {errors.gcashQr}
            </p>}
          </div>
        </div>
      )}

      {(formData.donationType === "In-Kind") && (
        <div className="bg-green-50 rounded-lg p-5 border-2 border-green-100 space-y-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">📦</span>
            </div>
            <h3 className="font-bold text-gray-800">Goods Donation Details</h3>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Accepted Goods <span className="text-red-500">*</span>
            </label>
            <textarea 
              name="acceptedGoods" 
              rows="6" 
              value={formData.acceptedGoods} 
              onChange={handleChange} 
              className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all resize-none" 
              placeholder="List the goods you accept (e.g., Food items, Clothing, Books, etc.)..."
            ></textarea>
            {errors.acceptedGoods && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
              <span>⚠</span> {errors.acceptedGoods}
            </p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Upload Goods Photo <span className="text-red-500">*</span>
            </label>
            <label className="block border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-green-500 hover:bg-green-50 transition-all duration-200 group">
              {formData.goodsPhoto ? (
                <div className="w-full">
                  <img src={formData.goodsPhoto} alt="Goods" className="w-full h-32 object-cover rounded-lg mb-2" />
                  <p className="text-xs text-center text-gray-600">Click to change photo</p>
                </div>
              ) : uploading ? (
                <div className="flex flex-col items-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mb-2"></div>
                  <p>Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-2 group-hover:bg-green-100 transition">
                    <FileText className="w-6 h-6 text-gray-400 group-hover:text-green-600" />
                  </div>
                  <p className="text-sm font-medium">Click to upload photo</p>
                  <p className="text-xs mt-1">PNG, JPG up to 10MB</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, "goodsPhoto")} className="hidden" />
            </label>
            {errors.goodsPhoto && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
              <span>⚠</span> {errors.goodsPhoto}
            </p>}
          </div>
        </div>
      )}
    </div>
    </div>
  </section>
);

const BeneficiaryCard = ({ formData, errors, handleChange }) => (
  <section className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-300">
    <div className="bg-gradient-to-r from-purple-50 to-pink-50 px-6 py-4 border-b border-gray-200">
      <h2 className="text-lg font-bold text-indigo-950 flex items-center gap-2">
        <div className="p-2 bg-purple-600 rounded-lg">
          <Users className="w-5 h-5 text-white" />
        </div>
        Beneficiary Details
      </h2>
      <p className="text-xs text-gray-600 mt-1 ml-12">Information about who will benefit from this campaign</p>
    </div>
    <div className="p-6">

    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Full Name <span className="text-red-500">*</span>
        </label>
        <input 
          type="text" 
          name="beneficiaryName" 
          value={formData.beneficiaryName} 
          onChange={handleChange} 
          className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all" 
          placeholder="Enter full name..." 
        />
        {errors.beneficiaryName && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
          <span>⚠</span> {errors.beneficiaryName}
        </p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Organization
        </label>
        <input 
          type="text" 
          name="organization" 
          value={formData.organization} 
          onChange={handleChange} 
          className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all" 
          placeholder="Organization (optional)" 
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Role / Position <span className="text-red-500">*</span>
        </label>
        <input 
          type="text" 
          name="role" 
          value={formData.role} 
          onChange={handleChange} 
          className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all" 
          placeholder="e.g., Student, Teacher" 
        />
        {errors.role && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
          <span>⚠</span> {errors.role}
        </p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Email <span className="text-red-500">*</span>
        </label>
        <input 
          type="email" 
          name="email" 
          value={formData.email} 
          onChange={handleChange} 
          className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all" 
          placeholder="email@example.com" 
        />
        {errors.email && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
          <span>⚠</span> {errors.email}
        </p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Location <span className="text-red-500">*</span>
        </label>
        <input 
          type="text" 
          name="location" 
          value={formData.location} 
          onChange={handleChange} 
          className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all" 
          placeholder="City / Barangay" 
        />
        {errors.location && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
          <span>⚠</span> {errors.location}
        </p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Contact Number <span className="text-red-500">*</span>
        </label>
        <input 
          type="text" 
          name="contactNumber" 
          value={formData.contactNumber} 
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, "");
            if (value.length <= 11) handleChange({ target: { name: "contactNumber", value } });
          }} 
          className="w-full border-2 border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all" 
          placeholder="09XX XXX XXXX" 
          maxLength={11}
        />
        {errors.contactNumber && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
          <span>⚠</span> {errors.contactNumber}
        </p>}
      </div>
    </div>
    </div>
  </section>
);

// ---------------- SIDEBAR BUTTON ----------------
const SidebarBtn = ({ icon, text, onClick, active }) => (
  <button
    onClick={onClick} // ✅ use the prop
    className={`flex items-center gap-2 px-4 py-2 rounded-md w-48 font-medium text-sm transition ${
      active ? "bg-gray-700" : "hover:bg-gray-700/60"
    }`}
  >
    {icon}
    <span>{text}</span>
  </button>
);

export default CreateCamp;
