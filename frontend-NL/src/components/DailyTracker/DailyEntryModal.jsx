// frontend/src/components/DailyTracker/DailyEntryModal.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatWithCommas, parseFormattedNumber } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import './DailyEntryModal.css';

const DailyEntryModal = ({ onSave, onCancel, userType = 'individual' }) => {
  const { creditBalance, setCreditBalance, refreshUser } = useAuth();
const [projectionData, setProjectionData] = useState(null);
  
  const [step, setStep] = useState(1);
  const [hasPaidReview, setHasPaidReview] = useState(false);
  const [formData, setFormData] = useState({
    sales: '',
    other_income: '',
    other_income_source: '',
    other_income_custom: '',
    cost_of_goods: '',
    transport: '',
    rent: '',
    wages: '',
    utilities: '',
    ajo: '',
    other_expenses: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showTransportInput, setShowTransportInput] = useState(false);
  const [showRentInput, setShowRentInput] = useState(false);
  const [showWagesInput, setShowWagesInput] = useState(false);
  const [showOtherIncomeInput, setShowOtherIncomeInput] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Check authentication
  useEffect(() => {
    const checkAuth = async () => {
      try {
        await api.get('/api/auth/me');
      } catch {
        setIsAuthenticated(false);
        setError('Please login to track your daily sales');
      }
    };
    checkAuth();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: formatWithCommas(value) }));
  };

  const handleOtherIncomeType = (type) => {
    setFormData(prev => ({ ...prev, other_income_source: type }));
    setShowOtherIncomeInput(type === 'other');
    if (type !== 'other') {
      setFormData(prev => ({ ...prev, other_income_custom: '' }));
    }
  };

  const handleYesNo = (field, answer) => {
    if (answer === 'yes') {
      if (field === 'hasTransport') setShowTransportInput(true);
      if (field === 'paysRent') setShowRentInput(true);
      if (field === 'hasEmployees') setShowWagesInput(true);
    } else {
      if (field === 'hasTransport') {
        setShowTransportInput(false);
        setFormData(prev => ({ ...prev, transport: '' }));
      }
      if (field === 'paysRent') {
        setShowRentInput(false);
        setFormData(prev => ({ ...prev, rent: '' }));
      }
      if (field === 'hasEmployees') {
        setShowWagesInput(false);
        setFormData(prev => ({ ...prev, wages: '' }));
      }
    }
  };

  const nextStep = async () => {
  if (step === 1 && !formData.sales) {
    setError('Please enter your sales amount');
    return;
  }
  setError('');
  
  // When moving from step 6 to step 7, charge 3 credits on backend
  if (step === 6) {
    if (creditBalance < 3) {
      setError('You need 3 credits to view your detailed tax projection. Please buy credits.');
      return;
    }
    
    setIsProcessingPayment(true);
    
    try {
      // Prepare form data without commas
      const cleanFormData = {};
      Object.keys(formData).forEach(key => {
        const value = formData[key];
        if (typeof value === 'string' && value.includes(',')) {
          cleanFormData[key] = value.replace(/,/g, '');
        } else {
          cleanFormData[key] = value;
        }
      });
      
      const response = await api.post('/api/daily/review', {
        session_id: Date.now().toString(),
        form_data: cleanFormData
      });
      
      if (response.data.success) {
        setHasPaidReview(true);
        setCreditBalance(response.data.new_balance);
        await refreshUser();  // Fixed: use refreshUser instead of refreshBalance
        
        // Store projection data for use in step 7
        setProjectionData(response.data.projection);
        
        // Move to step 7
        setStep(step + 1);
      } else {
        setError(response.data.error || 'Failed to process review payment');
      }
    } catch (err) {
      console.error('Review error:', err);
      setError(err.response?.data?.error || 'Network error. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
    return; // Exit here to prevent double step increment
  }
  
  // For all other steps, just increment
  setStep(step + 1);
};

  const prevStep = () => {
    setStep(step - 1);
  };

  const calculateTotals = () => {
    const sales = parseFormattedNumber(formData.sales) || 0;
    const otherIncome = formData.other_income_source === 'other' 
      ? parseFormattedNumber(formData.other_income_custom) || 0
      : parseFormattedNumber(formData.other_income) || 0;
    
    const costOfGoods = parseFormattedNumber(formData.cost_of_goods) || 0;
    const transport = parseFormattedNumber(formData.transport) || 0;
    const rent = parseFormattedNumber(formData.rent) ? (parseFormattedNumber(formData.rent) / 30) : 0;
    const wages = parseFormattedNumber(formData.wages) || 0;
    const utilities = parseFormattedNumber(formData.utilities) || 0;
    const ajo = parseFormattedNumber(formData.ajo) || 0;
    const otherExpenses = parseFormattedNumber(formData.other_expenses) || 0;

    const totalIncome = sales + otherIncome;
    const totalExpenses = costOfGoods + transport + rent + wages + utilities + ajo + otherExpenses;
    const profit = totalIncome - totalExpenses;
    
    // NTA 2025 Tax Calculation
    let estimatedTax = 0;
    if (profit > 0) {
      const annualizedProfit = profit * 365;
      if (annualizedProfit > 800000) {
        if (userType === 'business') {
          estimatedTax = profit * 0.30;
        } else {
          const annualTax = calculateAnnualTax(annualizedProfit);
          estimatedTax = annualTax / 365;
        }
      }
    }

    return {
      totalIncome,
      totalExpenses,
      profit,
      estimatedTax,
      netIncome: profit - estimatedTax,
      monthlyRent: parseFormattedNumber(formData.rent) || 0,
      annualProjectedProfit: profit * 365,
      annualProjectedTax: estimatedTax * 365,
      monthlyProjectedProfit: profit * 30,
      monthlyProjectedTax: estimatedTax * 30
    };
  };

  const calculateAnnualTax = (annualProfit) => {
    const bands = [
      { limit: 800000, rate: 0 },
      { limit: 3000000, rate: 0.15 },
      { limit: 12000000, rate: 0.18 },
      { limit: 25000000, rate: 0.21 },
      { limit: 50000000, rate: 0.23 },
      { limit: Infinity, rate: 0.25 }
    ];

    let tax = 0;
    let remaining = annualProfit;
    let previousLimit = 0;

    for (const band of bands) {
      if (remaining <= 0) break;
      const bandAmount = Math.min(remaining, band.limit - previousLimit);
      tax += bandAmount * band.rate;
      remaining -= bandAmount;
      previousLimit = band.limit;
    }

    return tax;
  };

  const totals = calculateTotals();

  const handleLogin = () => {
    onCancel();
    document.dispatchEvent(new CustomEvent('open-auth-modal'));
  };

  const handleSave = async () => {
  if (creditBalance < 2) {
    setError('You need 2 credits to save this entry. Please buy credits.');
    return;
  }

  setSaving(true);
  setError('');

  try {
    const otherIncomeAmount = formData.other_income_source === 'other'
      ? parseFormattedNumber(formData.other_income_custom) || 0
      : parseFormattedNumber(formData.other_income) || 0;

    const saveData = {
  date: new Date().toISOString().split('T')[0],
  sales: parseFormattedNumber(formData.sales) || 0,
  other_income: otherIncomeAmount,
  other_income_source: formData.other_income_source || null,
  cost_of_goods: parseFormattedNumber(formData.cost_of_goods) || 0,
  transport: parseFormattedNumber(formData.transport) || 0,
  rent: parseFormattedNumber(formData.rent) || 0,
  wages: parseFormattedNumber(formData.wages) || 0,
  utilities: parseFormattedNumber(formData.utilities) || 0,
  ajo: parseFormattedNumber(formData.ajo) || 0,
  other_expenses: parseFormattedNumber(formData.other_expenses) || 0,
  personal_expenses: 0,
  notes: null,
  location: null,
  review_only: false
};

console.log('API baseURL:', api.defaults.baseURL);

console.log('Saving data:', saveData);
    
    console.log('Saving data:', saveData);  // Add this

    const response = await api.post('/api/daily/summary', saveData);
        
    if (response.data.success) {
      if (response.data.new_balance !== undefined) {
        setCreditBalance(response.data.new_balance);
      }
      
      setSaveSuccess(true);
      setSaveMessage('✅ Daily entry saved! This data will be used in your annual tax calculation.');
      
      window.dispatchEvent(new CustomEvent('calculation-saved'));
      
      setTimeout(() => {
        onSave(response.data);
      }, 2000);
    }
  } catch (err) {
    console.error('Daily entry error:', err);
    if (err.response?.status === 401) {
      setError('Your session has expired. Please login again.');
      setIsAuthenticated(false);
    } else if (err.response?.status === 400 && err.response.data?.error?.includes('credits')) {
      setError(err.response.data.error);
    } else {
      setError(err.response?.data?.error || 'Network error. Please try again.');
    }
  } finally {
    setSaving(false);
  }
};

  if (!isAuthenticated) {
    return (
      <div className="modal-overlay">
        <div className="daily-entry-modal">
          <button className="close-btn" onClick={onCancel}>✕</button>
          <div className="auth-prompt">
            <div className="prompt-icon">🔒</div>
            <h2>Login Required</h2>
            <p>Please login to track your daily sales and project your annual tax accurately.</p>
            <button className="login-btn" onClick={handleLogin}>Login Now</button>
            <button className="cancel-btn" onClick={onCancel}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  const renderStep = () => {
    if (saveSuccess) {
      return (
        <div className="step-content success-screen">
          <div className="success-icon">✅</div>
          <h3>Today's Entry Saved!</h3>
          <p className="success-message">{saveMessage}</p>
          <div className="success-details">
            <p><strong>Today's Profit:</strong> {formatCurrency(totals.profit)}</p>
            <p><strong>Tax for Today:</strong> {formatCurrency(totals.estimatedTax)}</p>
            <p><strong>Projected Annual Tax:</strong> {formatCurrency(totals.annualProjectedTax)}</p>
          </div>
          <button className="close-success-btn" onClick={onCancel}>Close</button>
        </div>
      );
    }

    switch(step) {
      case 1:
        return (
          <div className="step-content">
            <h3>💰 How much did you sell today?</h3>
            <p className="step-hint">Enter your total sales for today only</p>
            
            <div className="input-group">
              <label>Today's Sales</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="sales"
                  value={formData.sales}
                  onChange={handleChange}
                  placeholder="0"
                  autoFocus
                />
              </div>
            </div>

            <div className="input-group">
              <label>Any other money received today?</label>
              <div className="radio-group">
                <label className="radio-label">
                  <input
                    type="radio"
                    name="other_income_type"
                    checked={formData.other_income_source === 'loans'}
                    onChange={() => handleOtherIncomeType('loans')}
                  />
                  Loan repaid
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="other_income_type"
                    checked={formData.other_income_source === 'gifts'}
                    onChange={() => handleOtherIncomeType('gifts')}
                  />
                  Gift received
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="other_income_type"
                    checked={formData.other_income_source === 'other'}
                    onChange={() => handleOtherIncomeType('other')}
                  />
                  Other
                </label>
              </div>
            </div>

            {formData.other_income_source && formData.other_income_source !== 'other' && (
              <div className="input-group">
                <label>Amount</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="other_income"
                    value={formData.other_income}
                    onChange={handleChange}
                    placeholder="0"
                  />
                </div>
              </div>
            )}

            {showOtherIncomeInput && (
              <div className="input-group">
                <label>Describe and enter amount</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="other_income_custom"
                    value={formData.other_income_custom}
                    onChange={handleChange}
                    placeholder="e.g., Sold old phone 50,000"
                  />
                </div>
              </div>
            )}

            {error && <div className="error-message">{error}</div>}

            <div className="step-navigation">
              <button className="back-btn" onClick={onCancel}>Cancel</button>
              <button className="next-btn" onClick={nextStep}>Continue →</button>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="step-content">
            <h3>📦 What did you spend on goods today?</h3>
            <p className="step-hint">If you bought items to resell, enter the cost here</p>
            
            <div className="input-group">
              <label>Cost of goods purchased today</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="cost_of_goods"
                  value={formData.cost_of_goods}
                  onChange={handleChange}
                  placeholder="0"
                  autoFocus
                />
              </div>
              <small>If you bought stock in bulk, enter what you used/sold today</small>
            </div>

            <div className="step-navigation">
              <button className="back-btn" onClick={prevStep}>← Back</button>
              <button className="next-btn" onClick={nextStep}>Continue →</button>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="step-content">
            <h3>🚗 Did you pay for transport today?</h3>
            <p className="step-hint">Business travel, delivery fees, fuel for business vehicle</p>
            
            <div className="yes-no-group">
              <button 
                className={`answer-btn ${showTransportInput ? 'active' : ''}`}
                onClick={() => handleYesNo('hasTransport', 'yes')}
              >
                Yes
              </button>
              <button 
                className={`answer-btn ${!showTransportInput ? 'active' : ''}`}
                onClick={() => handleYesNo('hasTransport', 'no')}
              >
                No
              </button>
            </div>

            {showTransportInput && (
              <div className="input-group">
                <label>How much did you spend?</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="transport"
                    value={formData.transport}
                    onChange={handleChange}
                    placeholder="0"
                    autoFocus
                  />
                </div>
              </div>
            )}

            <div className="step-navigation">
              <button className="back-btn" onClick={prevStep}>← Back</button>
              <button className="next-btn" onClick={nextStep}>Continue →</button>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="step-content">
            <h3>🏠 Do you pay monthly rent?</h3>
            <p className="step-hint">We'll calculate today's portion automatically</p>
            
            <div className="yes-no-group">
              <button 
                className={`answer-btn ${showRentInput ? 'active' : ''}`}
                onClick={() => handleYesNo('paysRent', 'yes')}
              >
                Yes
              </button>
              <button 
                className={`answer-btn ${!showRentInput ? 'active' : ''}`}
                onClick={() => handleYesNo('paysRent', 'no')}
              >
                No
              </button>
            </div>

            {showRentInput && (
              <div className="input-group">
                <label>Monthly rent amount</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="rent"
                    value={formData.rent}
                    onChange={handleChange}
                    placeholder="0"
                    autoFocus
                  />
                </div>
                {formData.rent && (
                  <div className="conversion-note">
                    Today's portion: {formatCurrency(parseFormattedNumber(formData.rent) / 30)}
                  </div>
                )}
              </div>
            )}

            <div className="step-navigation">
              <button className="back-btn" onClick={prevStep}>← Back</button>
              <button className="next-btn" onClick={nextStep}>Continue →</button>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="step-content">
            <h3>👥 Did you pay employees today?</h3>
            <p className="step-hint">Enter wages paid today only</p>
            
            <div className="yes-no-group">
              <button 
                className={`answer-btn ${showWagesInput ? 'active' : ''}`}
                onClick={() => handleYesNo('hasEmployees', 'yes')}
              >
                Yes
              </button>
              <button 
                className={`answer-btn ${!showWagesInput ? 'active' : ''}`}
                onClick={() => handleYesNo('hasEmployees', 'no')}
              >
                No
              </button>
            </div>

            {showWagesInput && (
              <div className="input-group">
                <label>Total wages paid today</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="wages"
                    value={formData.wages}
                    onChange={handleChange}
                    placeholder="0"
                    autoFocus
                  />
                </div>
              </div>
            )}

            <div className="step-navigation">
              <button className="back-btn" onClick={prevStep}>← Back</button>
              <button className="next-btn" onClick={nextStep}>Continue →</button>
            </div>
          </div>
        );

      case 6:
        return (
          <div className="step-content">
            <h3>💡 Any other business expenses today?</h3>
            <p className="step-hint">Utilities, Ajo, or other costs (skip if none)</p>
            
            <div className="input-group">
              <label>Utilities (light, water, internet)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="utilities"
                  value={formData.utilities}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
              <small>If you pay monthly, divide by 30 for today's portion</small>
            </div>

            <div className="input-group">
              <label>Ajo / Thrift contribution</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="ajo"
                  value={formData.ajo}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
              <small>If you contribute weekly, divide by 7 for today</small>
            </div>

            <div className="input-group">
              <label>Other expenses</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="other_expenses"
                  value={formData.other_expenses}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="step-navigation">
              <button className="back-btn" onClick={prevStep}>← Back</button>
              <button 
                className="next-btn review-pay-btn" 
                onClick={nextStep}
                disabled={isProcessingPayment || creditBalance < 3}
              >
                {isProcessingPayment ? 'Processing...' : 
                 creditBalance < 3 ? '⚠️ Need 3 credits' : 
                 'View Projection (3 credits) →'}
              </button>
            </div>
          </div>
        );

      case 7:
  // Use the cached projection data if available, otherwise calculate
  const displayTotals = projectionData || totals;
  
  return (
    <div className="step-content review">
      <h3>✅ Review Your Entry</h3>
      
      <div className="credit-info-box">
        <div className="credit-breakdown">
          <div className="credit-item">
            <span>Review projection:</span>
            <span className="credit-cost">3 credits</span>
            <span className="paid-badge">✓ Paid</span>
          </div>
          <div className="credit-item">
            <span>Save permanently:</span>
            <span className="credit-cost">2 credits</span>
          </div>
          <div className="credit-total">
            <span>Total if saving:</span>
            <span className="total-cost">5 credits</span>
          </div>
        </div>
        <span className={`credit-balance ${creditBalance < 2 ? 'insufficient' : 'sufficient'}`}>
          Balance: {creditBalance} credits
        </span>
      </div>
      
      <div className="warning-message">
        ⚠️ If you don't save this entry, you will lose today's data and your annual tax projection will be inaccurate.
      </div>
      
      <div className="benefits-box">
        <h4>Why save daily entries?</h4>
        <ul>
          <li>✓ Automatically calculates your annual tax</li>
          <li>✓ Never miss deductible expenses</li>
          <li>✓ Accurate tax projection at year-end</li>
          <li>✓ 2 credits = less than ₦30!</li>
        </ul>
      </div>
      
      <div className="review-card">
        <h4>Today's Summary</h4>
        
        <div className="review-item">
          <span>Sales Today</span>
          <span className="amount">{formatCurrency(parseFormattedNumber(formData.sales))}</span>
        </div>
        
        {formData.other_income_source && (
          <div className="review-item">
            <span>Other Income</span>
            <span className="amount">
              {formatCurrency(
                formData.other_income_source === 'other'
                  ? parseFormattedNumber(formData.other_income_custom)
                  : parseFormattedNumber(formData.other_income)
              )}
            </span>
          </div>
        )}

        <h4>Expenses</h4>
        {formData.cost_of_goods && (
          <div className="review-item">
            <span>Cost of Goods</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.cost_of_goods))}</span>
          </div>
        )}
        {formData.transport && (
          <div className="review-item">
            <span>Transport</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.transport))}</span>
          </div>
        )}
        {formData.rent && (
          <div className="review-item">
            <span>Rent (today's portion)</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.rent) / 30)}</span>
          </div>
        )}
        {formData.wages && (
          <div className="review-item">
            <span>Wages</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.wages))}</span>
          </div>
        )}
        {formData.utilities && (
          <div className="review-item">
            <span>Utilities</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.utilities))}</span>
          </div>
        )}
        {formData.ajo && (
          <div className="review-item">
            <span>Ajo</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.ajo))}</span>
          </div>
        )}
        {formData.other_expenses && (
          <div className="review-item">
            <span>Other</span>
            <span className="amount negative">-{formatCurrency(parseFormattedNumber(formData.other_expenses))}</span>
          </div>
        )}

        <div className="totals">
          <div className="total-row">
            <span>Total Income</span>
            <strong>{formatCurrency(displayTotals.total_income || displayTotals.totalIncome)}</strong>
          </div>
          <div className="total-row">
            <span>Total Expenses</span>
            <strong className="expense">{formatCurrency(displayTotals.total_expenses || displayTotals.totalExpenses)}</strong>
          </div>
          <div className="total-row profit">
            <span>Profit Today</span>
            <strong className={(displayTotals.profit || 0) >= 0 ? 'positive' : 'negative'}>
              {formatCurrency(displayTotals.profit || 0)}
            </strong>
          </div>
          {(displayTotals.profit || 0) > 0 && (
            <div className="total-row tax">
              <span>Tax Today (NTA 2025)</span>
              <strong>{formatCurrency(displayTotals.estimated_tax || displayTotals.estimatedTax || 0)}</strong>
            </div>
          )}
        </div>

        {(displayTotals.profit || 0) > 0 && (
          <div className="projections">
            <h4>Annual Projection</h4>
            <p>If every day is like today:</p>
            <div className="projection-item">
              <span>Yearly Profit</span>
              <strong>{formatCurrency(displayTotals.annual_projected_profit || (displayTotals.profit * 365) || 0)}</strong>
            </div>
            <div className="projection-item">
              <span>Yearly Tax (NTA 2025)</span>
              <strong className="tax-amount">{formatCurrency(displayTotals.annual_projected_tax || (displayTotals.estimated_tax * 365) || 0)}</strong>
            </div>
          </div>
        )}

        {(displayTotals.profit || 0) <= 0 && (
          <div className="projections-placeholder">
            <p>No tax projection for loss-making days</p>
          </div>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="final-actions">
        <button className="secondary-btn" onClick={prevStep}>← Edit</button>
        <button 
          className="primary-btn save-btn" 
          onClick={handleSave}
          disabled={saving || creditBalance < 2}
        >
          {saving ? 'Saving...' : creditBalance < 2 ? '⚠️ Need 2 credits' : '✅ Save Entry (2 credits)'}
        </button>
      </div>
    </div>
  );

      default:
        return null;
    }
  };

  return (
    <div className="modal-overlay">
      <div className="daily-entry-modal">
        <button className="close-btn" onClick={onCancel}>✕</button>
        <h2>Daily Sales Entry</h2>
        <p className="date">{new Date().toLocaleDateString('en-NG', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>

        <div className="progress">
          Step {step} of 7
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(step / 7) * 100}%` }}></div>
          </div>
        </div>

        {renderStep()}
      </div>
    </div>
  );
};

export default DailyEntryModal;