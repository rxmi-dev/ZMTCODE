// frontend/src/components/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { formatCurrency } from '../utils/formatters';
import EndOfDaySummary from './DailyTracker/EndOfDaySummary';
import QuickTools from './QuickTools/QuickTools';
import MonthlyReport from './Reports/MonthlyReport';

const Dashboard = ({ user, creditBalance, setCreditBalance, onPurchaseClick }) => {
  const [showEndOfDay, setShowEndOfDay] = useState(false);
  const [showMonthlyReport, setShowMonthlyReport] = useState(false);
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
  const [loading, setLoading] = useState(true);
  const [showOffer, setShowOffer] = useState(creditBalance === 10);
  const [userType, setUserType] = useState(''); // 'mama' or 'dele'

  useEffect(() => {
    fetchDashboardData();
    // Detect user type based on occupation
    if (user?.occupation?.toLowerCase().includes('business') || 
        user?.occupation?.toLowerCase().includes('owner')) {
      setUserType('dele');
    } else {
      setUserType('mama');
    }
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/api/daily/dashboard');
      if (response.data.success) {
        setDailyStats(response.data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEndOfDaySave = (data) => {
    setShowEndOfDay(false);
    fetchDashboardData();
  };

  const handleCreditCheck = (credits) => {
    setCreditBalance(prev => prev - credits);
  };

  const handleMonthlyReportPurchase = (newBalance) => {
    setCreditBalance(newBalance);
    setShowMonthlyReport(false);
  };

  const dismissOffer = () => {
    setShowOffer(false);
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Welcome Header - Personalized */}
      <div className="dashboard-header">
        <h1>
          {userType === 'mama' ? '👋 Welcome Mama!' : '👋 Welcome Dele!'} 
          {' '}{user?.full_name?.split(' ')[0] || 'User'}
        </h1>
        <div className="credit-display">
          <span className="credit-icon">💰</span>
          <span className="credit-amount">{creditBalance}</span>
          <span className="credit-label">credits</span>
          <button className="buy-credits-btn" onClick={onPurchaseClick}>
            BUY CREDITS
          </button>
        </div>
      </div>

      {/* Personalized Tip based on user type */}
      {userType === 'mama' && creditBalance <= 5 && (
        <div className="tip-banner mama-tip">
          <span className="tip-icon">💡</span>
          <span>Mama, you get {creditBalance} credits left. When you finish, buy 50 credits for ₦750 go last you 3 months!</span>
        </div>
      )}

      {userType === 'dele' && dailyStats.monthProfit > 1000000 && (
        <div className="tip-banner dele-tip">
          <span className="tip-icon">🚀</span>
          <span>Your profit this month: {formatCurrency(dailyStats.monthProfit)}. Use CIT calculator (2 credits) to see your real tax!</span>
        </div>
      )}

      {/* Post-Signup Offer */}
      {showOffer && (
        <div className="offer-banner">
          <div className="offer-content">
            <span className="offer-icon">🎁</span>
            <div className="offer-text">
              <h3>Get Started with 50 Credits for just ₦750!</h3>
              <p>
                {userType === 'mama' 
                  ? 'This go last you almost 3 months for daily tracking and monthly reports'
                  : 'Enough for 20 CIT calculations or 10 comprehensive reports'}
              </p>
            </div>
            <button className="offer-btn" onClick={onPurchaseClick}>
              GET 50 CREDITS - ₦750
            </button>
            <button className="offer-later" onClick={dismissOffer}>
              LATER
            </button>
          </div>
        </div>
      )}

      {/* Business Dashboard */}
      <div className="business-dashboard">
        <h2>📊 YOUR BUSINESS DASHBOARD</h2>
        <p className="dashboard-subtitle">
          {userType === 'mama' 
            ? 'Track wetin you sell every day. No forget!' 
            : 'Track daily sales and see real-time tax estimate'}
        </p>

        {/* Today's Summary */}
        <div className="today-summary">
          <h3>TODAY'S SUMMARY</h3>
          <div className="summary-cards">
            <div className="summary-card sales">
              <div className="card-icon">💰</div>
              <div className="card-label">SALES</div>
              <div className="card-value">{formatCurrency(dailyStats.todaySales)}</div>
              <button className="add-btn" onClick={() => setShowEndOfDay(true)}>
                + ADD SALE
              </button>
            </div>
            <div className="summary-card expenses">
              <div className="card-icon">💸</div>
              <div className="card-label">EXPENSES</div>
              <div className="card-value">{formatCurrency(dailyStats.todayExpenses)}</div>
              <button className="add-btn" onClick={() => setShowEndOfDay(true)}>
                + ADD EXPENSE
              </button>
            </div>
          </div>
          <button className="end-of-day-btn" onClick={() => setShowEndOfDay(true)}>
            ➕ END OF DAY SUMMARY – ADD EVERYTHING AT ONCE
          </button>
        </div>

        {/* Month-to-Date */}
        <div className="month-summary">
          <h3>📈 MONTH-TO-DATE</h3>
          <div className="month-stats">
            <div className="stat-row">
              <span>Total Sales:</span>
              <span className="stat-value">{formatCurrency(dailyStats.monthSales)}</span>
            </div>
            <div className="stat-row">
              <span>Total Expenses:</span>
              <span className="stat-value">{formatCurrency(dailyStats.monthExpenses)}</span>
            </div>
            <div className="stat-row profit">
              <span>Your Profit:</span>
              <span className="stat-value">{formatCurrency(dailyStats.monthProfit)}</span>
            </div>
            <div className="stat-row tax">
              <span>Tax Wey You Go Pay (approx):</span>
              <span className="stat-value">{formatCurrency(dailyStats.estimatedTax)}</span>
            </div>
          </div>
          <button 
            className="monthly-report-btn"
            onClick={() => setShowMonthlyReport(true)}
          >
            📊 {userType === 'mama' ? 'SEE FULL REPORT - 5 CREDITS' : 'GENERATE MONTHLY REPORT - 5 CREDITS'}
          </button>
        </div>

        {/* Recent Entries */}
        <div className="recent-entries">
          <h3>📅 RECENT ENTRIES</h3>
          <div className="entries-list">
            {dailyStats.recentEntries.length === 0 ? (
              <p className="no-entries">
                {userType === 'mama' 
                  ? 'No entries yet. Click "END OF DAY SUMMARY" to start!' 
                  : 'No entries yet. Start tracking today!'}
              </p>
            ) : (
              dailyStats.recentEntries.map((entry, index) => (
                <div key={index} className="entry-item">
                  <span className="entry-date">{entry.date}</span>
                  <span className="entry-description">{entry.description}</span>
                  <span className={`entry-amount ${entry.type === 'income' ? 'positive' : 'negative'}`}>
                    {entry.type === 'income' ? '+' : '-'}{formatCurrency(entry.amount)}
                  </span>
                  <span className="entry-category">{entry.category}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Tools - Different for each user */}
      <QuickTools 
        creditBalance={creditBalance}
        onCreditCheck={handleCreditCheck}
        userType={userType}
      />

      {/* Calculators Section */}
      <div className="calculators-section">
        <h2>🧮 YOUR CALCULATORS</h2>
        <div className="calculators-grid">
          {/* Free PIT - Everyone */}
          <div className="calculator-card free">
            <h3>PERSONAL INCOME TAX</h3>
            <p>FREE – See your personal tax</p>
            <Link to="/pit" className="calc-btn">OPEN</Link>
          </div>

          {/* CIT - Only for business owners (Dele) */}
          {userType === 'dele' && (
            <div className="calculator-card">
              <h3>COMPANY INCOME TAX</h3>
              <div className="credit-cost">3 CREDITS</div>
              <p>For registered businesses</p>
              <Link to="/cit" className="calc-btn">OPEN</Link>
            </div>
          )}

          {/* VAT - For everyone who sells */}
          <div className="calculator-card">
            <h3>VALUE ADDED TAX</h3>
            <div className="credit-cost">2 CREDITS</div>
            <p>Calculate VAT on goods</p>
            <Link to="/vat" className="calc-btn">OPEN</Link>
          </div>

          {/* WHT - For contractors (Dele) */}
          {userType === 'dele' && (
            <div className="calculator-card">
              <h3>WITHHOLDING TAX</h3>
              <div className="credit-cost">2 CREDITS</div>
              <p>Find correct WHT rates</p>
              <Link to="/wht" className="calc-btn">OPEN</Link>
            </div>
          )}

          {/* Rent Relief - For everyone who pays rent */}
          <div className="calculator-card">
            <h3>RENT RELIEF</h3>
            <div className="credit-cost">1 CREDIT</div>
            <p>Claim up to ₦500,000</p>
            <Link to="/rent" className="calc-btn">OPEN</Link>
          </div>
        </div>
      </div>

      {/* NRS Guidance - Free for everyone */}
      <div className="guidance-section">
        <h2>NIGERIA REVENUE SERVICE GUIDANCE – FREE</h2>
        <p>Learn about deadlines, penalties, and how to file</p>
        <Link to="/guidance" className="guidance-btn">OPEN GUIDANCE</Link>
      </div>

      {/* Modals */}
      {showEndOfDay && (
        <EndOfDaySummary 
          onSave={handleEndOfDaySave}
          onCancel={() => setShowEndOfDay(false)}
        />
      )}

      
{showEndOfDay && (
  <EndOfDaySummary 
    onSave={handleEndOfDaySave}
    onCancel={() => setShowEndOfDay(false)}
  />
)}

{showMonthlyReport && (
        <MonthlyReport 
          onClose={() => setShowMonthlyReport(false)}
          onPurchase={handleMonthlyReportPurchase}
          creditBalance={creditBalance}
        />
      )}
    </div>
  );
};

export default Dashboard;