import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Heart, Coins, Gift, Calendar, LogOut, Settings } from "lucide-react";
import Swal from "sweetalert2";
import { getAllDonations } from "../api/donorApi.js";
import NotificationBell from "../components/NotificationBell.jsx";
import { getDonorData, getDonorEmail, clearDonorStorage } from "../utils/storageHelper.js";

const DonorDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalDonations: 0,
    totalAmount: 0,
    goods: 0,
    completed: 0,
  });

  const handleDonationCamp = () => navigate("/donation-camp");
  const handleMyDonations = () => navigate("/my-donations");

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
  const [user, setUser] = useState(null);

  // Function to load user data from localStorage with multi-user support
  const loadUserFromStorage = () => {
    // Get donor data from storageHelper (handles multi-user keys and fallback)
    const donor = getDonorData();
    
    if (donor) {
      const firstName = donor.name ? donor.name.split(" ")[0] : "Donor";
      console.log("📱 Loading donor:", firstName);
      setUser({ 
        ...donor,
        firstName,
        name: donor.name || "Donor",
        email: donor.email || "",
        avatar: donor.avatar || donor.profileImage || "",
        contactNumber: donor.contactNumber || "",
        address: donor.address || ""
      });
      return;
    }
    
    if (storedDonorProfile) {
      try {
        const data = JSON.parse(storedDonorProfile);
        const firstName = data.name ? data.name.split(" ")[0] : "Donor";
        console.log("📱 Loading donor from 'donorProfile' key:", firstName);
        setUser({
          ...data,
          firstName,
          name: data.name || "Donor",
          email: data.email || "",
          avatar: data.avatar || data.profileImage || "",
          contactNumber: data.contactNumber || "",
          address: data.address || ""
        });
        return;
      } catch (err) {
        console.error("Error parsing donorProfile:", err);
      }
    }
    
    if (storedUser) {
      try {
        const data = JSON.parse(storedUser);
        const firstName = data.name ? data.name.split(" ")[0] : "Donor";
        console.log("📱 Loading user from 'user' key:", firstName);
        setUser({ 
          ...data,
          firstName,
          name: data.name || "Donor",
          email: data.email || "",
          avatar: data.avatar || "",
          contactNumber: data.contactNumber || "",
          address: data.address || ""
        });
        return;
      } catch (err) {
        console.error("Error parsing user:", err);
      }
    }
    
    console.warn("⚠️ No donor data found in localStorage");
  };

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


  useEffect(() => {
    const fetchDonations = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get donor email using the storage helper (handles multi-user support)
        const donorEmail = getDonorEmail();

        if (!donorEmail) {
          setError("Donor email not found. Please login again.");
          setLoading(false);
          return;
        }

        const data = await getAllDonations(donorEmail.toLowerCase());

        if (!data || !Array.isArray(data)) {
          setDonations([]);
          setStats({ totalDonations: 0, totalAmount: 0, goods: 0, completed: 0 });
          setLoading(false);
          return;
        }

        setDonations(data);

        // Calculate stats from actual donations
        const totalDonations = data.length;
        const totalAmount = data.reduce((sum, d) => sum + (Number(d.cashAmount) || 0), 0);
        const goods = data.filter((d) =>
          d.type?.toLowerCase().includes("goods") || d.type?.toLowerCase() === "both"
        ).length;
        // Check for Complete status (case-insensitive)
        const completed = data.filter((d) => {
          const status = (d.status || "").toLowerCase();
          return status === "complete" || status === "completed" || status === "approved";
        }).length;

        setStats({ totalDonations, totalAmount, goods, completed });
      } catch (err) {
        console.error("Error fetching donations:", err);
        setError(
          err.response?.data?.message ||
            "Failed to load donations. Please try again later."
        );
        setDonations([]);
        setStats({ totalDonations: 0, totalAmount: 0, goods: 0, completed: 0 });
      } finally {
        setLoading(false);
      }
    };

    // Wait a bit for user to be loaded
    const timer = setTimeout(() => {
      if (user?.email || getDonorEmail()) {
        fetchDonations();
      } else {
        setLoading(false);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [user]);

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
<aside className="w-60 bg-indigo-950 text-white flex flex-col py-6 fixed left-0 top-0 h-screen">
  {/* LOGO + SYSTEM NAME */}
  <div className="text-center mb-6">
    <img src="/logo_white.png" alt="Logo" className="w-14 mx-auto mb-2" />
    <h1 className="text-sm font-medium leading-tight text-center">
      Student Donation Drive <br /> Management System
    </h1>
  </div>

  {/* USER BADGE */}
  <div className="flex items-center justify-center bg-indigo-900 rounded-full px-3 py-2 mb-5 w-44 mx-auto">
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
      {user?.firstName || user?.name || "Donor"}
    </span>
  </div>

  {/* SECTION LABEL */}
  <h2 className="text-lg font-bold mb-3 tracking-wide text-center">DONOR</h2>
  <hr className="border-white/30 w-3/4 mb-5 mx-auto" />

  {/* NAVIGATION BUTTONS */}
  <nav className="w-full flex flex-col items-center space-y-1 flex-1">
    <SidebarBtn
      icon={<Heart className="w-4 h-4" />}
      text="Dashboard"
      active={location.pathname === "/donor-dashboard"}
      onClick={() => navigate("/donor-dashboard")}
    />
    <SidebarBtn
      icon={<Gift className="w-4 h-4" />}
      text="Explore Donations"
      active={location.pathname === "/donation-camp"}
      onClick={() => navigate("/donation-camp")}
    />
    <SidebarBtn
      icon={<Coins className="w-4 h-4" />}
      text="My Donations"
      active={location.pathname === "/my-donations"}
      onClick={() => navigate("/my-donations")}
    />
    <SidebarBtn
      icon={<Settings className="w-4 h-4" />}
      text="Settings"
      active={location.pathname === "/donor-settings"}
      onClick={() => navigate("/donor-settings")}
    />
  </nav>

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
      <main className="flex-1 p-6 ml-60 ">
        {/* HEADER */}
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950">
              Donor Dashboard
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Welcome back, <span className="font-semibold text-indigo-600">{user?.firstName || user?.name || "Donor"}</span>
            </p>
          </div>
          <NotificationBell />
        </header>

        {/* KEY METRICS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Total Donations"
            value={stats.totalDonations}
            icon={<Heart className="w-8 h-8" />}
            color="red"
          />
          <MetricCard
            title="Goods Donated"
            value={stats.goods}
            icon={<Gift className="w-8 h-8" />}
            color="blue"
          />
          <MetricCard
            title="Total Amount"
            value={`₱${stats.totalAmount.toLocaleString()}`}
            icon={<Coins className="w-8 h-8" />}
            color="orange"
          />
          <MetricCard
            title="Completed Campaigns"
            value={stats.completed}
            icon={<Calendar className="w-8 h-8" />}
            color="green"
          />
        </div>

        {/* RECENT DONATIONS TABLE */}
        <section className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-blue-950">
            <div>
              <h2 className="text-lg font-bold text-white">
                Recent Donations
              </h2>
              <p className="text-blue-100 text-xs mt-0.5 font-medium">
                View and manage your recent donation submissions
              </p>
            </div>
            {donations.length > 0 && (
              <button
                onClick={handleMyDonations}
                className="bg-white text-blue-950 hover:bg-gray-100 text-xs font-bold px-4 py-1.5 rounded transition-all duration-200 shadow-sm hover:shadow-md"
              >
                View More
              </button>
            )}
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-950 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading your donations...</p>
              </div>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-500 mb-4 font-medium">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="bg-indigo-950 text-white px-6 py-2 rounded-lg hover:bg-indigo-900 transition-all duration-200 font-semibold"
              >
                Try Again
              </button>
            </div>
          ) : donations.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-4">
                <Gift className="w-16 h-16 text-gray-300 mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No Donations Yet</h3>
              <p className="text-gray-500 mb-6">
                You haven't made any donations yet. Start making a difference by exploring campaigns!
              </p>
              <button
                onClick={handleDonationCamp}
                className="bg-indigo-950 text-white px-8 py-3 rounded-lg hover:bg-indigo-900 transition-all duration-200 shadow-md hover:shadow-lg font-semibold"
              >
                Explore Donations
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-indigo-50 text-left text-gray-800 border-b border-gray-200">
                    <th className="p-4 font-bold text-gray-800">Campaign Name</th>
                    <th className="p-4 font-bold text-gray-800">Category</th>
                    <th className="p-4 font-bold text-gray-800">Donation Type</th>
                    <th className="p-4 font-bold text-gray-800">Date Donated</th>
                    <th className="p-4 font-bold text-gray-800">Amount</th>
                    <th className="p-4 font-bold text-gray-800">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.slice(0, 5).map((d) => {
                    const formattedDate = d.createdAt
                      ? new Date(d.createdAt).toLocaleDateString()
                      : d.date
                      ? new Date(d.date).toLocaleDateString()
                      : "—";
                    
                    // Get campaign info from populated driveId or use fallback
                    const campaignTitle = d.driveId?.title || d.driveName || "Campaign";
                    const category = d.driveId?.category || "General";
                    const displayAmount = d.type?.toLowerCase() === "goods" || d.type?.toLowerCase() === "both"
                      ? d.goodsDescription || "Goods"
                      : d.cashAmount 
                      ? `₱${Number(d.cashAmount).toLocaleString()}`
                      : "—";

                    // Determine status (case-insensitive)
                    const status = (d.status || "Pending").toLowerCase();
                    const isComplete = status === "complete" || status === "completed" || status === "approved";

                    const getStatusColor = (status) => {
                      if (status === "approved") return "bg-green-100 text-green-700 border border-green-300";
                      if (status === "pending") return "bg-yellow-100 text-yellow-700 border border-yellow-300";
                      if (status === "complete" || status === "completed") return "bg-blue-100 text-blue-700 border border-blue-300";
                      if (status === "archived") return "bg-gray-100 text-gray-700 border border-gray-300";
                      return "bg-gray-100 text-gray-700 border border-gray-300";
                    };

                    return (
                      <tr key={d._id} className="border-b hover:bg-gray-50 transition-colors duration-200">
                        <td className="p-4 font-semibold text-indigo-950 text-sm">{campaignTitle}</td>
                        <td className="p-4 text-sm">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold border border-blue-200">
                            {category}
                          </span>
                        </td>
                        <td className="p-4 text-sm">
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold border border-green-200">
                            {d.type || "—"}
                          </span>
                        </td>
                        <td className="p-4 text-gray-600 text-sm">{formattedDate}</td>
                        <td className="p-4 font-semibold text-indigo-950 text-sm">{displayAmount}</td>
                        <td className="p-4 text-sm">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(status)} border`}
                          >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {donations.length > 5 && (
                    <tr>
                      <td colSpan="6" className="text-center text-gray-500 py-4 bg-gray-50 hover:bg-gray-100 transition">
                        Showing 5 of {donations.length} donations
                        <button
                          onClick={handleMyDonations}
                          className="ml-2 text-indigo-950 hover:text-indigo-900 font-bold"
                        >
                          View all →
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

// Sidebar Button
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

// Metric Card Component (Modern Professional Design with Animations)
const MetricCard = ({ title, value, icon, color }) => {
  const colorClasses = {
    red: "bg-gradient-to-br from-red-50 to-red-100 border-red-200 text-red-700",
    blue: "bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 text-blue-700",
    orange: "bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200 text-orange-700",
    green: "bg-gradient-to-br from-green-50 to-green-100 border-green-200 text-green-700",
  };

  return (
    <div className={`${colorClasses[color]} border-2 rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-105`}>
      <div className="flex items-start justify-between">
        <div className="flex flex-col flex-1">
          <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
          <p className="text-4xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]} text-2xl`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default DonorDashboard;
