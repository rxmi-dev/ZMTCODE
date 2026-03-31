// frontend/src/components/auth/Profile.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import SavedCalculationViewer from './SavedCalculationViewer';
import WhatIfComparison from '../WhatIfComparison/WhatIfComparison';
import MultiYearTracking from '../MultiYearTracking/MultiYearTracking';
import OptimizationTips from '../OptimizationTips/OptimizationTips';
import BulkUpload from '../BulkUpload/BulkUpload';
import ExportExcel from '../ExportExcel/ExportExcel';
import NRSFormPrefill from '../NRSFormPrefill/NRSFormPrefill';
import BadgesDisplay from '../Badges/BadgesDisplay';
import SavingsProgressBar from "../Marketing/SavingsProgressBar";
import DailyEntryModal from '../DailyTracker/DailyEntryModal';
import TaxEligibilityCard from '../Dashboard/TaxEligibilityCard';
import QuickActions from '../Dashboard/QuickActions';
import RecentActivity from '../Dashboard/RecentActivity';
import { formatCurrency } from '../../utils/formatters';
import './Profile.css';

const Profile = ({ user: initialUser, onLogout, creditBalance, setCreditBalance, setRestoreCalculation, setActiveTab, userStats }) => {
  const [profile, setProfile] = useState(initialUser || {});
  const [calculations, setCalculations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [selectedCalculation, setSelectedCalculation] = useState(null);
  const [showViewer, setShowViewer] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('dashboard');
  const [filterType, setFilterType] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [searchTerm, setSearchTerm] = useState('');
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [showMultiYear, setShowMultiYear] = useState(false);
  const [showOptimization, setShowOptimization] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showFormPrefill, setShowFormPrefill] = useState(false);
  const [showDailyEntry, setShowDailyEntry] = useState(false);
  const [selectedForWhatIf, setSelectedForWhatIf] = useState(null);
  const [badges, setBadges] = useState([]);
  const [dailyStats, setDailyStats] = useState({
    todaySales: 0,
    todayExpenses: 0,
    monthSales: 0,
    monthExpenses: 0,
    monthProfit: 0,
    estimatedTax: 0,
    totalSales: 0,
    totalExpenses: 0,
    totalEstimatedTax: 0,
    daysTracked: 0,
    recentEntries: []
  });
  const [creditHistory, setCreditHistory] = useState([]);
  const [userType, setUserType] = useState('individual');
  const [taxEligibility, setTaxEligibility] = useState({
    isEligible: false,
    threshold: 0,
    currentIncome: 0,
    taxDue: 0,
    nextMilestone: 0
  });
  const [formData, setFormData] = useState({
    full_name: initialUser?.full_name || '',
    phone: initialUser?.phone || '',
    date_of_birth: initialUser?.date_of_birth || '',
    occupation: initialUser?.occupation || '',
    state_of_origin: initialUser?.state_of_origin || '',
    state_of_residence: initialUser?.state_of_residence || ''
  });

  const nigeriaStates = [
    'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
    'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
    'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
    'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
    'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
  ];

  const occupations = [
    'Civil Servant',
    'Private Sector Employee',
    'Business Owner',
    'Professional (Lawyer, Doctor, Accountant)',
    'Contractor',
    'Artisan',
    'Freelancer',
    'Student',
    'Retired',
    'Other'
  ];

  // ===== CREDIT CALCULATION FUNCTIONS =====
  const calculateTotalEarned = () => {
    // Start with initial 10 credits
    let total = 10;
    
    // Add all purchases from credit history
    creditHistory.forEach(item => {
      if (item.type === 'purchase' && item.amount > 0) {
        total += item.amount;
      }
      // Add referral bonuses (positive transactions with 'bonus' type)
      if (item.type === 'bonus' && item.amount > 0) {
        total += item.amount;
      }
    });
    
    return total;
  };

  const calculateCreditsUsed = () => {
    const totalEarned = calculateTotalEarned();
    return Math.max(0, totalEarned - creditBalance);
  };

  // Fetch all data on mount
  useEffect(() => {
  const loadAll = async () => {
    await Promise.all([
      fetchProfile(),
      fetchCalculations(),
      fetchBadges(),
      fetchDailyStats(),
      fetchCreditHistory(),
      determineUserType()
    ]);
  };
  loadAll();
}, []);

  // Listen for calculation saved events
  useEffect(() => {
    const handleCalculationSaved = () => {
      console.log('Calculation saved event received - refreshing data');
      fetchCalculations();
      fetchDailyStats();
      fetchCreditHistory();
      setSuccess('✅ Calculation saved successfully!');
      setTimeout(() => setSuccess(''), 3000);
    };

    window.addEventListener('calculation-saved', handleCalculationSaved);
    return () => window.removeEventListener('calculation-saved', handleCalculationSaved);
  }, []);

  // Update form data when user changes
  useEffect(() => {
    setProfile(initialUser || {});
    setFormData({
      full_name: initialUser?.full_name || '',
      phone: initialUser?.phone || '',
      date_of_birth: initialUser?.date_of_birth || '',
      occupation: initialUser?.occupation || '',
      state_of_origin: initialUser?.state_of_origin || '',
      state_of_residence: initialUser?.state_of_residence || ''
    });
  }, [initialUser]);

  // Calculate tax eligibility when stats change
  useEffect(() => {
    calculateTaxEligibility();
  }, [dailyStats, calculations]);

  const determineUserType = () => {
    const occupation = initialUser?.occupation?.toLowerCase() || '';
    const hasBusinessCalc = calculations.some(c => c.calculator_type === 'cit');
    
    if (occupation.includes('business') || occupation.includes('owner') || hasBusinessCalc) {
      setUserType('business');
    } else {
      setUserType('individual');
    }
  };

  const fetchProfile = async () => {
    try {
      const response = await api.get('/api/auth/me');
      if (response.data.success) {
        const userData = response.data.user;
        setProfile(userData);
        setFormData({
          full_name: userData.full_name || '',
          phone: userData.phone || '',
          date_of_birth: userData.date_of_birth || '',
          occupation: userData.occupation || '',
          state_of_origin: userData.state_of_origin || '',
          state_of_residence: userData.state_of_residence || ''
        });
        sessionStorage.setItem('user', JSON.stringify(userData));
      }
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  };

  const fetchCalculations = async () => {
    try {
      const response = await api.get('/api/calculations');
      if (response.data.success) {
        console.log('Fetched calculations:', response.data.calculations.length);
        setCalculations(response.data.calculations);
      }
    } catch (err) {
      console.error('Failed to fetch calculations:', err);
    }
  };

  const fetchBadges = async () => {
    try {
      const response = await api.get('/api/badges');
      if (response.data.success) {
        setBadges(response.data.badges);
      }
    } catch (err) {
      console.error('Failed to fetch badges:', err);
    }
  };

  const fetchDailyStats = async () => {
    try {
      const response = await api.get('/api/daily/dashboard');
      if (response.data.success) {
        setDailyStats(response.data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch daily stats:', err);
    }
  };

  const fetchCreditHistory = async () => {
    try {
      const response = await api.get('/api/credits/history');
      if (response.data.success) {
        setCreditHistory(response.data.history);
      }
    } catch (err) {
      console.error('Failed to fetch credit history:', err);
    }
  };

  const calculateTaxEligibility = () => {
    const threshold = 800000;
    const monthlyIncome = dailyStats.monthProfit;
    const annualProjection = monthlyIncome * 12;
    const isEligible = annualProjection > threshold;
    
    let taxDue = 0;
    if (annualProjection > threshold) {
      const taxable = annualProjection - threshold;
      taxDue = taxable * 0.15;
    }

    setTaxEligibility({
      isEligible,
      threshold,
      currentIncome: annualProjection,
      taxDue,
      nextMilestone: Math.max(0, threshold - annualProjection)
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await api.put('/api/auth/profile', {
        full_name: formData.full_name,
        phone: formData.phone,
        date_of_birth: formData.date_of_birth,
        occupation: formData.occupation,
        state_of_origin: formData.state_of_origin,
        state_of_residence: formData.state_of_residence
      });

      if (response.data.success) {
        setSuccess('Profile updated successfully');
        setEditMode(false);
        setProfile(response.data.user);
        sessionStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (err) {
      console.error('Profile update error:', err);
      setError(err.response?.data?.error || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCalculation = async (calcId) => {
    if (!window.confirm('Are you sure you want to delete this calculation?')) return;

    try {
      const response = await api.delete(`/api/calculations/${calcId}`);
      if (response.data.success) {
        setCalculations(calculations.filter(c => c.id !== calcId));
        setSuccess('Calculation deleted');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      console.error('Failed to delete calculation:', err);
      setError('Failed to delete calculation');
    }
  };

  const handleViewCalculation = (calc) => {
    setSelectedCalculation(calc);
    setShowViewer(true);
  };

  const handleUseCalculation = (calc) => {
    if (setRestoreCalculation) {
      setRestoreCalculation({
        type: calc.calculator_type,
        data: calc.input_data
      });
    }
    
    if (setActiveTab) {
      setActiveTab(calc.calculator_type);
    }
    
    setShowViewer(false);
    setSelectedCalculation(null);
  };

  const handleWhatIf = (calc) => {
    setSelectedForWhatIf(calc);
    setShowWhatIf(true);
  };

  const handleDailyEntrySave = (data) => {
    setShowDailyEntry(false);
    fetchDailyStats();
    fetchCalculations();
    fetchCreditHistory();
    setSuccess('Daily entry saved successfully!');
    setTimeout(() => setSuccess(''), 3000);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCalculationSummary = (calc) => {
    if (calc.calculator_type === 'pit') {
      return {
        amount: calc.result_data?.tax_payable,
        income: calc.result_data?.total_income,
        type: 'PIT',
        icon: '💰',
        color: '#4dabf7'
      };
    } else if (calc.calculator_type === 'cit') {
      return {
        amount: calc.result_data?.total_tax_payable,
        income: calc.result_data?.assessable_profit,
        type: 'CIT',
        icon: '🏢',
        color: '#8B5CF6'
      };
    } else if (calc.calculator_type === 'vat') {
      return {
        amount: calc.result_data?.vat,
        income: calc.result_data?.net,
        type: 'VAT',
        icon: '🧾',
        color: '#FF8C00'
      };
    } else if (calc.calculator_type === 'wht') {
      return {
        amount: calc.result_data?.rate,
        income: null,
        type: 'WHT',
        icon: '🔍',
        color: '#0B4F6C'
      };
    } else if (calc.calculator_type === 'rent') {
      return {
        amount: calc.result_data?.actual_relief,
        income: calc.result_data?.rent,
        type: 'Rent Relief',
        icon: '🏠',
        color: '#2E7D32'
      };
    } else if (calc.calculator_type === 'daily') {
      return {
        amount: calc.result_data?.profit,
        income: calc.result_data?.totalIncome,
        type: 'Daily Entry',
        icon: '📝',
        color: '#FFD700'
      };
    }
    return {
      amount: 0,
      income: 0,
      type: 'Calculation',
      icon: '📊',
      color: '#666'
    };
  };

  const getFilteredCalculations = () => {
    let filtered = [...calculations];
    
    if (filterType !== 'all') {
      filtered = filtered.filter(calc => calc.calculator_type === filterType);
    }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(calc => {
        const typeMatch = calc.calculator_type.toLowerCase().includes(term);
        const dateMatch = formatDate(calc.created_at).toLowerCase().includes(term);
        const summary = getCalculationSummary(calc);
        const amountMatch = summary.amount?.toString().includes(term);
        return typeMatch || dateMatch || amountMatch;
      });
    }
    
    filtered.sort((a, b) => {
      const dateA = new Date(a.created_at);
      const dateB = new Date(b.created_at);
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    return filtered;
  };

  const filteredCalculations = getFilteredCalculations();
  
  // Dashboard Stats
  const dashboardStats = {
    totalCalculations: calculations.length,
    pitCount: calculations.filter(c => c.calculator_type === 'pit').length,
    citCount: calculations.filter(c => c.calculator_type === 'cit').length,
    dailyCount: calculations.filter(c => c.calculator_type === 'daily').length,
    totalSavings: calculations.reduce((sum, c) => {
      if (c.calculator_type === 'pit') return sum + (c.result_data?.tax_payable || 0);
      if (c.calculator_type === 'cit') return sum + (c.result_data?.total_tax_payable || 0);
      return sum;
    }, 0),
    daysActive: Math.ceil((new Date() - new Date(profile?.created_at || new Date())) / (1000 * 60 * 60 * 24))
  };

  const totalEarned = calculateTotalEarned();
  const creditsUsed = calculateCreditsUsed();

  const renderSubTabs = () => (
    <div className="profile-subtabs">
      <button
        className={`subtab-btn ${activeSubTab === 'dashboard' ? 'active' : ''}`}
        onClick={() => setActiveSubTab('dashboard')}
      >
        📊 Dashboard
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'calculations' ? 'active' : ''}`}
        onClick={() => setActiveSubTab('calculations')}
      >
        💾 Saved Calculations {calculations.length > 0 && `(${calculations.length})`}
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'business' ? 'active' : ''}`}
        onClick={() => setActiveSubTab('business')}
      >
        📈 Business Stats
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'credits' ? 'active' : ''}`}
        onClick={() => setActiveSubTab('credits')}
      >
        💰 Credits
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'years' ? 'active' : ''}`}
        onClick={() => setShowMultiYear(true)}
      >
        📅 Multi-Year
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'tips' ? 'active' : ''}`}
        onClick={() => setShowOptimization(true)}
      >
        💡 Tax Tips
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'compare' ? 'active' : ''}`}
        onClick={() => setShowWhatIf(true)}
      >
        🔄 Compare
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'bulk' ? 'active' : ''}`}
        onClick={() => setShowBulkUpload(true)}
      >
        📦 Bulk Upload
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'export' ? 'active' : ''}`}
        onClick={() => setShowExport(true)}
      >
        📥 Export
      </button>
      <button
        className={`subtab-btn ${activeSubTab === 'badges' ? 'active' : ''}`}
        onClick={() => setActiveSubTab('badges')}
      >
        🏆 Badges ({badges.length})
      </button>
    </div>
  );

  const renderDashboard = () => (
    <div className="dashboard-container">
      <div className="dashboard-welcome">
        <h2>Welcome back, {profile.full_name?.split(' ')[0] || 'User'}! 👋</h2>
        <p className="welcome-subtitle">
          {userType === 'business' 
            ? 'Track your business finances and stay tax-ready'
            : 'Monitor your income and know your tax position'}
        </p>
      </div>

      {/* Quick Stats Row */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <span className="stat-label">Credit Balance</span>
            <span className="stat-value">{creditBalance}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <span className="stat-label">Calculations</span>
            <span className="stat-value">{dashboardStats.totalCalculations}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-content">
            <span className="stat-label">Days Active</span>
            <span className="stat-value">{dashboardStats.daysActive}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🏆</div>
          <div className="stat-content">
            <span className="stat-label">Badges</span>
            <span className="stat-value">{badges.length}</span>
          </div>
        </div>
      </div>

      {/* Tax Eligibility Card */}
      <TaxEligibilityCard 
        eligibility={taxEligibility}
        userType={userType}
        onCalculate={() => setActiveTab('pit')}
      />

      {/* Daily Tracking Section */}
      <div className="tracking-section">
        <div className="section-header">
          <h3>📋 Daily Business Tracking</h3>
          <button 
            className="add-entry-btn"
            onClick={() => setShowDailyEntry(true)}
          >
            + Add Today's Sales
          </button>
        </div>

        <div className="tracking-grid">
          <div className="tracking-card today">
            <h4>Today</h4>
            <div className="tracking-item">
              <span>Sales</span>
              <strong>{formatCurrency(dailyStats.todaySales)}</strong>
            </div>
            <div className="tracking-item">
              <span>Expenses</span>
              <strong>{formatCurrency(dailyStats.todayExpenses)}</strong>
            </div>
            <div className="tracking-item profit">
              <span>Profit</span>
              <strong>{formatCurrency(dailyStats.todaySales - dailyStats.todayExpenses)}</strong>
            </div>
          </div>

          <div className="tracking-card month">
            <h4>This Month</h4>
            <div className="tracking-item">
              <span>Total Sales</span>
              <strong>{formatCurrency(dailyStats.monthSales)}</strong>
            </div>
            <div className="tracking-item">
              <span>Total Expenses</span>
              <strong>{formatCurrency(dailyStats.monthExpenses)}</strong>
            </div>
            <div className="tracking-item profit">
              <span>Net Profit</span>
              <strong>{formatCurrency(dailyStats.monthProfit)}</strong>
            </div>
          </div>

          <div className="tracking-card tax">
            <h4>Tax Estimate</h4>
            <div className="tracking-item">
              <span>Projected Annual</span>
              <strong>{formatCurrency(dailyStats.monthProfit * 12)}</strong>
            </div>
            <div className="tracking-item highlight">
              <span>Estimated Tax</span>
              <strong>{formatCurrency(dailyStats.estimatedTax)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions 
        userType={userType}
        creditBalance={creditBalance}
        onAction={(action, cost) => {
          if (creditBalance >= cost || cost === 0) {
            if (action === 'pit') setActiveTab('pit');
            if (action === 'cit') setActiveTab('cit');
            if (action === 'vat') setActiveTab('vat');
            if (action === 'wht') setActiveTab('wht');
            if (action === 'rent') setActiveTab('rent');
            if (action === 'report') setShowOptimization(true);
          } else {
            setError(`Need ${cost} credits for this action`);
          }
        }}
      />

      {/* Recent Activity */}
      <RecentActivity 
        entries={dailyStats.recentEntries}
        calculations={calculations.slice(0, 5)}
        onViewCalculation={handleViewCalculation}
      />
    </div>
  );

  return (
    <div className="profile-container">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="header-left">
          <div className="avatar">
            {profile.profile_picture ? (
              <img src={profile.profile_picture} alt={profile.full_name} />
            ) : (
              '👤'
            )}
          </div>
          <div className="header-info">
            <h2>{profile.full_name || 'My Account'}</h2>
            <p className="email">{profile.email}</p>
            <span className="user-type-badge">
              {userType === 'business' ? 'Business Account' : 'Individual Account'}
            </span>
          </div>
        </div>
        <div className="header-right">
          <div className="credit-badge-large" onClick={() => window.dispatchEvent(new CustomEvent('open-credit-modal'))}>
            <span className="credit-icon">💰</span>
            <span className="credit-amount">{creditBalance}</span>
            <span className="credit-label">credits</span>
          </div>
          <button className="logout-btn" onClick={onLogout}>
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}
      {success && (
        <div className="success-message">
          ✅ {success}
        </div>
      )}

      {/* Profile Content */}
      <div className="profile-content">
        {/* Sidebar */}
        <div className="profile-sidebar">
          {/* Personal Information Card */}
          <div className="profile-card">
            <h3>Personal Information</h3>
            {!editMode ? (
              <>
                <div className="info-row">
                  <span className="info-label">Full Name</span>
                  <span className="info-value">{profile.full_name}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Email</span>
                  <span className="info-value">{profile.email}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Phone</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="info-value">{profile.phone || 'Not provided'}</span>
                    {!profile.phone && (
                      <span className="phone-reminder">Add phone for reminders</span>
                    )}
                  </div>
                </div>
                <div className="info-row">
                  <span className="info-label">Date of Birth</span>
                  <span className="info-value">
                    {profile.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString() : 'Not provided'}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">Occupation</span>
                  <span className="info-value">{profile.occupation || 'Not provided'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">State of Origin</span>
                  <span className="info-value">{profile.state_of_origin || 'Not provided'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">State of Residence</span>
                  <span className="info-value">{profile.state_of_residence || 'Not provided'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Member Since</span>
                  <span className="info-value">
                    {profile.created_at ? formatDate(profile.created_at) : 'N/A'}
                  </span>
                </div>
                <button className="edit-btn" onClick={() => setEditMode(true)}>
                  ✏️ Edit Profile
                </button>
              </>
            ) : (
              <form onSubmit={handleUpdateProfile}>
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="08012345678"
                  />
                  <small>We'll send you tax deadline reminders</small>
                </div>
                <div className="form-group">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Occupation</label>
                  <select
                    value={formData.occupation}
                    onChange={(e) => setFormData({...formData, occupation: e.target.value})}
                    required
                  >
                    <option value="">Select occupation</option>
                    {occupations.map(occ => (
                      <option key={occ} value={occ}>{occ}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>State of Origin</label>
                  <select
                    value={formData.state_of_origin}
                    onChange={(e) => setFormData({...formData, state_of_origin: e.target.value})}
                    required
                  >
                    <option value="">Select state</option>
                    {nigeriaStates.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>State of Residence</label>
                  <select
                    value={formData.state_of_residence}
                    onChange={(e) => setFormData({...formData, state_of_residence: e.target.value})}
                    required
                  >
                    <option value="">Select state</option>
                    {nigeriaStates.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="submit" className="save-btn" disabled={loading}>
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" className="cancel-btn" onClick={() => setEditMode(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Savings Progress */}
          {profile?.id && (
            <SavingsProgressBar userId={profile.id} userStats={userStats} />
          )}

          {/* Quick Stats - CORRECT CREDITS USED CALCULATION */}
          <div className="stats-card">
            <h3>Quick Stats</h3>
            <div className="stat-item">
              <span className="stat-label">Current Balance</span>
              <span className="stat-value">{creditBalance}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Total Earned</span>
              <span className="stat-value">{totalEarned}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Credits Used</span>
              <span className="stat-value">{creditsUsed}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">PIT Calculations</span>
              <span className="stat-value">{dashboardStats.pitCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">CIT Calculations</span>
              <span className="stat-value">{dashboardStats.citCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Daily Entries</span>
              <span className="stat-value">{dashboardStats.dailyCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Badges Earned</span>
              <span className="stat-value">{badges.length}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Days Tracked</span>
              <span className="stat-value">{dailyStats.daysTracked}</span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="profile-main">
          {renderSubTabs()}

          {/* Dashboard Tab */}
          {activeSubTab === 'dashboard' && renderDashboard()}

          {/* Calculations Tab */}
          {activeSubTab === 'calculations' && (
            <>
              <div className="calculations-header">
                <h3>Saved Calculations {calculations.length > 0 && `(${calculations.length})`}</h3>
                <div className="filters">
                  <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                    <option value="all">All Types</option>
                    <option value="pit">PIT</option>
                    <option value="cit">CIT</option>
                    <option value="vat">VAT</option>
                    <option value="wht">WHT</option>
                    <option value="rent">Rent Relief</option>
                    <option value="daily">Daily Entries</option>
                  </select>
                  <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {calculations.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📊</div>
                  <h3>No saved calculations yet</h3>
                  <p>Use any calculator and click "Save" to keep your results here.</p>
                </div>
              ) : filteredCalculations.length === 0 ? (
                <div className="empty-state">
                  <p>No calculations match your filters.</p>
                </div>
              ) : (
                <div className="calculations-grid">
                  {filteredCalculations.map(calc => {
                    const summary = getCalculationSummary(calc);
                    return (
                      <div
                        key={calc.id}
                        className="calculation-card"
                        onClick={() => handleViewCalculation(calc)}
                      >
                        <div className="card-header">
                          <span className="card-type" style={{ background: `${summary.color}20`, color: summary.color }}>
                            {summary.type}
                          </span>
                          <span className="card-date">{formatDate(calc.created_at)}</span>
                        </div>
                        <div className="card-icon" style={{ color: summary.color }}>
                          {summary.icon}
                        </div>
                        <div className="card-amount" style={{ color: summary.color }}>
                          {summary.amount ? formatCurrency(summary.amount) : '₦0'}
                        </div>
                        {summary.income && (
                          <div className="card-income">
                            Income: {formatCurrency(summary.income)}
                          </div>
                        )}
                        <div className="card-actions">
                          <button
                            className="action-btn view-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewCalculation(calc);
                            }}
                          >
                            👁️ View
                          </button>
                          <button
                            className="action-btn use-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUseCalculation(calc);
                            }}
                          >
                            🔄 Use
                          </button>
                          <button
                            className="action-btn compare-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleWhatIf(calc);
                            }}
                          >
                            🔀 Compare
                          </button>
                          <button
                            className="action-btn delete-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCalculation(calc.id);
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Business Stats Tab */}
          {activeSubTab === 'business' && (
            <div className="business-stats-tab">
              <h3>Business Statistics</h3>
              <div className="stats-overview">
                <div className="stat-card-large">
                  <span className="stat-label-large">Total Sales</span>
                  <span className="stat-value-large">{formatCurrency(dailyStats.totalSales)}</span>
                </div>
                <div className="stat-card-large">
                  <span className="stat-label-large">Total Expenses</span>
                  <span className="stat-value-large">{formatCurrency(dailyStats.totalExpenses)}</span>
                </div>
                <div className="stat-card-large">
                  <span className="stat-label-large">Estimated Tax</span>
                  <span className="stat-value-large">{formatCurrency(dailyStats.totalEstimatedTax)}</span>
                </div>
                <div className="stat-card-large">
                  <span className="stat-label-large">Days Tracked</span>
                  <span className="stat-value-large">{dailyStats.daysTracked}</span>
                </div>
              </div>
              <button className="view-full-report-btn" onClick={() => setActiveSubTab('calculations')}>
                View All Calculations →
              </button>
            </div>
          )}

          {/* Credit History Tab */}
          {activeSubTab === 'credits' && (
            <div className="credit-history-tab">
              <h3>Credit History</h3>
              <div className="credit-history-list">
                {creditHistory.length === 0 ? (
                  <p className="no-history">No credit transactions yet.</p>
                ) : (
                  creditHistory.map((item, index) => (
                    <div key={index} className="credit-history-item">
                      <span className="history-date">{formatDate(item.date)}</span>
                      <span className="history-description">{item.description}</span>
                      <span className={`history-amount ${item.type === 'purchase' || item.type === 'bonus' ? 'positive' : 'negative'}`}>
                        {item.type === 'purchase' || item.type === 'bonus' ? '+' : '-'}{item.amount} credits
                      </span>
                      {item.price && <span className="history-price">₦{item.price}</span>}
                    </div>
                  ))
                )}
              </div>
              <button className="buy-more-btn" onClick={() => window.dispatchEvent(new CustomEvent('open-credit-modal'))}>
                Buy More Credits
              </button>
            </div>
          )}

          {/* Badges Tab */}
          {activeSubTab === 'badges' && (
            <BadgesDisplay userBadges={badges} />
          )}
        </div>
      </div>

      {/* Modals */}
      {showViewer && selectedCalculation && (
        <SavedCalculationViewer
          calculation={selectedCalculation}
          user={profile}
          onClose={() => {
            setShowViewer(false);
            setSelectedCalculation(null);
          }}
          onUse={() => {
            handleUseCalculation(selectedCalculation);
            setShowViewer(false);
          }}
          creditBalance={creditBalance}
          setCreditBalance={setCreditBalance}
          setActiveTab={setActiveTab}
        />
      )}

      {showWhatIf && selectedForWhatIf && (
        <div className="modal-overlay">
          <WhatIfComparison
            baseScenario={selectedForWhatIf.input_data}
            onClose={() => {
              setShowWhatIf(false);
              setSelectedForWhatIf(null);
            }}
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            calculatorType={selectedForWhatIf.calculator_type || 'pit'}
          />
        </div>
      )}

      {showMultiYear && (
        <div className="modal-overlay">
          <MultiYearTracking
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            onClose={() => setShowMultiYear(false)}
          />
        </div>
      )}

      {showOptimization && (
        <div className="modal-overlay">
          <OptimizationTips
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            onClose={() => setShowOptimization(false)}
          />
        </div>
      )}

      {showBulkUpload && (
        <div className="modal-overlay">
          <BulkUpload
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            onClose={() => setShowBulkUpload(false)}
          />
        </div>
      )}

      {showExport && (
        <div className="modal-overlay">
          <ExportExcel
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            onClose={() => setShowExport(false)}
          />
        </div>
      )}

      {showFormPrefill && (
        <div className="modal-overlay">
          <NRSFormPrefill
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            onClose={() => setShowFormPrefill(false)}
          />
        </div>
      )}

      {showDailyEntry && (
        <DailyEntryModal
          onSave={handleDailyEntrySave}
          onCancel={() => setShowDailyEntry(false)}
          userType={userType}
          creditBalance={creditBalance}
          setCreditBalance={setCreditBalance}
        />
      )}
    </div>
  );
};

export default Profile;