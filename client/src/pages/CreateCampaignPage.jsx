import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha';
import { ArrowLeft, Upload, CheckCircle, AlertCircle, Loader, X } from 'lucide-react';
import { createCampaign } from '../api/campaignApi';
import Swal from 'sweetalert2';

export default function CreateCampaignPage() {
  const navigate = useNavigate();
  const [formStep, setFormStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showDonationModal, setShowDonationModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    shortDescription: '',
    fullDescription: '',
    goalAmount: '',
    category: 'Community',
    donationType: '',
    isHighPriority: false,
    campaignPhoto: null,
    gcashName: '',
    gcashNumber: '',
    gcashQr: null,
    bankName: '',
    bankNumber: '',
    paypalLink: '',
    acceptedGoods: '',
    goodsPhoto: null,
    beneficiaryName: '',
    email: '',
    contactNumber: '',
    confirmDetails: false,
  });

  const [photoPreview, setPhotoPreview] = useState(null);
  const [qrCodePreview, setQrCodePreview] = useState(null);
  const [goodsPhotoPreview, setGoodsPhotoPreview] = useState(null);
  const [captchaValue, setCaptchaValue] = useState(null);
  const captchaRef = useRef(null);

  // Reset reCAPTCHA when entering critical verification steps
  useEffect(() => {
    if (formStep === 4) {
      // Force reset when entering Review step for fresh verification
      setCaptchaValue(null);
      // Reset the reCAPTCHA component itself
      if (captchaRef.current) {
        captchaRef.current.reset();
      }
    }
  }, [formStep]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Photo size must be less than 5MB');
        return;
      }
      
      setFormData(prev => ({
        ...prev,
        campaignPhoto: file
      }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const handleDragAndDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.size > 5 * 1024 * 1024) {
        setError('Photo size must be less than 5MB');
        return;
      }
      setFormData(prev => ({
        ...prev,
        campaignPhoto: file
      }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const handleGoodsPhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Photo size must be less than 5MB');
        return;
      }
      
      setFormData(prev => ({
        ...prev,
        goodsPhoto: file
      }));
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setGoodsPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const handleQrCodeChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('QR Code size must be less than 5MB');
        return;
      }
      
      // Store as gcashQr in formData
      setFormData(prev => ({
        ...prev,
        gcashQr: file
      }));
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setQrCodePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const validateStep = () => {
    setError('');
    if (formStep === 1) {
      if (!formData.title) { setError('Campaign title is required'); return false; }
      if (!formData.shortDescription) { setError('Short description is required'); return false; }
      if (!formData.fullDescription) { setError('Full description is required'); return false; }
      if (!formData.donationType) { setError('Donation type is required'); return false; }
      
      // Goal amount is only required for Cash donations
      if (formData.donationType === 'Cash') {
        if (!formData.goalAmount) { setError('Goal amount is required for Cash donations'); return false; }
        if (isNaN(formData.goalAmount) || parseFloat(formData.goalAmount) <= 0) { 
          setError('Goal amount must be a positive number'); 
          return false; 
        }
      }
      
      if (!formData.campaignPhoto) { setError('Campaign photo is required'); return false; }
      return true;
    }
    if (formStep === 2) {
      if (formData.donationType === 'Cash') {
        if (!formData.gcashName) { setError('GCash account name is required'); return false; }
        if (!formData.gcashNumber) { setError('GCash number is required'); return false; }
        if (!formData.gcashQr) { setError('GCash QR Code is required'); return false; }
      }
      if (formData.donationType === 'In-Kind') {
        if (!formData.acceptedGoods) { setError('Please specify accepted in-kind items'); return false; }
        if (!formData.goodsPhoto) { setError('Photo of in-kind items is required'); return false; }
        return true;
      }
      if (formData.donationType === 'Services') {
        if (!formData.acceptedGoods) { setError('Please describe the services needed'); return false; }
        return true;
      }
      return true;
    }
    if (formStep === 3) {
      if (!formData.beneficiaryName) { setError('Beneficiary name is required'); return false; }
      if (!formData.email) { setError('Email is required'); return false; }
      if (!formData.email.includes('@')) { setError('Please enter a valid email'); return false; }
      if (!formData.contactNumber) { setError('Contact number is required'); return false; }
      if (formData.contactNumber.length < 10) { setError('Please enter a valid contact number'); return false; }
      return true;
    }
    if (formStep === 4) {
      if (!formData.confirmDetails) { setError('You must confirm the details before submitting'); return false; }
      return true;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep()) return;

    // Check reCAPTCHA on final review step before submission
    if (!captchaValue) {
      Swal.fire({
        icon: "warning",
        title: "reCAPTCHA Required",
        text: "Please verify that you are not a robot",
      });
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // For admin, we need to upload images to Cloudinary instead of using base64
      let photoData = null;
      let qrCodeData = null;
      let goodsPhotoData = null;

      // Upload campaign photo to Cloudinary
      if (formData.campaignPhoto) {
        const photoFormData = new FormData();
        photoFormData.append("file", formData.campaignPhoto);
        photoFormData.append("upload_preset", "donateflow_uploads");
        
        try {
          const photoRes = await fetch(
            "https://api.cloudinary.com/v1_1/dlbggnbeu/image/upload",
            { method: "POST", body: photoFormData }
          );
          const photoResult = await photoRes.json();
          photoData = photoResult.secure_url;
          console.log('✅ Campaign photo uploaded:', photoData);
        } catch (err) {
          console.error('❌ Failed to upload campaign photo:', err);
          setError('Failed to upload campaign photo');
          setIsSubmitting(false);
          return;
        }
      }

      // Upload QR code to Cloudinary
      if (formData.gcashQr) {
        const qrFormData = new FormData();
        qrFormData.append("file", formData.gcashQr);
        qrFormData.append("upload_preset", "donateflow_uploads");
        
        try {
          const qrRes = await fetch(
            "https://api.cloudinary.com/v1_1/dlbggnbeu/image/upload",
            { method: "POST", body: qrFormData }
          );
          const qrResult = await qrRes.json();
          qrCodeData = qrResult.secure_url;
          console.log('✅ QR code uploaded:', qrCodeData);
        } catch (err) {
          console.error('❌ Failed to upload QR code:', err);
          setError('Failed to upload QR code');
          setIsSubmitting(false);
          return;
        }
      }

      // Upload goods photo to Cloudinary (for In-Kind donations)
      if (formData.goodsPhoto) {
        const goodsFormData = new FormData();
        goodsFormData.append("file", formData.goodsPhoto);
        goodsFormData.append("upload_preset", "donateflow_uploads");
        
        try {
          const goodsRes = await fetch(
            "https://api.cloudinary.com/v1_1/dlbggnbeu/image/upload",
            { method: "POST", body: goodsFormData }
          );
          const goodsResult = await goodsRes.json();
          goodsPhotoData = goodsResult.secure_url;
          console.log('✅ Goods photo uploaded:', goodsPhotoData);
        } catch (err) {
          console.error('❌ Failed to upload goods photo:', err);
          setError('Failed to upload goods photo');
          setIsSubmitting(false);
          return;
        }
      }

      // Prepare data to send
      const campaignData = {
        title: formData.title,
        shortDescription: formData.shortDescription,
        fullDescription: formData.fullDescription,
        goalAmount: formData.goalAmount ? parseFloat(formData.goalAmount) : null,
        category: formData.category || 'Community',
        donationType: formData.donationType,
        campaignPhoto: photoData,
        gcashName: formData.gcashName,
        gcashNumber: formData.gcashNumber,
        gcashQr: qrCodeData,
        bankName: formData.bankName,
        bankNumber: formData.bankNumber,
        paypalLink: formData.paypalLink,
        acceptedGoods: formData.acceptedGoods,
        goodsPhoto: goodsPhotoData,
        beneficiaryName: formData.beneficiaryName,
        email: formData.email,
        contactNumber: formData.contactNumber,
      };

      console.log('Campaign payload to send:', campaignData);

      // Call API
      const response = await createCampaign(campaignData);

      // Show success message
      await Swal.fire({
        title: '✅ Success!',
        html: `<p style="font-size: 15px; color: #4b5563;">
          Your campaign <strong>"${formData.title}"</strong> has been submitted successfully!<br/>
          <br/>
          <span style="color: #2563eb; font-weight: 500;">⏳ Pending admin review</span>
        </p>`,
        icon: 'success',
        iconColor: '#10b981',
        confirmButtonText: 'Got It!',
        confirmButtonColor: '#2563eb',
        background: '#ffffff',
        color: '#1f2937',
        width: '420px',
        padding: '2rem 1rem',
        customClass: {
          popup: 'animate__animated animate__fadeInDown animate__faster',
          confirmButton: 'rounded-lg px-6 py-2 font-semibold shadow-md hover:shadow-lg transition-all',
        },
        allowOutsideClick: false,
        allowEscapeKey: false,
      });

      // Redirect to home or explore page
      navigate('/');
    } catch (err) {
      console.error('Error submitting campaign:', err);
      setError(err.message || 'Failed to submit campaign. Please try again.');
      
      await Swal.fire({
        title: '❌ Error',
        html: `<p style="font-size: 15px; color: #6b7280;">${error || err.message || 'Something went wrong while submitting your campaign.'}</p>`,
        icon: 'error',
        iconColor: '#dc2626',
        confirmButtonText: 'Try Again',
        confirmButtonColor: '#dc2626',
        background: '#ffffff',
        color: '#1f2937',
        width: '400px',
        padding: '2rem 1rem',
        customClass: {
          popup: 'animate__animated animate__shakeX animate__faster',
          confirmButton: 'rounded-lg px-6 py-2 font-semibold shadow-md hover:shadow-lg transition-all',
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToNextStep = () => {
    if (!validateStep()) return;

    // Check reCAPTCHA on Steps 1 and 3 (critical submission points)
    if ((formStep === 1 || formStep === 3) && !captchaValue) {
      setError('Please verify reCAPTCHA before proceeding');
      return;
    }

    // Reset captcha when moving between steps to require fresh verification
    // This ensures users re-verify on the final Review step for security
    if (formStep === 1 || formStep === 3) {
      setCaptchaValue(null);
    }

    // Move to next step
    setFormStep(formStep + 1);
  };

  const goToPrevStep = () => {
    // Only reset captcha when going back from critical steps
    if (formStep === 2 || formStep === 4) {
      setCaptchaValue(null);
    }
    setFormStep(formStep - 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 pt-8 pb-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-12">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-indigo-600 hover:text-orange-500 transition-colors duration-300 font-medium mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          
          <div className="bg-gradient-to-r from-indigo-950 to-indigo-900 rounded-3xl p-8 text-white">
            <h1 className="text-5xl font-bold mb-3">Create Your Campaign</h1>
            <p className="text-indigo-200 text-lg">
              Share your story and help your community make a difference. Step {formStep} of 4
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex gap-2 mb-4">
            {[1, 2, 3, 4].map(step => (
              <div key={step} className="flex-1">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${
                    step < formStep
                      ? 'bg-gradient-to-r from-orange-400 to-orange-500'
                      : step === formStep
                      ? 'bg-gradient-to-r from-orange-400 to-orange-500 shadow-lg'
                      : 'bg-gray-200'
                  }`}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm font-medium text-gray-600">
            <span>Campaign Info</span>
            <span>Payment Methods</span>
            <span>Contact Details</span>
            <span>Review</span>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-10 md:p-12 mb-8">
          <form onSubmit={handleSubmit}>
            {/* Step 1: Campaign Information */}
            {formStep === 1 && (
              <div className="space-y-8 animate-fadeIn">
                <div className="flex items-center gap-4 pb-6 border-b-2 border-gradient-to-r from-orange-200 to-transparent">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                    📋
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-indigo-950">Campaign Information</h2>
                    <p className="text-gray-600 text-sm mt-1">Tell your story and set your campaign goal</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-indigo-950 mb-2">
                    Campaign Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter a clear, compelling title"
                    className="w-full px-5 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all duration-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-indigo-950 mb-2">
                    Short Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="shortDescription"
                    value={formData.shortDescription}
                    onChange={handleInputChange}
                    placeholder="Brief summary (max 2 lines)"
                    maxLength={120}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300 resize-none"
                    rows="2"
                  />
                  <p className="text-xs text-gray-500 mt-1">{formData.shortDescription.length}/120 characters</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-indigo-950 mb-2">
                    Full Description / Story <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="fullDescription"
                    value={formData.fullDescription}
                    onChange={handleInputChange}
                    placeholder="Tell your story in detail. Why do you need support? How will the donations be used?"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300 resize-none"
                    rows="4"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-indigo-950 mb-2">
                      Goal Amount (₱) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="goalAmount"
                      value={formData.goalAmount}
                      onChange={handleInputChange}
                      placeholder="0"
                      min="0"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-indigo-950 mb-2">
                      Donation Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="donationType"
                      value={formData.donationType}
                      onChange={(e) => {
                        const selectedType = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          donationType: selectedType,
                          // Clear goal amount if not Cash type
                          goalAmount: selectedType === "Cash" ? prev.goalAmount : ""
                        }));
                        if (selectedType) {
                          setShowDonationModal(true);
                        }
                      }}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300"
                    >
                      <option value="">Select Type</option>
                      <option value="Cash">💰 Cash</option>
                      <option value="In-Kind">📦 In Kind</option>
                      <option value="Services">🤝 Services</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isHighPriority"
                    checked={formData.isHighPriority}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-orange-500 rounded"
                  />
                  <span className="text-sm font-medium text-indigo-950">Request as "High Priority" (urgent need)</span>
                </label>

                <div>
                  <label className="block text-sm font-semibold text-indigo-950 mb-3">
                    Campaign Photo or Banner <span className="text-red-500">*</span>
                  </label>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDragAndDrop}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-all duration-300"
                  >
                    {photoPreview ? (
                      <div className="space-y-3">
                        <img src={photoPreview} alt="Preview" className="w-32 h-32 mx-auto object-cover rounded-lg" />
                        <p className="text-sm text-gray-600">Photo uploaded successfully</p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                          id="photo-input"
                        />
                        <label htmlFor="photo-input" className="text-orange-500 hover:text-orange-600 text-sm font-medium cursor-pointer">
                          Change Photo
                        </label>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="w-12 h-12 mx-auto text-gray-400" />
                        <p className="text-gray-600">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500">PNG, JPG up to 10MB</p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                          id="photo-input"
                        />
                        <label htmlFor="photo-input" className="inline-block mt-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors duration-300 cursor-pointer">
                          Upload Photo
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Campaign Summary */}
            {formStep === 2 && (
              <div className="space-y-8 animate-fadeIn">
                <div className="flex items-center gap-4 pb-6 border-b-2 border-gradient-to-r from-green-200 to-transparent">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-400 to-green-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                    ✓
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-indigo-950">Campaign Summary</h2>
                    <p className="text-gray-600 text-sm mt-1">Review your campaign details</p>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-lg p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Campaign Title</p>
                      <p className="text-lg font-semibold text-indigo-950">{formData.title || '(Not filled)'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Category</p>
                      <p className="text-lg font-semibold text-indigo-950">{formData.category}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Donation Type</p>
                      <p className="text-lg font-semibold text-indigo-950">{formData.donationType || '(Not selected)'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Goal Amount</p>
                      <p className="text-lg font-semibold text-indigo-950">₱{formData.goalAmount || '0'}</p>
                    </div>
                  </div>

                  <div className="mt-4 p-4 bg-white rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">Short Description</p>
                    <p className="text-indigo-950">{formData.shortDescription || '(Not filled)'}</p>
                  </div>

                  <div className="mt-4 p-4 bg-white rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">Full Description</p>
                    <p className="text-indigo-950 line-clamp-3">{formData.fullDescription || '(Not filled)'}</p>
                  </div>

                  {formData.isHighPriority && (
                    <div className="mt-4 p-3 bg-yellow-100 border-l-4 border-yellow-500 rounded flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-yellow-700" />
                      <p className="text-sm text-yellow-700 font-medium">Marked as High Priority</p>
                    </div>
                  )}
                </div>

                <p className="text-center text-sm text-gray-600">
                  Click "Next" to continue filling in your donation details
                </p>
              </div>
            )}

            {/* Step 3: Contact Information */}
            {formStep === 3 && (
              <div className="space-y-8 animate-fadeIn">
                <div className="flex items-center gap-4 pb-6 border-b-2 border-gradient-to-r from-yellow-200 to-transparent">
                  <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                    👤
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-indigo-950">Contact Information</h2>
                    <p className="text-gray-600 text-sm mt-1">How we'll verify and contact you</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-indigo-950 mb-2">
                    Beneficiary Name / Organization Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="beneficiaryName"
                    value={formData.beneficiaryName}
                    onChange={handleInputChange}
                    placeholder="Your name or organization"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-indigo-950 mb-2">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="your@email.com"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-indigo-950 mb-2">
                      Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={handleInputChange}
                      placeholder="+63 9XX XXX XXXX"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-400 focus:outline-none transition-colors duration-300"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Confirmation */}
            {formStep === 4 && (
              <div className="space-y-8 animate-fadeIn">
                <div className="flex items-center gap-4 pb-6 border-b-2 border-gradient-to-r from-orange-200 to-transparent">
                  <div className="w-14 h-14 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                    ✓
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-indigo-950">Review & Confirm</h2>
                    <p className="text-gray-600 text-sm mt-1">Verify all details before submitting</p>
                  </div>
                </div>

                <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-6">
                  <div className="flex gap-3 items-start">
                    <CheckCircle className="w-6 h-6 text-orange-500 flex-shrink-0 mt-1" />
                    <div>
                      <p className="text-indigo-950 font-medium">Please review your campaign details</p>
                      <p className="text-indigo-600 text-sm mt-1">
                        Please ensure all details are correct before submitting. Your campaign will be reviewed by our admin team before being published.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6 space-y-3 max-h-64 overflow-y-auto">
                  <div>
                    <p className="text-sm text-gray-600">Campaign Title</p>
                    <p className="font-semibold text-indigo-950">{formData.title}</p>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <p className="text-sm text-gray-600">Short Description</p>
                    <p className="font-semibold text-indigo-950">{formData.shortDescription}</p>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <p className="text-sm text-gray-600">Goal Amount</p>
                    <p className="font-semibold text-indigo-950">₱{parseFloat(formData.goalAmount).toLocaleString()}</p>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <p className="text-sm text-gray-600">Beneficiary / Organization</p>
                    <p className="font-semibold text-indigo-950">{formData.beneficiaryName}</p>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <p className="text-sm text-gray-600">Contact Email</p>
                    <p className="font-semibold text-indigo-950">{formData.email}</p>
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                  <input
                    type="checkbox"
                    name="confirmDetails"
                    checked={formData.confirmDetails}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-orange-500 rounded mt-1"
                  />
                  <span className="text-sm text-indigo-950">
                    I confirm that all information provided is accurate. I understand that my campaign will be reviewed by our admin team before being published.
                  </span>
                </label>
              </div>
            )}

            {/* reCAPTCHA - Show on Steps 1 (Campaign Info), 3 (Contact Details), and 4 (Review) */}
            {(formStep === 1 || formStep === 3 || formStep === 4) && (
              <div className="space-y-3">
                {error && (error.includes('reCAPTCHA') || error.includes('verify')) && (
                  <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                    <p className="text-red-700 font-medium">⚠️ {error}</p>
                  </div>
                )}
                <div className="flex justify-center py-6">
                  <ReCAPTCHA
                    ref={captchaRef}
                    sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                    onChange={(value) => setCaptchaValue(value)}
                  />
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-4 mt-12 pt-8 border-t border-gray-300">
              {formStep > 1 && (
                <button
                  type="button"
                  onClick={goToPrevStep}
                  className="flex-1 px-6 py-4 border-2 border-indigo-950 text-indigo-950 font-bold rounded-xl hover:bg-indigo-50 transition-all duration-300 text-lg"
                >
                  ← Previous
                </button>
              )}
              {formStep < 4 ? (
                <button
                  type="button"
                  onClick={goToNextStep}
                  className="flex-1 px-6 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 text-lg transform hover:scale-105"
                >
                  Next →
                </button>
              ) : (
                <button
                  type="submit"
                  className="flex-1 px-6 py-4 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 text-lg flex items-center justify-center gap-3 transform hover:scale-105"
                >
                  <CheckCircle className="w-6 h-6" />
                  Submit Campaign
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Donation Type Modal */}
        {showDonationModal && (
          <div className="fixed inset-0 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 bg-gradient-to-r from-indigo-950 to-indigo-900 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                <h3 className="text-2xl font-bold text-white">
                  {formData.donationType === "Cash" && "💰 Cash Donation Details"}
                  {formData.donationType === "In-Kind" && "📦 In Kind Donation Details"}
                  {formData.donationType === "Services" && "🤝 Services Donation Details"}
                </h3>
                <button
                  onClick={() => setShowDonationModal(false)}
                  className="text-white hover:text-indigo-950 hover:bg-orange-400 rounded-full p-2 transition-all duration-300 hover:scale-110 hover:shadow-lg"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-8 space-y-6">
                {/* CASH DONATIONS */}
                {formData.donationType === "Cash" && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-indigo-950 mb-2">
                        Goal Amount (₱) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="goalAmount"
                        value={formData.goalAmount}
                        onChange={handleInputChange}
                        placeholder="e.g., 50000"
                        min="0"
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-indigo-950 mb-2">
                          GCash Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="gcashName"
                          value={formData.gcashName}
                          onChange={handleInputChange}
                          placeholder="Account holder name"
                          className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-indigo-950 mb-2">
                          GCash Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="gcashNumber"
                          value={formData.gcashNumber}
                          onChange={handleInputChange}
                          placeholder="09XX XXX XXXX"
                          className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="border-t-2 border-gray-300 pt-6">
                      <label className="block text-sm font-semibold text-indigo-950 mb-4">
                        GCash QR Code <span className="text-red-500">*</span>
                      </label>
                      <div className="border-2 border-dashed border-blue-400 rounded-lg p-8 flex flex-col items-center justify-center text-gray-600 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
                        {qrCodePreview ? (
                          <div className="flex flex-col items-center">
                            <img src={qrCodePreview} alt="QR Preview" className="w-32 h-32 mb-3 border-2 border-blue-300 rounded-lg" />
                            <p className="text-sm text-green-600 font-medium">✓ QR Code uploaded</p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center">
                            <Upload className="w-10 h-10 text-gray-400 mb-2" />
                            <p className="text-sm font-medium">Click to upload QR code</p>
                            <p className="text-xs mt-1">PNG, JPG up to 5MB</p>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQrCodeChange}
                          className="hidden"
                          id="modal-qr-code"
                        />
                        <label htmlFor="modal-qr-code" className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition cursor-pointer font-medium">
                          {qrCodePreview ? 'Change QR Code' : 'Select QR Code'}
                        </label>
                      </div>
                      {error && error.includes('QR') && (
                        <p className="mt-2 text-sm text-red-600 font-medium">⚠️ {error}</p>
                      )}
                    </div>

                    <div className="border-t-2 border-gray-300 pt-6">
                      <p className="text-sm font-semibold text-indigo-950 mb-4">Optional: Additional Payment Methods</p>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-indigo-950 mb-2">Bank Name</label>
                          <input
                            type="text"
                            name="bankName"
                            value={formData.bankName}
                            onChange={handleInputChange}
                            placeholder="Account holder name"
                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-indigo-950 mb-2">Bank Number</label>
                          <input
                            type="text"
                            name="bankNumber"
                            value={formData.bankNumber}
                            onChange={handleInputChange}
                            placeholder="XXXX-XXXX-XXXX"
                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="block text-sm font-semibold text-indigo-950 mb-2">PayPal / E-wallet Link</label>
                        <input
                          type="text"
                          name="paypalLink"
                          value={formData.paypalLink}
                          onChange={handleInputChange}
                          placeholder="https://paypal.me/username"
                          className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* IN KIND DONATIONS */}
                {formData.donationType === "In-Kind" && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-indigo-950 mb-2">
                        Accepted In Kind Items <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="acceptedGoods"
                        rows="5"
                        value={formData.acceptedGoods}
                        onChange={handleInputChange}
                        placeholder="List the items you accept (e.g., Food items, Clothing, Books, Medical supplies, etc.)..."
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none resize-none"
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-indigo-950 mb-3">
                        Upload In Kind Photo <span className="text-red-500">*</span>
                      </label>
                      <div className="border-2 border-dashed border-gray-400 rounded-lg p-8 flex flex-col items-center justify-center text-gray-600 cursor-pointer hover:border-green-500 hover:bg-green-50 transition">
                        {goodsPhotoPreview ? (
                          <div className="flex flex-col items-center">
                            <img src={goodsPhotoPreview} alt="Goods Preview" className="w-32 h-32 mb-3 object-cover rounded-lg border-2 border-green-300" />
                            <p className="text-sm text-green-600 font-medium">✓ Photo selected</p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center">
                            <Upload className="w-10 h-10 text-gray-400 mb-2" />
                            <p className="text-sm font-medium">Click to upload photo</p>
                            <p className="text-xs mt-1">PNG, JPG up to 5MB</p>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleGoodsPhotoChange}
                          className="hidden"
                          id="modal-goods-photo"
                        />
                        <label htmlFor="modal-goods-photo" className="mt-4 px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition cursor-pointer font-medium">
                          {goodsPhotoPreview ? 'Change Photo' : 'Select Photo'}
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* SERVICES DONATIONS */}
                {formData.donationType === "Services" && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-indigo-950 mb-2">
                        Accepted Services <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="acceptedGoods"
                        rows="5"
                        value={formData.acceptedGoods}
                        onChange={handleInputChange}
                        placeholder="Describe the services you need (e.g., Construction work, Healthcare services, Transportation, Professional consultation, etc.)..."
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none resize-none"
                      ></textarea>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 bg-gray-50 px-8 py-4 border-t-2 border-gray-200 flex gap-4 justify-end rounded-b-2xl">
                <button
                  onClick={() => setShowDonationModal(false)}
                  className="px-6 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowDonationModal(false)}
                  className="px-6 py-2 bg-gradient-to-r from-indigo-950 to-indigo-900 text-white rounded-lg hover:shadow-lg font-medium transition"
                >
                  Done ✓
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Back to Home Link */}
        <div className="text-center">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-indigo-600 hover:text-orange-500 font-bold transition-colors duration-300 text-lg"
          >
            ← Back to Home
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-in-out;
        }
      `}</style>
    </div>
  );
}
