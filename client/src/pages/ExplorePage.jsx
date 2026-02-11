import { useNavigate } from "react-router-dom";
import { Heart, TrendingUp, Users, Calendar, ArrowLeft, AlertCircle, Loader, X, Mail, Phone } from "lucide-react";
import { useState, useEffect } from "react";
import { getApprovedCampaigns } from "../api/campaignApi";

const ExplorePage = () => {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getApprovedCampaigns();
      
      // Format the data for display
      const formattedCampaigns = data.map(campaign => ({
        id: campaign._id,
        category: campaign.category || "Community",
        title: campaign.title,
        description: campaign.shortDescription,
        image: campaign.campaignPhoto || "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=500&h=300&fit=crop",
        raised: campaign.currentAmount || 0,
        goal: campaign.goalAmount,
        priority: campaign.isHighPriority || false,
        donors: campaign.donors || 0,
        beneficiary: campaign.beneficiaryName,
        email: campaign.email,
        contactNumber: campaign.contactNumber,
      }));
      
      setCampaigns(formattedCampaigns);
      
      // If no campaigns but no error, show helpful message
      if (formattedCampaigns.length === 0 && !error) {
        setError(null); // Clear error so we show "No Campaigns Yet"
      }
    } catch (err) {
      console.error("Failed to fetch campaigns:", err);
      setError("Failed to load campaigns. Make sure the backend server is running (npm start in server folder)");
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDonate = (campaignId) => {
    // Check if user is logged in as a donor
    const donorToken = sessionStorage.getItem("donorToken") || localStorage.getItem("donorToken");
    const donorData = sessionStorage.getItem("donorData") || localStorage.getItem("donorData");

    if (!donorToken || !donorData) {
      // User is not logged in, redirect to donor login
      // Pass the campaign ID so we can redirect back after login
      sessionStorage.setItem("redirectAfterLogin", `/donor/donate-now/${campaignId}`);
      navigate("/donor-login");
      return;
    }

    // User is logged in, proceed to donation page
    navigate(`/donor/donate-now/${campaignId}`);
  };

  const handleShowDetails = (campaign) => {
    setSelectedCampaign(campaign);
  };

  const closeDetailsModal = () => {
    setSelectedCampaign(null);
  };

  const calculateProgress = (raised, goal) => {
    return (raised / goal) * 100;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-950 to-indigo-900 text-white py-8 px-6 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="bg-orange-500 p-3 rounded-xl shadow-lg">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold">SDDMS</h1>
            </div>
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2 px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-all duration-300 border border-white/40 backdrop-blur-sm font-medium"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Home
            </button>
          </div>
          
          <div>
            <h2 className="text-4xl font-bold mb-2">Explore Donations</h2>
            <p className="text-indigo-200 text-lg">
              Discover and support verified student campaigns that make a real difference
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-16">
        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader className="w-12 h-12 text-indigo-950 animate-spin mb-4" />
            <p className="text-lg text-gray-600 font-medium">Loading campaigns...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-8 flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-red-800 mb-1">Unable to Load Campaigns</h3>
              <p className="text-red-700 text-sm">{error}</p>
              <button
                onClick={fetchCampaigns}
                className="mt-3 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && campaigns.length === 0 && (
          <div className="text-center py-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300">
            <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No Campaigns Yet</h3>
            <p className="text-gray-600 mb-6">Check back soon for verified campaigns to support.</p>
            <button
              onClick={fetchCampaigns}
              className="bg-indigo-950 hover:bg-indigo-900 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              Refresh
            </button>
          </div>
        )}

        {/* Campaign Grid */}
        {!loading && campaigns.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="bg-white rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 group"
            >
              {/* Image Container */}
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={campaign.image}
                  alt={campaign.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                
                {/* Progress Bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-950 to-indigo-800 transition-all duration-500"
                    style={{ width: `${calculateProgress(campaign.raised, campaign.goal)}%` }}
                  />
                </div>

                {/* Priority Badge */}
                {campaign.priority && (
                  <div className="absolute top-4 right-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1 shadow-lg">
                    <TrendingUp className="w-3 h-3" />
                    High Priority
                  </div>
                )}

                {/* Category Badge */}
                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-lg text-xs font-bold text-indigo-950 shadow-md">
                  {campaign.category}
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-indigo-950 mb-2 line-clamp-2 group-hover:text-orange-500 transition-colors duration-300">
                  {campaign.title}
                </h3>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                  {campaign.description}
                </p>

                {/* Donation Type & Donors */}
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-indigo-950">
                      💰 {campaign.accepting}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Users className="w-4 h-4" />
                    {campaign.donors}
                  </div>
                </div>

                {/* Progress Info */}
                <div className="mb-4">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-sm font-semibold text-indigo-950">
                      ₱{campaign.raised.toLocaleString()} / ₱{campaign.goal.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-orange-500">
                      {calculateProgress(campaign.raised, campaign.goal).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 to-orange-500 transition-all duration-500"
                      style={{ width: `${calculateProgress(campaign.raised, campaign.goal)}%` }}
                    />
                  </div>
                </div>

                {/* Deadline */}
                <div className="flex items-center gap-1 mb-6 text-sm text-gray-500">
                  <Calendar className="w-4 h-4" />
                  <span>Deadline: {campaign.deadline}</span>
                </div>

                {/* Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDonate(campaign.id)}
                    className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-3 px-4 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105"
                  >
                    Donate Now
                  </button>
                  <button
                    onClick={() => handleShowDetails(campaign)}
                    className="px-4 py-3 border-2 border-indigo-200 text-indigo-950 font-bold rounded-xl hover:border-indigo-950 hover:bg-indigo-50 transition-all duration-300"
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>
          ))}
          </div>
        )}

        {/* Submit Campaign Section */}
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-2 border-gray-200 rounded-3xl p-8 md:p-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="text-4xl">📋</span>
            <h3 className="text-3xl font-bold text-indigo-950">Submit a Campaign Request</h3>
          </div>
          <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
            Need help? Submit your campaign for review. No login required.
          </p>
          <button
            onClick={() => navigate("/create-campaign")}
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-4 px-12 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 text-lg transform hover:scale-105"
          >
            Submit New Campaign
          </button>
        </div>

        {/* Campaign Details Modal */}
        {selectedCampaign && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Header with Close Button */}
              <div className="sticky top-0 bg-gradient-to-r from-indigo-950 to-indigo-900 text-white p-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Campaign Details</h2>
                <button
                  onClick={closeDetailsModal}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Content */}
              <div className="p-8 space-y-6">
                {/* Campaign Image */}
                <div className="rounded-2xl overflow-hidden">
                  <img
                    src={selectedCampaign.image}
                    alt={selectedCampaign.title}
                    className="w-full h-96 object-cover"
                  />
                </div>

                {/* Title & Category */}
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-indigo-950 text-white px-4 py-2 rounded-lg text-sm font-bold">
                      {selectedCampaign.category}
                    </span>
                    {selectedCampaign.priority && (
                      <span className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1">
                        <TrendingUp className="w-4 h-4" />
                        High Priority
                      </span>
                    )}
                  </div>
                  <h3 className="text-3xl font-bold text-indigo-950 mb-2">{selectedCampaign.title}</h3>
                </div>

                {/* Full Description */}
                <div className="bg-gray-50 p-6 rounded-xl">
                  <h4 className="font-bold text-indigo-950 mb-3">About This Campaign</h4>
                  <p className="text-gray-700 leading-relaxed">{selectedCampaign.description}</p>
                </div>

                {/* Progress Section */}
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl">
                  <div className="flex justify-between items-baseline mb-3">
                    <span className="font-bold text-indigo-950">
                      ₱{selectedCampaign.raised.toLocaleString()} / ₱{selectedCampaign.goal.toLocaleString()}
                    </span>
                    <span className="text-lg font-bold text-orange-600">
                      {calculateProgress(selectedCampaign.raised, selectedCampaign.goal).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 to-orange-600 transition-all duration-500"
                      style={{ width: `${calculateProgress(selectedCampaign.raised, selectedCampaign.goal)}%` }}
                    />
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-4 rounded-xl text-center">
                    <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-indigo-950">{selectedCampaign.donors}</p>
                    <p className="text-sm text-gray-600">Donors</p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-xl text-center">
                    <Calendar className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                    <p className="text-lg font-bold text-indigo-950">Deadline</p>
                    <p className="text-sm text-gray-600">{selectedCampaign.deadline || 'Not specified'}</p>
                  </div>
                </div>

                {/* Beneficiary Information */}
                <div className="bg-green-50 p-6 rounded-xl">
                  <h4 className="font-bold text-indigo-950 mb-4">Beneficiary Information</h4>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">👤</span>
                      <div>
                        <p className="text-xs text-gray-600 uppercase font-semibold">Beneficiary Name</p>
                        <p className="font-bold text-indigo-950">{selectedCampaign.beneficiary || 'Not specified'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                      <div>
                        <p className="text-xs text-gray-600 uppercase font-semibold">Email</p>
                        <p className="font-bold text-indigo-950 break-all">{selectedCampaign.email || 'Not provided'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                      <div>
                        <p className="text-xs text-gray-600 uppercase font-semibold">Contact Number</p>
                        <p className="font-bold text-indigo-950">{selectedCampaign.contactNumber || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      handleDonate(selectedCampaign.id);
                      closeDetailsModal();
                    }}
                    className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-3 px-4 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105"
                  >
                    Donate Now
                  </button>
                  <button
                    onClick={closeDetailsModal}
                    className="px-6 py-3 border-2 border-indigo-200 text-indigo-950 font-bold rounded-xl hover:border-indigo-950 hover:bg-indigo-50 transition-all duration-300"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ExplorePage;
