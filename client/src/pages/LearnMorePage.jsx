import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Clock, Users, Shield, Zap, FileText, Heart } from 'lucide-react';

export default function LearnMorePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('beneficiaries');

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-950 to-indigo-900 text-white pt-8 pb-16">
        <div className="max-w-6xl mx-auto px-4">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 mb-8 hover:text-orange-400 transition-colors duration-300"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          
          <h1 className="text-5xl font-bold mb-4">How It Works</h1>
          <p className="text-indigo-200 text-xl">
            Learn how to submit your campaign and connect with generous donors
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-16">
        {/* Quick Overview Section */}
        <section className="mb-20">
          <h2 className="text-4xl font-bold text-indigo-950 mb-12 text-center">Why Submit Your Campaign?</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 border-t-4 border-orange-500">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-500 rounded-lg flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-indigo-950 mb-2">Quick Process</h3>
              <p className="text-gray-600">Fill out a simple form in minutes - no registration needed</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 border-t-4 border-blue-500">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center mb-4">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-indigo-950 mb-2">Fast Review</h3>
              <p className="text-gray-600">Our team reviews campaigns within 24-48 hours</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 border-t-4 border-green-500">
              <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-500 rounded-lg flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-indigo-950 mb-2">Community Support</h3>
              <p className="text-gray-600">Connect with compassionate donors ready to help</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 border-t-4 border-purple-500">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-indigo-950 mb-2">Secure & Safe</h3>
              <p className="text-gray-600">Your information is protected and verified</p>
            </div>
          </div>
        </section>

        {/* Step-by-Step Process */}
        <section className="mb-20">
          <h2 className="text-4xl font-bold text-indigo-950 mb-12 text-center">Step-by-Step Process</h2>
          
          <div className="space-y-8">
            {/* Step 1 */}
            <div className="flex gap-8 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-orange-400 to-orange-500 text-white font-bold text-2xl">
                  1
                </div>
              </div>
              <div className="bg-white rounded-2xl p-8 shadow-lg flex-1 hover:shadow-xl transition-all duration-300">
                <h3 className="text-2xl font-bold text-indigo-950 mb-3">Fill Out the Form</h3>
                <p className="text-gray-700 mb-4">
                  Provide details about your campaign including:
                </p>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-orange-500" />
                    Campaign title and description
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-orange-500" />
                    Your story and why you need support
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-orange-500" />
                    Campaign goal amount
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-orange-500" />
                    Upload a compelling photo or banner
                  </li>
                </ul>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-8 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-500 text-white font-bold text-2xl">
                  2
                </div>
              </div>
              <div className="bg-white rounded-2xl p-8 shadow-lg flex-1 hover:shadow-xl transition-all duration-300">
                <h3 className="text-2xl font-bold text-indigo-950 mb-3">Provide Payment Methods</h3>
                <p className="text-gray-700 mb-4">
                  Choose how donors can support you:
                </p>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-500" />
                    GCash (primary payment method)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-500" />
                    Bank transfer (optional)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-500" />
                    PayPal or e-wallet (optional)
                  </li>
                </ul>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-8 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-green-400 to-green-500 text-white font-bold text-2xl">
                  3
                </div>
              </div>
              <div className="bg-white rounded-2xl p-8 shadow-lg flex-1 hover:shadow-xl transition-all duration-300">
                <h3 className="text-2xl font-bold text-indigo-950 mb-3">Share Your Contact Information</h3>
                <p className="text-gray-700 mb-4">
                  Let us verify and connect with you:
                </p>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    Your name or organization
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    Email address and phone number
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    We'll use this to update you on your campaign
                  </li>
                </ul>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex gap-8 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-purple-400 to-purple-500 text-white font-bold text-2xl">
                  4
                </div>
              </div>
              <div className="bg-white rounded-2xl p-8 shadow-lg flex-1 hover:shadow-xl transition-all duration-300">
                <h3 className="text-2xl font-bold text-indigo-950 mb-3">Submit & Review</h3>
                <p className="text-gray-700 mb-4">
                  We take care of the rest:
                </p>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-purple-500" />
                    Our team verifies your campaign authenticity
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-purple-500" />
                    We review within 24-48 hours
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-purple-500" />
                    Campaign goes live once approved
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Tab Section - For Donors vs Beneficiaries */}
        <section className="mb-20">
          <h2 className="text-4xl font-bold text-indigo-950 mb-12 text-center">Platform Roles</h2>
          
          <div className="flex gap-4 mb-8 border-b-2 border-gray-200">
            <button
              onClick={() => setActiveTab('beneficiaries')}
              className={`px-8 py-4 font-bold text-lg transition-all duration-300 border-b-4 ${
                activeTab === 'beneficiaries'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-600 hover:text-indigo-950'
              }`}
            >
              For Beneficiaries
            </button>
            <button
              onClick={() => setActiveTab('donors')}
              className={`px-8 py-4 font-bold text-lg transition-all duration-300 border-b-4 ${
                activeTab === 'donors'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-600 hover:text-indigo-950'
              }`}
            >
              For Donors
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {activeTab === 'beneficiaries' && (
              <>
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-8 border-2 border-orange-200">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-500 rounded-lg flex items-center justify-center mb-4">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-indigo-950 mb-4">Submit Your Campaign</h3>
                  <ul className="space-y-3 text-gray-700">
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-orange-500 flex-shrink-0 mt-0.5" />
                      <span>No registration or login required to get started</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-orange-500 flex-shrink-0 mt-0.5" />
                      <span>Share your story and why you need support</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-orange-500 flex-shrink-0 mt-0.5" />
                      <span>Upload supporting documents and photos</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-orange-500 flex-shrink-0 mt-0.5" />
                      <span>Await admin review and approval</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-orange-500 flex-shrink-0 mt-0.5" />
                      <span>Receive donations once your campaign is approved</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-8 border-2 border-blue-200">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center mb-4">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-indigo-950 mb-4">Verification Process</h3>
                  <ul className="space-y-3 text-gray-700">
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>All campaigns are thoroughly reviewed</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>Admin team verifies authenticity and legitimacy</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>We ensure all funds go to verified causes</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>Response within 24-48 hours guaranteed</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>Transparent tracking of all donations received</span>
                    </li>
                  </ul>
                </div>
              </>
            )}

            {activeTab === 'donors' && (
              <>
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-8 border-2 border-green-200">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-500 rounded-lg flex items-center justify-center mb-4">
                    <Heart className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-indigo-950 mb-4">Make a Difference</h3>
                  <ul className="space-y-3 text-gray-700">
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Create an account and login securely</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Browse all approved verified campaigns</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Donate cash or goods to causes you care about</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Track your complete donation history</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>See the impact of your contributions</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-8 border-2 border-purple-200">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-indigo-950 mb-4">Why Donate Here?</h3>
                  <ul className="space-y-3 text-gray-700">
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-purple-500 flex-shrink-0 mt-0.5" />
                      <span>100% transparency - see exactly how funds are used</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-purple-500 flex-shrink-0 mt-0.5" />
                      <span>All campaigns are thoroughly reviewed and verified</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-purple-500 flex-shrink-0 mt-0.5" />
                      <span>Support verified student causes directly</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-purple-500 flex-shrink-0 mt-0.5" />
                      <span>Join a community making real student impact</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-purple-500 flex-shrink-0 mt-0.5" />
                      <span>Your donation goes to students who need it most</span>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="mb-20">
          <h2 className="text-4xl font-bold text-indigo-950 mb-12 text-center">Frequently Asked Questions</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-bold text-indigo-950 mb-3">Do I need to register to submit a campaign?</h3>
              <p className="text-gray-700">No! You can submit a campaign without creating an account. Just fill out the form, and we'll handle the rest.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-bold text-indigo-950 mb-3">How long does the review process take?</h3>
              <p className="text-gray-700">Our admin team reviews campaigns within 24-48 hours. You'll be notified via email about the status of your campaign.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-bold text-indigo-950 mb-3">What payment methods can I accept?</h3>
              <p className="text-gray-700">You can accept GCash (primary), bank transfers, and PayPal/e-wallet links. Choose the methods that work best for you.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-bold text-indigo-950 mb-3">Is my personal information secure?</h3>
              <p className="text-gray-700">Yes! We use advanced security measures to protect all personal information and donation data. Your safety is our priority.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-bold text-indigo-950 mb-3">What happens if my campaign is rejected?</h3>
              <p className="text-gray-700">We'll provide clear feedback on why. You can then revise and resubmit your campaign with the necessary changes.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-bold text-indigo-950 mb-3">How do I track my donations?</h3>
              <p className="text-gray-700">Once your campaign is approved, you can track all incoming donations in real-time through our platform.</p>
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="bg-gradient-to-r from-indigo-950 to-indigo-900 rounded-3xl p-12 text-white text-center mb-20">
          <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-indigo-200 text-xl mb-8 max-w-2xl mx-auto">
            Join our community of students helping students. Submit your campaign today and start making a difference.
          </p>
          <button
            onClick={() => navigate('/create-campaign')}
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-4 px-10 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 inline-block"
          >
            Create Your Campaign Now
          </button>
        </section>
      </div>
    </div>
  );
}
