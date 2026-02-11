// src/pages/Donor/Donate.jsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import { getDonationDriveById, submitDonation } from "../api/donorApi";
import Swal from "sweetalert2";
import { notify } from "../utils/notifications";
import { CampaignInfoCard, DonationFormCard } from "../components/CardHandlers";
import { getDonorData, getDonorToken } from "../utils/storageHelper.js";

const DonateNow = () => {
  const { driveId } = useParams();
  const navigate = useNavigate();

  const [drive, setDrive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [donationType, setDonationType] = useState("Cash");
  const [cashAmount, setCashAmount] = useState("");
  const [goodsDescription, setGoodsDescription] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [confirmDetails, setConfirmDetails] = useState(false);
  const [goodsPhoto, setGoodsPhoto] = useState(null);
  const [gcashReceipt, setGcashReceipt] = useState(null);
  const [donorInfo, setDonorInfo] = useState({
    name: "",
    email: "",
    contactNumber: "",
    address: "",
  });
  const [errors, setErrors] = useState({});
  const [fadeIn, setFadeIn] = useState(false); // For optional fade-in animation
  const [isSubmitting, setIsSubmitting] = useState(false); // Track submission state
  const [captchaValue, setCaptchaValue] = useState(null);

  // Load drive and donor info
  useEffect(() => {
    const fetchDrive = async () => {
      try {
        const data = await getDonationDriveById(driveId);
        setDrive(data);
        setDonationType(data.donationType);
        setLoading(false);
        // Trigger fade-in after loading
        setTimeout(() => setFadeIn(true), 100);
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    fetchDrive();

    // Get donor info from storage
    const donor = getDonorData();
    
    if (donor) {
      setDonorInfo({
        name: donor.fullName || donor.name || donor.donorName || "",
        email: donor.email || donor.donorEmail || "",
        contactNumber: donor.contactNumber || "",
        address: donor.address || "",
      });
    }
  }, [driveId]);

  // File handlers
  const handleFileChange = (e) => setGoodsPhoto(e.target.files[0]);
  const handleGcashReceiptChange = (e) => setGcashReceipt(e.target.files[0]);
  const handleCaptchaChange = (value) => setCaptchaValue(value);

  // Form validation
  const validateForm = () => {
    const newErrors = {};
    if ((donationType === "Cash" || donationType === "Both") && !cashAmount)
      newErrors.cashAmount = "Please enter a donation amount.";
    if ((donationType === "Goods" || donationType === "Both") && !goodsDescription)
      newErrors.goodsDescription = "Please describe the goods you want to donate.";
    if ((donationType === "Goods" || donationType === "Both") && !goodsPhoto)
      newErrors.goodsPhoto = "Please upload a photo of the goods.";
    if ((donationType === "Goods" || donationType === "Both") && !deliveryDate)
      newErrors.deliveryDate = "Please select a delivery date.";
    if ((donationType === "Cash" || donationType === "Both") && !gcashReceipt)
      newErrors.gcashReceipt = "Please upload your GCash receipt.";
    if (!confirmDetails)
      newErrors.confirmDetails = "You must confirm that details are correct.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Donation submission
  const handleDonate = async () => {
    if (!captchaValue) {
      Swal.fire({
        icon: "warning",
        title: "reCAPTCHA Required",
        text: "Please verify that you are not a robot",
      });
      return;
    }

    if (!validateForm()) return;

    const result = await Swal.fire({
      title: "Confirm Donation",
      text: "Are you sure you want to submit this donation?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, submit",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    setIsSubmitting(true);

    try {
      Swal.fire({
        title: "Submitting Donation...",
        text: "Please wait",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      const uploadToCloudinary = async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", "donateflow_uploads");
        const res = await fetch("https://api.cloudinary.com/v1_1/dlbggnbeu/image/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!data.secure_url) {
          throw new Error("Failed to upload file to Cloudinary");
        }
        return data.secure_url;
      };

      const goodsPhotoUrl = goodsPhoto ? await uploadToCloudinary(goodsPhoto) : "";
      const gcashReceiptUrl = gcashReceipt ? await uploadToCloudinary(gcashReceipt) : "";

      // Ensure donor has required fields
      if (!donorInfo.email) {
        throw new Error("Donor email is required");
      }

      const donationData = {
        driveId,
        type: donationType,
        cashAmount: donationType !== "Goods" ? Number(cashAmount) || 0 : 0,
        goodsDescription: donationType !== "Cash" ? goodsDescription : "",
        goodsPhoto: goodsPhotoUrl,
        gcashReceipt: gcashReceiptUrl,
        donor: {
          name: donorInfo.name || "Anonymous",
          email: donorInfo.email,
          contactNumber: donorInfo.contactNumber || "",
          address: donorInfo.address || "",
        },
        deliveryDate: deliveryDate || null,
      };

      console.log("[DEBUG] Submitting donation:", donationData);

      const response = await submitDonation(donationData);
      console.log("[DEBUG] Donation response:", response);

      // Create notification for donation
      const donationTypeText = donationType === "Cash" 
        ? `₱${cashAmount}` 
        : donationType === "Goods" 
        ? "goods/in-kind items" 
        : `₱${cashAmount} and goods`;
      
      notify.success(
        "Donation Submitted!",
        `Your donation of ${donationTypeText} to "${drive.title}" has been submitted successfully.`,
        { type: "navigate", path: "/donation-camp" }
      );

      Swal.close();
      await Swal.fire({
        title: "Success!",
        text: "Donation submitted successfully!",
        icon: "success",
        confirmButtonText: "OK",
      });

      // Navigate back to donation camp page
      navigate("/donation-camp", { replace: true });
    } catch (err) {
      Swal.close();
      console.error("[ERROR] Donation submission failed:", err);
      console.error("[ERROR] Full error details:", err.response?.data || err.message);
      
      Swal.fire({
        title: "Error",
        text: err.response?.data?.message || err.message || "Failed to submit donation. Please try again!",
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
        <p className="text-gray-600 font-semibold">Loading donation drive...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-100 rounded-full opacity-10 blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-100 rounded-full opacity-10 blur-3xl"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Page Header */}
          <div className="space-y-3 mb-12">
            <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
              🤝 Support a Great Cause
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl">
              Every contribution makes a difference. Make your donation today and help us create positive change.
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Campaign Info Card */}
            <CampaignInfoCard drive={drive} fadeIn={fadeIn} />

            {/* Donation Form Card */}
            <DonationFormCard
              donationType={donationType}
              setDonationType={setDonationType}
              cashAmount={cashAmount}
              setCashAmount={setCashAmount}
              goodsDescription={goodsDescription}
              setGoodsDescription={setGoodsDescription}
              deliveryDate={deliveryDate}
              setDeliveryDate={setDeliveryDate}
              goodsPhoto={goodsPhoto}
              setGoodsPhoto={setGoodsPhoto}
              gcashReceipt={gcashReceipt}
              setGcashReceipt={setGcashReceipt}
              donorInfo={donorInfo}
              confirmDetails={confirmDetails}
              setConfirmDetails={setConfirmDetails}
              errors={errors}
              onDonate={handleDonate}
              onCancel={() => navigate(-1)}
              isSubmitting={isSubmitting}
              captchaValue={captchaValue}
              onCaptchaChange={handleCaptchaChange}
            />
          </div>

          {/* Trust Badges Footer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 pt-12 border-t border-gray-200">
            <div className="text-center space-y-2">
              <div className="text-3xl">🔒</div>
              <p className="font-semibold text-gray-900">Secure Donation</p>
              <p className="text-sm text-gray-600">Your payment is encrypted and safe</p>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl">✓</div>
              <p className="font-semibold text-gray-900">Verified Causes</p>
              <p className="text-sm text-gray-600">All campaigns are verified and legitimate</p>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl">💝</div>
              <p className="font-semibold text-gray-900">Impact Guaranteed</p>
              <p className="text-sm text-gray-600">Your donation directly helps those in need</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonateNow;
