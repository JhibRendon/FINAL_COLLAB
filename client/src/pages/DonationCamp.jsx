// src/pages/donor/DonationCamp.jsx
import { useNavigate, useLocation } from "react-router-dom";
import { Heart, Gift, Coins, LogOut, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getAllCampaigns } from "../api/donorApi";
import API_CONFIG from "../config/apiConfig.js";
import NotificationBell from "../components/NotificationBell.jsx";
import { getDonorData, getDonorEmail, clearDonorStorage } from "../utils/storageHelper.js";
import axios from "axios";

const DonationCamp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [campaigns, setCampaigns] = useState([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    donationType: "",
    sortBy: "newest"
  });

  const handleDashboard = () => navigate("/donor-dashboard");
  const handleMyDonations = () => navigate("/my-donations");
  const handleCreateCamp = () => navigate("/create-camp");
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

  const isActive = (path) => location.pathname === path;

  // Function to load user data from localStorage (matches DonorDashboard.jsx logic)
  const loadUserFromStorage = () => {
    const data = getDonorData();
    if (data) {
      const firstName = data.name ? data.name.split(" ")[0] : "Donor";
      console.log("📱 Loading donor from storage:", firstName);
      setUser({ 
        ...data,
        firstName,
        name: data.name || "Donor",
        email: data.email || "",
        avatar: data.avatar || data.profileImage || "",
        contactNumber: data.contactNumber || "",
        address: data.address || ""
      });
    } else {
      console.warn("⚠️ No donor data found in localStorage");
    }
  };

  // Get user info from localStorage on mount
  useEffect(() => {
    loadUserFromStorage();

    // Listen for storage changes from other pages
    const handleStorageChange = (e) => {
      if (e.key === "donor" || e.key === "donorProfile" || e.key === "user") {
        console.log("🔄 Storage changed, reloading user data...");
        loadUserFromStorage();
      }
    };

    // Listen for page visibility changes (when user returns to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log("📱 Page became visible, checking for updates...");
        loadUserFromStorage();
      }
    };

    // Listen for custom donor data updated event
    const handleDonorDataUpdated = (event) => {
      console.log("🔔 Donor data updated event received:", event.detail);
      loadUserFromStorage();
    };

    window.addEventListener("storage", handleStorageChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("donorDataUpdated", handleDonorDataUpdated);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("donorDataUpdated", handleDonorDataUpdated);
    };
  }, []);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API_CONFIG.DONOR}/categories`);
        setCategories(response.data);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        // Get donor email using the storage helper (handles multi-user support)
        const donorEmail = getDonorEmail();
        
        // If no email found, still fetch campaigns (just won't filter donated ones)
        // This is fine - the API will return all approved campaigns
        
        const data = await getAllCampaigns(); // ✅ This now filters out donated campaigns
        setCampaigns(data || []);
      } catch (error) {
        console.error("Failed to fetch campaigns:", error);
        setCampaigns([]);
      }
    };

    fetchCampaigns();
  }, [location.pathname, user]); // Refresh when navigating back to this page or user changes

  // Filter and sort campaigns
  useEffect(() => {
    let filtered = [...campaigns];

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(camp => 
        camp.title?.toLowerCase().includes(searchLower) ||
        camp.shortDescription?.toLowerCase().includes(searchLower) ||
        camp.fullStory?.toLowerCase().includes(searchLower) ||
        camp.beneficiaryName?.toLowerCase().includes(searchLower) ||
        camp.category?.toLowerCase().includes(searchLower)
      );
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter(camp => camp.category === filters.category);
    }

    // Donation type filter
    if (filters.donationType) {
      filtered = filtered.filter(camp => {
        if (filters.donationType === "Cash") return camp.donationType === "Cash";
        if (filters.donationType === "Goods") return camp.donationType === "Goods";
        if (filters.donationType === "Both") return camp.donationType === "Both";
        return true;
      });
    }

    // Sort
    if (filters.sortBy === "newest") {
      filtered.sort((a, b) => new Date(b.createdAt || b._id) - new Date(a.createdAt || a._id));
    } else if (filters.sortBy === "oldest") {
      filtered.sort((a, b) => new Date(a.createdAt || a._id) - new Date(b.createdAt || b._id));
    } else if (filters.sortBy === "deadline") {
      filtered.sort((a, b) => {
        const dateA = a.deadline ? new Date(a.deadline) : new Date(0);
        const dateB = b.deadline ? new Date(b.deadline) : new Date(0);
        return dateA - dateB;
      });
    }

    setFilteredCampaigns(filtered);
  }, [campaigns, filters]);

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
            {user?.avatar ? (
              <img 
                src={user.avatar} 
                alt="Profile" 
                className="w-8 h-8 rounded-full mr-2 flex-shrink-0 object-cover border-2 border-white"
              />
            ) : (
              <div className="w-8 h-8 bg-white rounded-full mr-2 flex-shrink-0"></div>
            )}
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
              onClick={handleDashboard}
              active={isActive("/donor-dashboard")}
            />
            <SidebarBtn
              icon={<Gift className="w-4 h-4" />}
              text="Explore Donations"
              onClick={() => {}}
              active={isActive("/donation-camp")}
            />
            <SidebarBtn
              icon={<Coins className="w-4 h-4" />}
              text="My Donations"
              onClick={handleMyDonations}
              active={isActive("/my-donations")}
            />
            <SidebarBtn
              icon={<Settings className="w-4 h-4" />}
              text="Settings"
              onClick={() => navigate("/donor-settings")}
              active={isActive("/donor-settings")}
            />
          </nav>
        </div>

        {/* Logout - Fixed at bottom */}
  <div className="border-t border-indigo-900 pt-4 px-4">
    <button
      onClick={handleLogout}
      className="w-full text-left px-4 py-3 rounded-lg hover:bg-indigo-900 transition flex items-center gap-3 text-red-400 hover:text-red-300"
    >
      <LogOut className="w-5 h-5" />
      <span>Logout</span>
    </button>
  </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-60 ">
        {/* HEADER */}
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950">
              Explore Donations
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Browse and support the causes you care about
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <button
              onClick={handleCreateCamp}
              className="bg-indigo-950 hover:bg-indigo-900 text-white font-bold px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5"
            >
              + Create Campaign
            </button>
          </div>
        </header>

        {/* SEARCH + FILTER BAR */}
        <div className="flex flex-wrap items-center justify-between rounded-xl mb-6 gap-3 bg-white p-4 border border-gray-200 shadow-sm">
          <div className="flex items-center w-full md:w-1/3 bg-gray-50 border border-gray-300 rounded-lg px-3 py-2.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 text-gray-400 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M10 18a8 8 0 100-16 8 8 0 000 16z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search campaign or keywords..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="bg-transparent flex-1 outline-none text-sm text-gray-700 placeholder-gray-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select 
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="border border-gray-300 text-sm rounded-lg px-3 py-2.5 bg-white hover:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select 
              value={filters.donationType}
              onChange={(e) => setFilters({ ...filters, donationType: e.target.value })}
              className="border border-gray-300 text-sm rounded-lg px-3 py-2.5 bg-white hover:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
            >
              <option value="">All Types</option>
              <option value="Cash">Cash Only</option>
              <option value="Goods">Goods Only</option>
              <option value="Both">Cash & Goods</option>
            </select>

            <select 
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              className="border border-gray-300 text-sm rounded-lg px-3 py-2.5 bg-white hover:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="deadline">Deadline Soon</option>
            </select>
          </div>
        </div>

        {/* CAMPAIGN CARDS */}
        {filteredCampaigns.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCampaigns.map((camp) => {
              // Calculate progress based on actual campaign fields
              const goalAmount = camp.goalAmount || 0;
              const currentAmount = camp.currentAmount || 0;
              const progress = goalAmount > 0 
                ? Math.min((currentAmount / goalAmount) * 100, 100) 
                : 0;
              
              // Format deadline
              const deadline = camp.deadline 
                ? new Date(camp.deadline).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                  })
                : 'No deadline';
              
              // Get donation type display
              const donationType = camp.donationType || 'N/A';
              const donationTypeBadge = donationType === 'Cash' 
                ? '💰 Cash' 
                : donationType === 'Goods' 
                ? '📦 Goods' 
                : '💰📦 Both';

              return (
                <div
                  key={camp._id}
                  className="bg-white rounded-2xl shadow-md border border-gray-200 hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col transform hover:-translate-y-1"
                >
                  {/* Campaign Image */}
                  <div className="relative h-48 w-full overflow-hidden">
                    <img
                      src={camp.campaignPhoto || '/BUKSU.jpg'}
                      alt={camp.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    {/* Category Badge */}
                    <div className="absolute top-3 left-3">
                      <span className="bg-indigo-950 text-white text-xs font-semibold px-3 py-1 rounded-full">
                        {camp.category || 'General'}
                      </span>
                    </div>
                    {/* Donation Type Badge */}
                    <div className="absolute top-3 right-3">
                      <span className="bg-green-500 text-white text-xs font-semibold px-3 py-1 rounded-full">
                        {donationTypeBadge}
                      </span>
                    </div>
                  </div>

                  {/* Campaign Content */}
                  <div className="p-5 flex-1 flex flex-col">
                    {/* Title */}
                    <h2 className="text-indigo-950 font-bold text-xl mb-2 line-clamp-2">
                      {camp.title}
                    </h2>
                    
                    {/* Description */}
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-1">
                      {camp.shortDescription || camp.fullStory || 'No description available'}
                    </p>

                    {/* Campaign Info */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-semibold text-gray-700 w-20">Beneficiary:</span>
                        <span className="flex-1">{camp.beneficiaryName || 'N/A'}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-semibold text-gray-700 w-20">Deadline:</span>
                        <span className="flex-1">{deadline}</span>
                      </div>
                      {camp.location && (
                        <div className="flex items-center text-sm text-gray-600">
                          <span className="font-semibold text-gray-700 w-20">Location:</span>
                          <span className="flex-1">{camp.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    {(camp.donationType === 'Cash' || camp.donationType === 'Both') && goalAmount > 0 && (
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-semibold text-gray-700">Progress</span>
                          <span className="text-sm font-bold text-indigo-950">{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-700 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-between items-center mt-1 text-xs text-gray-600">
                          <span>₱{currentAmount.toLocaleString()}</span>
                          <span>₱{goalAmount.toLocaleString()} goal</span>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-auto pt-4">
                      <button
                        onClick={() => navigate(`/donor/donate-now/${camp._id}`)}
                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                      >
                        Donate Now
                      </button>
                      <button
                        onClick={() => navigate(`/donor/donate-now/${camp._id}`)}
                        className="flex-1 border-2 border-indigo-950 text-indigo-950 font-bold px-4 py-2.5 rounded-lg hover:bg-indigo-50 transition-all duration-200 transform hover:-translate-y-0.5"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        ) : campaigns.length > 0 ? (
          <div className="text-center mt-10 py-12">
            <p className="text-gray-500 text-lg mb-2">No campaigns match your filters</p>
            <p className="text-gray-400 text-sm">
              Try adjusting your search or filter criteria
            </p>
          </div>
        ) : (
          <div className="text-center mt-10 py-12">
            <p className="text-gray-500 text-lg mb-2">No campaigns available</p>
            <p className="text-gray-400 text-sm">
              All approved campaigns you haven't donated to will appear here
            </p>
          </div>
        )}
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

export default DonationCamp;
