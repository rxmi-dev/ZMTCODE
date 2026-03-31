// frontend-NL/src/App.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useBackend } from "./hooks/useBackend";
import { useTabs } from './hooks/useTabs';
import { useCredits } from './hooks/useCredits';
import Header from './components/layout/Header';
import TabBar from './components/tabs/TabBar';
import RouteHandler from './components/RouteHandler';
import Modal from './components/common/Modal';
import ProfileSetup from './components/auth/ProfileSetup';
import CreditPurchaseModal from "./components/CreditPurchase/CreditPurchaseModal";
import ReferralModal from './components/Referral/ReferralModal';
import PostSignupOffer from './components/common/PostSignupOffer';
import EndOfDaySummary from './components/DailyTracker/EndOfDaySummary';
import LandingPage from './components/LandingPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import errorHandler from './utils/errorHandler';
import api from './utils/api';

// Calculator imports
import PITCalculator from './components/Calculators/PITCalculator/PITForm';
import CITCalculator from './components/Calculators/CITCalculator/CITCalculator';
import VATCalculator from './components/Calculators/VATCalculator/VATForm';
import WHTFinder from './components/Calculators/WHTFinder/WHTFinder';
import RentRelief from './components/Calculators/RentRelief/RentRelief';
import NRSGuidance from "./components/NRSGuidance/NRSGuidance";
import AuthContainer from './components/auth/AuthContainer';
import Profile from './components/auth/Profile';

// Pages
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import PaymentCallback from './pages/PaymentCallback';

// Error Boundary
import ErrorBoundary from './components/ErrorBoundary';

import './App.css';

