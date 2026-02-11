import { useNavigate } from "react-router-dom";

const LandingPage = () => {
  const navigate = useNavigate();

  const handleDonorLogin = () => {
    navigate("/donor-login");
  };
  const handleDonorRegistration = () => {
    navigate("/donor-registration");
  };
  const handleExplorePage = () => {
    navigate("/explore");
  };

  const handleLearnMore = () => {
    navigate("/learn-more");
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    const email = e.target.querySelector('input[type="email"]')?.value;
    if (email) {
      alert(`✅ Successfully subscribed with ${email}!`);
      e.target.reset();
    } else {
      alert("⚠️ Please enter a valid email address");
    }
  };

  const handleAboutUs = () => {
    alert("📖 About Us page - Coming soon!");
  };

  const handleContact = () => {
    alert("📧 Contact page - Coming soon!");
  };

  const handleTerms = () => {
    alert("📋 Terms & Conditions - Coming soon!");
  };

  const handlePrivacy = () => {
    alert("🔒 Privacy Policy - Coming soon!");
  };

  const handleCookieSettings = () => {
    alert("🍪 Cookie Settings - Coming soon!");
  };

  const handleDoNotSell = () => {
    alert("🚫 Do Not Sell My Info - Coming soon!");
  };

  const handleLearnMoreSupport = () => {
    alert("📚 Learn More about submitting your campaign:\n\n✓ No registration required\n✓ Quick & easy form\n✓ Reviewed within 24-48 hours\n✓ Get help from our community");
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-base scroll-smooth">
      {/* HEADER */}
      <header className="bg-indigo-950 text-white flex justify-between items-center px-8 py-3 shadow-md">
        <div className="flex items-center gap-3">
          <img src="/logo_white.png" alt="Logo" className="w-9 h-9" />
          <h1 className="text-xl font-bold">SDDMS</h1>
        </div>

        <nav className="flex gap-6 text-sm font-semibold">
          <a href="#" className="hover:text-indigo-300">
            ABOUT US
          </a>
          <a href="#" className="hover:text-indigo-300">
            CONTACT
          </a>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section
        className="relative bg-cover bg-center flex flex-col justify-center items-center text-white px-6 py-20 md:flex-row md:items-start md:justify-center gap-10 min-h-screen"
        style={{ backgroundImage: "url('/BUKSU.jpg')" }}
      >
        {/* overlay */}
        <div className="absolute inset-0 bg-indigo-950/55"></div>

        {/* LEFT SIDE - TEXT */}
        <div className="relative z-10 text-left md:w-1/2 space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold leading-snug drop-shadow-lg">
            Student Donation Drive Management System
          </h1>
          <p className="mt-6 text-lg text-gray-200 leading-relaxed">
            An easy-to-use platform where donors can contribute and track their
            impact, while administrators manage drives, monitor contributions,
            and ensure accountability in every donation.
          </p>
          <div className="mt-15 flex gap-4">
            <button 
              onClick={handleExplorePage}
              className="bg-indigo-950 hover:bg-indigo-900 text-white font-semibold py-3 px-8 rounded-lg shadow-lg hover:scale-105 transition duration-200">
              EXPLORE DONATIONS
            </button>
            <button 
              onClick={handleLearnMore}
              className="bg-white text-indigo-950 font-semibold py-3 px-8 rounded-lg shadow-lg hover:bg-indigo-100 hover:scale-105 transition duration-200 border-2 border-white">
              LEARN MORE
            </button>
          </div>
        </div>

        {/* RIGHT SIDE - LOGIN CARD */}
        <div className="relative z-10">
          <div className="bg-white text-gray-800 rounded-2xl shadow-2xl p-8 w-[26rem] lg:w-[28rem] border-l-[10px] border-indigo-900">
            <div className="flex flex-col items-center">
              <div className="bg-indigo-100 p-4 rounded-full mb-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8 text-indigo-700"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-indigo-900 tracking-wide">
                W E L C O M E
              </h2>
              <p className="text-center text-gray-600 text-sm mt-3 leading-relaxed">
                Login to access your dashboard or register to start contributing
                to meaningful causes.
              </p>

              {/* Buttons */}
              <div className="flex flex-col items-center w-full">
                <div className="flex items-center w-full mt-6 gap-3">
                  <button
                    onClick={handleDonorLogin}
                    className="flex-1 bg-indigo-950 text-white font-semibold py-3 rounded-lg hover:bg-indigo-900 hover:scale-[1.02] transition-all duration-200 shadow-md"
                  >
                    LOGIN ACCOUNT
                  </button>

                  <button
                    className="p-3 bg-white border border-gray-300 rounded-full shadow-sm hover:bg-gray-50 hover:shadow-md transition"
                    title="Sign in with Google"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 48 48"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.94 0 7.05 1.64 9.14 3.02l6.81-6.81C35.65 2.5 30.24 0 24 0 14.74 0 6.77 5.64 3.02 13.82l7.96 6.19C12.9 14.4 17.98 9.5 24 9.5z"
                      />
                      <path
                        fill="#34A853"
                        d="M46.98 24.5c0-1.55-.14-3.05-.39-4.5H24v9h13.14c-.58 2.96-2.32 5.47-4.91 7.18l7.61 5.9C44.07 38.15 46.98 31.84 46.98 24.5z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M9.18 28.01A14.48 14.48 0 019 24c0-1.39.22-2.73.61-4l-7.96-6.19A23.88 23.88 0 000 24c0 3.83.9 7.45 2.49 10.68l7.96-6.67z"
                      />
                      <path
                        fill="#4285F4"
                        d="M24 48c6.24 0 11.53-2.06 15.38-5.59l-7.61-5.9C29.42 38.49 26.82 39.5 24 39.5c-6.02 0-11.1-4.9-12.98-11.51l-7.96 6.67C6.77 42.36 14.74 48 24 48z"
                      />
                    </svg>
                  </button>
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="about" className="bg-gradient-to-br from-gray-50 to-gray-100 text-center py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-5xl font-bold text-indigo-950 mb-4">
            HOW IT WORKS
          </h2>
          <p className="text-gray-600 mb-16 max-w-3xl mx-auto text-lg leading-relaxed">
            Discover how our donation system connects generous donors with
            communities in need, making giving easier, faster, and more
            transparent.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: "For Users",
                desc: "Create campaigns for educational needs, emergency funds, or community projects.",
                icon: "📋"
              },
              {
                title: "For Donors",
                desc: "Support student causes that matter to you with transparent donation tracking.",
                icon: "❤️"
              },
              {
                title: "For Admins",
                desc: "Manage campaigns, verify donors, and generate comprehensive reports.",
                icon: "⚙️"
              },
            ].map((item, index) => (
              <div
                key={index}
                className="group bg-white rounded-2xl shadow-md hover:shadow-2xl p-8 flex flex-col items-center transition-all duration-300 transform hover:-translate-y-2 border border-gray-100"
              >
                <div className="text-6xl mb-5 transform group-hover:scale-110 transition-transform duration-300">
                  {item.icon}
                </div>
                <h3 className="text-2xl font-bold text-indigo-950 mb-3">{item.title}</h3>
                <p className="text-gray-600 text-center text-base leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE SDDMS SECTION */}
      <section className="bg-white py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold text-indigo-950 mb-4">
              Why Choose SDDMS?
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Our platform ensures transparency, security, and impact for every donation
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: "🛡️",
                title: "Verified Campaigns",
                desc: "All campaigns are reviewed and approved by our admin team"
              },
              {
                icon: "💳",
                title: "Easy Donations",
                desc: "Donate cash or goods with just a few clicks"
              },
              {
                icon: "👥",
                title: "Community Driven",
                desc: "Built by students, for students who need support"
              },
              {
                icon: "📊",
                title: "Track Impact",
                desc: "See exactly where your donations go and their impact"
              }
            ].map((item, index) => (
              <div
                key={index}
                className="group bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-8 text-center border border-indigo-100 hover:border-indigo-300 transition-all duration-300 hover:shadow-lg"
              >
                <div className="text-5xl mb-4 transform group-hover:scale-125 group-hover:-rotate-12 transition-all duration-300">
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold text-indigo-950 mb-3">
                  {item.title}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION SECTION */}
      <section className="bg-gradient-to-r from-indigo-950 to-indigo-900 py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Want to Help */}
            <div className="bg-gradient-to-br from-indigo-900/50 to-indigo-800/50 backdrop-blur-md rounded-3xl p-10 border border-indigo-500/30 text-white transform hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/20">
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                <span className="text-4xl">❤️</span>
              </div>
              <h3 className="text-3xl font-bold mb-4 text-center">
                Want to Help?
              </h3>
              <p className="text-indigo-100 text-center mb-8 leading-relaxed">
                Join our community of compassionate donors and make a real impact on student lives
              </p>
              <button 
                onClick={handleDonorRegistration}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 mb-3"
              >
                Register as Donor
              </button>
              <button 
                onClick={handleExplorePage}
                className="w-full bg-indigo-900/40 hover:bg-indigo-800/50 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 border border-indigo-400/40 backdrop-blur-sm"
              >
                Browse Campaigns
              </button>
            </div>

            {/* Need Support */}
            <div className="bg-gradient-to-br from-indigo-900/50 to-indigo-800/50 backdrop-blur-md rounded-3xl p-10 border border-indigo-500/30 text-white transform hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/20">
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                <span className="text-4xl">👥</span>
              </div>
              <h3 className="text-3xl font-bold mb-4 text-center">
                Need Support?
              </h3>
              <p className="text-indigo-100 text-center mb-8 leading-relaxed">
                Submit your campaign and receive help from our caring community
              </p>
              <button 
                onClick={handleLearnMore}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 mb-3"
              >
                Submit Campaign
              </button>
              <p className="text-center text-sm text-gray-300 mt-3">
                No registration required • Reviewed within 24-48 hours
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gradient-to-b from-indigo-950 to-indigo-900 text-white py-16 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Stats Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16 pb-16 border-b border-indigo-800">
            <div className="text-center">
              <h3 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500 mb-2">
                250+
              </h3>
              <p className="text-indigo-200 text-lg">Campaigns Funded</p>
            </div>
            <div className="text-center">
              <h3 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-500 mb-2">
                1,500+
              </h3>
              <p className="text-indigo-200 text-lg">Active Donors</p>
            </div>
            <div className="text-center">
              <h3 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-500 mb-2">
                ₱2.5M+
              </h3>
              <p className="text-indigo-200 text-lg">Total Donations</p>
            </div>
          </div>

          {/* Footer Content */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-lg flex items-center justify-center overflow-hidden">
                  <img 
                    src="logo_white.png"
                    alt="SDDMS Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-xl font-bold">SDDMS</span>
              </div>
              <p className="text-indigo-200 text-sm leading-relaxed">
                Empowering students to help students through donations. A transparent platform connecting donors to verified causes.
              </p>
              {/* Social Links */}
              <div className="flex gap-4 mt-6">
                <a href="#" className="w-10 h-10 bg-white/10 hover:bg-orange-500 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110">
                  <span className="text-lg">f</span>
                </a>
                <a href="#" className="w-10 h-10 bg-white/10 hover:bg-orange-500 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110">
                  <span className="text-lg">𝕏</span>
                </a>
                <a href="#" className="w-10 h-10 bg-white/10 hover:bg-orange-500 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110">
                  <span className="text-lg">📷</span>
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-lg font-bold mb-6 text-white">Quick Links</h4>
              <ul className="space-y-3">
                <li>
                  <a href="#" onClick={handleExplorePage} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → Explore Donations
                  </a>
                </li>
                <li>
                  <a href="#about" className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → How It Works
                  </a>
                </li>
                <li>
                  <a href="#" onClick={handleDonorLogin} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → Login
                  </a>
                </li>
                <li>
                  <a href="#" onClick={handleDonorRegistration} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → Register
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-lg font-bold mb-6 text-white">Legal</h4>
              <ul className="space-y-3">
                <li>
                  <a href="#" onClick={(e) => { e.preventDefault(); handleAboutUs(); }} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → About Us
                  </a>
                </li>
                <li>
                  <a href="#" onClick={(e) => { e.preventDefault(); handleContact(); }} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → Contact
                  </a>
                </li>
                <li>
                  <a href="#" onClick={(e) => { e.preventDefault(); handleTerms(); }} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → Terms & Conditions
                  </a>
                </li>
                <li>
                  <a href="#" onClick={(e) => { e.preventDefault(); handlePrivacy(); }} className="text-indigo-200 hover:text-indigo-300 transition-colors duration-300 text-sm">
                    → Privacy Policy
                  </a>
                </li>
              </ul>
            </div>

            {/* Newsletter */}
            <div>
              <h4 className="text-lg font-bold mb-6 text-white">Stay Updated</h4>
              <p className="text-indigo-200 text-sm mb-4">
                Subscribe to get updates on new campaigns and impact stories
              </p>
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-sm text-white placeholder-indigo-300 focus:outline-none focus:border-orange-500 focus:bg-white/20 transition-all duration-300"
                  required
                />
                <button type="submit" className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-105">
                  Subscribe
                </button>
              </form>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-indigo-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-indigo-300 text-sm">
              © 2025 Student Donation Drive Management System. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <a href="#" onClick={(e) => { e.preventDefault(); handleCookieSettings(); }} className="text-indigo-300 hover:text-indigo-100 transition-colors duration-300 text-sm">
                Cookie Settings
              </a>
              <div className="w-1 h-1 bg-indigo-500 rounded-full"></div>
              <a href="#" onClick={(e) => { e.preventDefault(); handleDoNotSell(); }} className="text-indigo-300 hover:text-indigo-100 transition-colors duration-300 text-sm">
                Do Not Sell My Info
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>

  );
};

export default LandingPage;