function AppContent() {
  const auth = useAuth();
  const backend = useBackend();
  const tabs = useTabs();
  const credits = useCredits(auth.creditBalance);

  // State management
  const [pendingAction, setPendingAction] = useState(null);
  const [pendingCalculation, setPendingCalculation] = useState(null);
  const [pendingFormData, setPendingFormData] = useState(null);
  const [pendingReportData, setPendingReportData] = useState(null);
  const [showLoginNudge, setShowLoginNudge] = useState(false);
  const [nudgeCalculator, setNudgeCalculator] = useState(null);
  const [restoreCalculation, setRestoreCalculation] = useState(null);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [userStats, setUserStats] = useState(null);
  const [showPostSignupOffer, setShowPostSignupOffer] = useState(false);
  const [showEndOfDaySummary, setShowEndOfDaySummary] = useState(false);
  const [showMonthlyReport, setShowMonthlyReport] = useState(false);
  const [showQuickTools, setShowQuickTools] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [networkError, setNetworkError] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingSaveData, setPendingSaveData] = useState(null);

  // Handle ?session=expired URL param on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('session') === 'expired') {
      // Clear all auth data
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear cookies
      document.cookie.split(";").forEach(function(c) {
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
      });
      
      // Remove the param without reload
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  // Set up error listener
  useEffect(() => {
    const removeListener = errorHandler.addListener((errorInfo) => {
      if (errorInfo.status === 401) {
        setShowAuthModal(true);
      } else if (errorInfo.status === 429) {
        setNetworkError('Too many requests. Please wait a moment.');
      } else if (errorInfo.status >= 500) {
        setNetworkError('Server error. Our team has been notified.');
      }
    });
    return removeListener;
  }, []);

  // Online/Offline detection
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Global auth modal event listener
  useEffect(() => {
    const handleOpenAuth = (e) => {
      if (e.detail) {
        setPendingAction(e.detail.pendingAction);
        setPendingFormData(e.detail.formData);
        setPendingCalculation(e.detail.result);
        setPendingReportData(e.detail);
      }
      setShowAuthModal(true);
    };
    
    document.addEventListener('open-auth-modal', handleOpenAuth);
    return () => document.removeEventListener('open-auth-modal', handleOpenAuth);
  }, []);

  // Global credit modal event listener
  useEffect(() => {
    const handleOpenCredit = () => {
      credits.setShowCreditModal(true);
    };
    
    document.addEventListener('open-credit-modal', handleOpenCredit);
    return () => document.removeEventListener('open-credit-modal', handleOpenCredit);
  }, [credits]);

  // Redirect to profile if needed
  useEffect(() => {
    if (auth.needsProfile && tabs.activeTab !== 'account') {
      tabs.setActiveTab('account');
    }
  }, [auth.needsProfile, tabs.activeTab]);

  // Handle tab click with proper validation
  const handleTabClick = useCallback((tabName, creditCost) => {
    try {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('tab', tabName);
      window.history.pushState({}, '', currentUrl.toString());
      
      const freeTabs = ['pit', 'guidance', 'account'];
      
      if (freeTabs.includes(tabName)) {
        tabs.setActiveTab(tabName);
        return;
      }
      
      if (!auth.isLoggedIn) {
        setNudgeCalculator({ name: tabName, cost: creditCost });
        setShowLoginNudge(true);
        return;
      }
      
      if (auth.needsProfile) {
        tabs.setActiveTab('account');
        return;
      }
      
      if (auth.creditBalance < creditCost) {
        setPendingAction(tabName);
        credits.setShowCreditModal(true);
        return;
      }
      
      tabs.setActiveTab(tabName);
    } catch (error) {
      console.error('Tab click error:', error);
      setNetworkError('Failed to navigate. Please try again.');
    }
  }, [auth.isLoggedIn, auth.needsProfile, auth.creditBalance, credits, tabs]);

  // Handle login success
  const handleLoginSuccess = useCallback((userData, accessToken, refreshToken, isNewUser) => {
    try {
      auth.login(userData, accessToken, refreshToken);
      
      if (isNewUser) {
        setShowPostSignupOffer(true);
      }
      
      if (pendingCalculation) {
        setRestoreCalculation({
          type: 'pit',
          data: pendingCalculation.input_data
        });
        setPendingCalculation(null);
        tabs.setActiveTab('pit');
      } else if (pendingAction === 'report' || pendingReportData) {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('open-report-modal', { 
            detail: { type: 'pit' } 
          }));
        }, 500);
        setPendingAction(null);
        setPendingReportData(null);
        tabs.setActiveTab('pit');
      } else if (pendingFormData) {
        setRestoreCalculation({
          type: 'pit',
          data: pendingFormData
        });
        setPendingFormData(null);
        tabs.setActiveTab('pit');
      } else if (pendingAction) {
        tabs.setActiveTab(pendingAction);
        setPendingAction(null);
      } else {
        tabs.setActiveTab('account');
      }
      
      setShowAuthModal(false);
      setShowLoginNudge(false);
    } catch (error) {
      console.error('Login success handling error:', error);
      setNetworkError('Login succeeded but failed to update UI. Please refresh.');
    }
  }, [auth, pendingAction, pendingFormData, pendingCalculation, pendingReportData, tabs]);

  // Handle profile completion
  const handleProfileComplete = useCallback(async (updatedUser) => {
    try {
      auth.updateUser(updatedUser);
      await auth.refreshUser();
      tabs.setActiveTab('account');
    } catch (error) {
      console.error('Profile update error:', error);
      setNetworkError('Failed to update profile. Please try again.');
    }
  }, [auth, tabs]);

  // Handle credit purchase
  const handleCreditPurchase = useCallback((amount, creditsPurchased, newBalance) => {
    try {
      auth.setCreditBalance(newBalance);
      credits.setShowCreditModal(false);
      if (pendingAction) {
        setTimeout(() => {
          tabs.setActiveTab(pendingAction);
          setPendingAction(null);
        }, 500);
      }
    } catch (error) {
      console.error('Credit purchase error:', error);
      setNetworkError('Credit purchase succeeded but failed to update UI.');
    }
  }, [auth, credits, pendingAction, tabs]);

  // Handle post-signup purchase
  const handlePostSignupPurchase = useCallback((newBalance) => {
    auth.setCreditBalance(newBalance);
    setShowPostSignupOffer(false);
  }, [auth]);

  // Show backend error if auth has backend error
  if (auth.backendError) {
    return (
      <div className="error-screen">
        <div className="error-icon">🔌</div>
        <h2>Backend Connection Issue</h2>
        <p>Unable to connect to the server. Please make sure the backend is running.</p>
        <button onClick={() => window.location.reload()} className="retry-btn">
          Retry Connection
        </button>
      </div>
    );
  }

  // Loading state
  if (!auth.authChecked) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading Zero Mumu Tax...</p>
      </div>
    );
  }

  // Offline warning
  if (!isOnline) {
    return (
      <div className="offline-warning">
        <div className="offline-icon">📡</div>
        <h2>You're Offline</h2>
        <p>Please check your internet connection to continue using Zero Mumu Tax.</p>
        <button onClick={() => window.location.reload()} className="retry-btn">
          Retry Connection
        </button>
      </div>
    );
  }

  // Network error
  if (networkError) {
    return (
      <div className="error-screen">
        <div className="error-icon">⚠️</div>
        <h2>{networkError}</h2>
        <button onClick={() => window.location.reload()} className="retry-btn">
          Refresh Page
        </button>
      </div>
    );
  }

  // Render based on login state - BOTH inside Router now
  return (
    <div className="App">
      <div className="gradient-bg">
        <div className="gradient-sphere sphere-1"></div>
        <div className="gradient-sphere sphere-2"></div>
        <div className="gradient-sphere sphere-3"></div>
      </div>

      {!auth.isLoggedIn ? (
        // Non-logged-in content
        <>
          <LandingPage onSignInClick={() => setShowAuthModal(true)} />
          <footer className="footer">
            <p>Zero Mumu Tax App • NTA 2025 Compliant</p>
            <p className="disclaimer">This is an estimation tool. Always consult a tax professional.</p>
            <div className="legal-links">
              <Link to="/terms" className="legal-link">Terms of Service</Link>
              <span className="legal-sep">•</span>
              <Link to="/privacy" className="legal-link">Privacy Policy</Link>
              <span className="legal-sep">•</span>
              <span className="legal-version">v2.0.0</span>
            </div>
          </footer>
          {showAuthModal && (
            <AuthContainer 
              onClose={() => setShowAuthModal(false)}
              onLogin={handleLoginSuccess}
            />
          )}
        </>
      ) : (
        // Logged-in content
        <>
          <div className="container">
            <RouteHandler 
              setActiveTab={tabs.setActiveTab} 
              setRestoreCalculation={setRestoreCalculation} 
            />

            <Header 
              isLoggedIn={auth.isLoggedIn}
              creditBalance={auth.creditBalance}
              backendStatus={backend.backendStatus}
              onLogout={auth.logout}
              onCreditClick={() => credits.setShowCreditModal(true)}
              onSignInClick={() => setShowAuthModal(true)}
            />

            {backend.backendStatus === 'disconnected' && (
              <div className="warning-banner">
                ⚠️ Backend not running. Run: cd backend && python run.py
              </div>
            )}

            {/* Login Nudge Modal */}
            <Modal 
              isOpen={showLoginNudge} 
              onClose={() => setShowLoginNudge(false)}
              icon="🔒"
              title={`Login to Access ${nudgeCalculator?.name || 'this feature'}`}
            >
              <p>This calculator costs {nudgeCalculator?.cost || 1} credit(s).</p>
              <div className="credit-note">💡 New users get 10 free credits!</div>
              <div className="modal-actions">
                <button className="modal-cancel-btn" onClick={() => setShowLoginNudge(false)}>
                  Cancel
                </button>
                <button className="modal-login-btn" onClick={() => { 
                  setPendingAction(nudgeCalculator?.name); 
                  setShowLoginNudge(false); 
                  setShowAuthModal(true);
                }}>
                  Login / Sign Up
                </button>
              </div>
            </Modal>

            {/* Auth Modal */}
            {showAuthModal && (
              <AuthContainer 
                onClose={() => setShowAuthModal(false)}
                onLogin={handleLoginSuccess}
              />
            )}

            {/* Profile Setup Modal */}
            {auth.needsProfile && (
              <ProfileSetup 
                user={auth.user} 
                onComplete={handleProfileComplete} 
                onLogout={auth.logout} 
              />
            )}

            {/* Referral Modal */}
            <Modal 
              isOpen={showReferralModal} 
              onClose={() => setShowReferralModal(false)}
            >
              <ReferralModal 
                user={auth.user} 
                onClose={() => setShowReferralModal(false)} 
              />
            </Modal>

            {/* Post-Signup Offer Modal */}
            {showPostSignupOffer && (
              <PostSignupOffer 
                onClose={() => setShowPostSignupOffer(false)}
                onPurchase={handlePostSignupPurchase}
                creditBalance={auth.creditBalance}
              />
            )}

            {/* End of Day Summary Modal */}
            {showEndOfDaySummary && (
              <EndOfDaySummary 
                onSave={() => setShowEndOfDaySummary(false)}
                onCancel={() => setShowEndOfDaySummary(false)}
              />
            )}

            {/* Tab Bar */}
            <TabBar 
              activeTab={tabs.activeTab}
              isLoggedIn={auth.isLoggedIn}
              creditBalance={auth.creditBalance}
              onTabClick={handleTabClick}
            />

            {/* Main Content Area */}
            <div className="main-content">
              {tabs.activeTab === 'pit' ? (
                <ProtectedRoute requiredCredits={0}>
                  <PITCalculator 
                    isLoggedIn={auth.isLoggedIn} 
                    user={auth.user}
                    creditBalance={auth.creditBalance}
                    setCreditBalance={auth.setCreditBalance}
                    restoreData={restoreCalculation}
                    clearRestoreData={() => setRestoreCalculation(null)}
                    pendingFormData={pendingFormData}
                    setPendingFormData={setPendingFormData}
                    pendingCalculation={pendingCalculation}
                    setPendingCalculation={setPendingCalculation}
                    requireLogin={() => { 
                      setPendingAction('pit'); 
                      setShowAuthModal(true);
                    }}
                    requireCredits={(creditsNeeded, action) => {
                      if (auth.creditBalance >= creditsNeeded) {
                        action();
                      } else {
                        setPendingAction('pit');
                        credits.setShowCreditModal(true);
                      }
                    }}
                  />
                </ProtectedRoute>
              ) : tabs.activeTab === 'cit' ? (
                <ProtectedRoute requiredCredits={4}>
                  <CITCalculator 
                    isLoggedIn={auth.isLoggedIn}
                    user={auth.user}
                    creditBalance={auth.creditBalance}
                    setCreditBalance={auth.setCreditBalance}
                    restoreData={restoreCalculation}
                    clearRestoreData={() => setRestoreCalculation(null)}
                    requireLogin={() => { 
                      setPendingAction('cit'); 
                      setShowAuthModal(true);
                    }}
                    requireCredits={(creditsNeeded, action) => {
                      if (auth.creditBalance >= creditsNeeded) {
                        action();
                      } else {
                        setPendingAction('cit');
                        credits.setShowCreditModal(true);
                      }
                    }}
                  />
                </ProtectedRoute>
              ) : tabs.activeTab === 'vat' ? (
                <ProtectedRoute requiredCredits={3}>
                  <VATCalculator 
                    isLoggedIn={auth.isLoggedIn}
                    creditBalance={auth.creditBalance}
                    setCreditBalance={auth.setCreditBalance}
                    restoreData={restoreCalculation}
                    clearRestoreData={() => setRestoreCalculation(null)}
                    requireLogin={() => { 
                      setPendingAction('vat'); 
                      setShowAuthModal(true);
                    }}
                    requireCredits={(creditsNeeded, action) => {
                      if (auth.creditBalance >= creditsNeeded) {
                        action();
                      } else {
                        setPendingAction('vat');
                        credits.setShowCreditModal(true);
                      }
                    }}
                  />
                </ProtectedRoute>
              ) : tabs.activeTab === 'wht' ? (
                <ProtectedRoute requiredCredits={3}>
                  <WHTFinder 
                    isLoggedIn={auth.isLoggedIn}
                    creditBalance={auth.creditBalance}
                    setCreditBalance={auth.setCreditBalance}
                    restoreData={restoreCalculation}
                    clearRestoreData={() => setRestoreCalculation(null)}
                    requireLogin={() => { 
                      setPendingAction('wht'); 
                      setShowAuthModal(true);
                    }}
                    requireCredits={(creditsNeeded, action) => {
                      if (auth.creditBalance >= creditsNeeded) {
                        action();
                      } else {
                        setPendingAction('wht');
                        credits.setShowCreditModal(true);
                      }
                    }}
                  />
                </ProtectedRoute>
              ) : tabs.activeTab === 'rent' ? (
                <ProtectedRoute requiredCredits={3}>
                  <RentRelief 
                    isLoggedIn={auth.isLoggedIn}
                    creditBalance={auth.creditBalance}
                    setCreditBalance={auth.setCreditBalance}
                    restoreData={restoreCalculation}
                    clearRestoreData={() => setRestoreCalculation(null)}
                    requireLogin={() => { 
                      setPendingAction('rent'); 
                      setShowAuthModal(true);
                    }}
                    requireCredits={(creditsNeeded, action) => {
                      if (auth.creditBalance >= creditsNeeded) {
                        action();
                      } else {
                        setPendingAction('rent');
                        credits.setShowCreditModal(true);
                      }
                    }}
                  />
                </ProtectedRoute>
              ) : tabs.activeTab === 'guidance' ? (
                <NRSGuidance />
              ) : tabs.activeTab === 'account' ? (
                <ProtectedRoute>
                  <Profile 
                    user={auth.user} 
                    onLogout={auth.logout}
                    creditBalance={auth.creditBalance}
                    setCreditBalance={auth.setCreditBalance}
                    setRestoreCalculation={setRestoreCalculation}
                    setActiveTab={tabs.setActiveTab}
                    userStats={userStats}
                  />
                </ProtectedRoute>
              ) : null}
            </div>

            <footer className="footer">
              <p>Zero Mumu Tax App • NTA 2025 Compliant</p>
              <p className="disclaimer">This is an estimation tool. Always consult a tax professional.</p>
              <div className="legal-links">
                <Link to="/terms" className="legal-link">Terms of Service</Link>
                <span className="legal-sep">•</span>
                <Link to="/privacy" className="legal-link">Privacy Policy</Link>
                <span className="legal-sep">•</span>
                <span className="legal-version">v2.0.0</span>
              </div>
            </footer>
          </div>

          {/* Credit Purchase Modal */}
          <CreditPurchaseModal 
            isOpen={credits.showCreditModal} 
            onClose={() => { credits.setShowCreditModal(false); setPendingAction(null); }} 
            onPurchase={handleCreditPurchase} 
            requiredCredits={pendingAction ? 3 : 1} 
          />
        </>
      )}
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <ErrorBoundary>
          <Routes>
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/payment/callback" element={<PaymentCallback />} />
            <Route path="*" element={<AppContent />} />
          </Routes>
        </ErrorBoundary>
      </AuthProvider>
    </Router>
  );
}

export default App;