// frontend/src/components/Calculators/PITCalculator/PITForm.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../../utils/api';
import TaxBandsChart from '../../Charts/TaxBandsChart';
import ReportGenerator from '../../Reports/ReportGenerator';
import WhatIfComparison from '../../WhatIfComparison/WhatIfComparison';
import MumuAlert from '../../MumuAlert/MumuAlert';
import MumuScoreDashboard from '../../MumuScore/MumuScoreDashboard';
import { formatWithCommas, parseFormattedNumber, formatCurrency } from '../../../utils/formatters';
import './PITForm.css';

const PITCalculator = ({ 
  isLoggedIn, 
  user, 
  creditBalance, 
  setCreditBalance,
  restoreData,
  clearRestoreData,
  pendingCalculation,
  setPendingCalculation,
  requireLogin,
  requireCredits 
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Employment Income
    employment_salary: '',
    employment_basic: '',
    employment_housing: '',
    employment_transport: '',
    employment_bonus: '',
    
    // Business Income
    business_name: '',
    business_type: '',
    business_profit: '',
    business_revenue: '',
    business_expenses: '',
    
    // Other Income (LAST 12 MONTHS)
    pension_income: '',
    rental_income: '',
    dividend_income: '',
    interest_income: '',
    other_income_description: '',
    other_income_amount: '',
    
    // Deductions
    pension_rsa: '',
    nhis: '',
    nhf: '',
    rent_paid: '',
    
    // Tax Already Paid
    paye_deducted: '',
    wht_credits: ''
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveStatus, setSaveStatus] = useState('');
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [showCreditPrompt, setShowCreditPrompt] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [showMumuScore, setShowMumuScore] = useState(false);
  const [taxYear, setTaxYear] = useState(new Date().getFullYear());
  const [mumuAlerts, setMumuAlerts] = useState([]);
  const [dismissedAlerts, setDismissedAlerts] = useState([]);
  const [pendingAction, setPendingAction] = useState(null);

  // Restore data if available
  useEffect(() => {
    if (restoreData && restoreData.type === 'pit') {
      setFormData(prev => ({ ...prev, ...restoreData.data }));
      if (clearRestoreData) clearRestoreData();
    }
  }, [restoreData, clearRestoreData]);

  // Check for mumu moments
  useEffect(() => {
    if (Object.keys(formData).length > 0) {
      checkForMumuMoments();
    }
  }, [formData, result]);

  // Check for rent relief opportunities
  const checkForMumuMoments = useCallback(() => {
    const alerts = [];
    const rentPaid = parseFormattedNumber(formData.rent_paid);
    
    if (rentPaid === 0 && parseFormattedNumber(formData.employment_salary) > 0) {
      alerts.push({
        type: 'rent_relief',
        severity: 'high',
        title: 'You could save up to ₦500,000!',
        message: 'If you pay rent for your home or shop, you can claim rent relief and reduce your tax. Many people miss this valuable deduction.',
        action: 'Learn about rent relief',
        potential_savings: 500000,
        priority: 1
      });
    }
    
    const pensionRSA = parseFormattedNumber(formData.pension_rsa);
    const basic = parseFormattedNumber(formData.employment_basic);
    if (basic > 0 && pensionRSA === 0) {
      alerts.push({
        type: 'pension',
        severity: 'medium',
        title: 'You\'re missing pension tax benefits',
        message: 'RSA pension contributions are tax-deductible up to 8% of your qualifying income. This can significantly reduce your tax liability.',
        action: 'Learn about pension',
        potential_savings: basic * 0.08 * 0.2,
        priority: 2
      });
    }
    
    setMumuAlerts(alerts.filter(a => !dismissedAlerts.includes(a.type)));
  }, [formData, dismissedAlerts]);

  // Handle input changes
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    
    // Text inputs (no formatting)
    if (['business_name', 'business_type', 'other_income_description'].includes(name)) {
      setFormData(prev => ({ ...prev, [name]: value }));
    } 
    // Currency inputs (with formatting)
    else {
      const cleanValue = value.replace(/[₦,\s]/g, '');
      setFormData(prev => ({ ...prev, [name]: formatWithCommas(cleanValue) }));
    }
    
    // Clear field error
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: null }));
    }
    if (error) setError(null);
  }, [fieldErrors, error]);

  // Navigation
  const nextStep = useCallback(() => {
    if (validateStep()) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
    }
  }, []);

  const prevStep = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  }, []);

  const skipToNext = useCallback(() => {
    setCurrentStep(prev => Math.min(prev + 1, 5));
  }, []);

  // Validate current step
  const validateStep = useCallback(() => {
    const errors = {};
    
    if (currentStep === 1) {
      // No validation needed for step 1
    } else if (currentStep === 2) {
      if (formData.business_type === 'other' && !formData.business_name?.trim()) {
        errors.business_name = 'Please describe your business';
      }
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, [currentStep, formData]);

  // Validate entire form
  const validateForm = useCallback(() => {
    const employmentSalary = parseFormattedNumber(formData.employment_salary);
    const businessProfit = parseFormattedNumber(formData.business_profit);
    const pensionIncome = parseFormattedNumber(formData.pension_income);
    const rentalIncome = parseFormattedNumber(formData.rental_income);
    const dividendIncome = parseFormattedNumber(formData.dividend_income);
    const interestIncome = parseFormattedNumber(formData.interest_income);
    const otherIncome = parseFormattedNumber(formData.other_income_amount);
    
    const totalIncome = employmentSalary + businessProfit + pensionIncome + 
                       rentalIncome + dividendIncome + interestIncome + otherIncome;
    
    if (totalIncome === 0) {
      setError('Please enter at least one income source');
      return false;
    }
    return true;
  }, [formData]);

  // Calculate total other income for preview
  const calculateTotalOtherIncome = useCallback(() => {
    return (
      parseFormattedNumber(formData.pension_income) +
      parseFormattedNumber(formData.rental_income) +
      parseFormattedNumber(formData.dividend_income) +
      parseFormattedNumber(formData.interest_income) +
      parseFormattedNumber(formData.other_income_amount)
    );
  }, [formData]);

  // Calculate rent savings preview
  const calculateRentSavings = useCallback(() => {
    const rent = parseFormattedNumber(formData.rent_paid) || 0;
    const relief = Math.min(rent * 0.2, 500000);
    const taxSaved = relief * 0.2;
    return { relief, taxSaved };
  }, [formData.rent_paid]);

  // Calculate tax (ANNUAL calculation using NTA 2025 bands)
  const calculateTax = useCallback(async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    setError(null);

    try {
      const payload = {
        // Employment Income
        employment_salary: parseFormattedNumber(formData.employment_salary),
        employment_basic: parseFormattedNumber(formData.employment_basic),
        employment_housing: parseFormattedNumber(formData.employment_housing),
        employment_transport: parseFormattedNumber(formData.employment_transport),
        employment_bonus: parseFormattedNumber(formData.employment_bonus),
        
        // Business Income
        business_profit: parseFormattedNumber(formData.business_profit),
        business_name: formData.business_name,
        business_type: formData.business_type,
        
        // Other Income (LAST 12 MONTHS)
        pension_income: parseFormattedNumber(formData.pension_income),
        rental_income: parseFormattedNumber(formData.rental_income),
        dividend_income: parseFormattedNumber(formData.dividend_income),
        interest_income: parseFormattedNumber(formData.interest_income),
        other_income_amount: parseFormattedNumber(formData.other_income_amount),
        
        // Deductions
        pension_rsa: parseFormattedNumber(formData.pension_rsa),
        nhis: parseFormattedNumber(formData.nhis),
        nhf: parseFormattedNumber(formData.nhf),
        rent_paid: parseFormattedNumber(formData.rent_paid),
        
        // Tax Already Paid
        paye_deducted: parseFormattedNumber(formData.paye_deducted),
        wht_credits: parseFormattedNumber(formData.wht_credits)
      };
      
      const response = await api.post('/api/v1/calculate/pit', payload);
      
      if (response.data.success) {
        setResult(response.data.data);
        
        // If user is not logged in, save to pending
        if (!isLoggedIn && setPendingCalculation) {
          setPendingCalculation({
            input_data: formData,
            result_data: response.data.data,
            tax_year: taxYear
          });
        }
      } else {
        setError(response.data.error || 'Calculation failed');
      }
    } catch (err) {
      console.error('PIT calculation error:', err);
      setError(err.response?.data?.error || err.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [formData, isLoggedIn, setPendingCalculation, taxYear, validateForm]);

  // Save calculation
  const saveCalculation = useCallback(async () => {
    if (!isLoggedIn) {
      setPendingAction('save');
      setShowLoginPrompt(true);
      return;
    }
    if (creditBalance < 3) { // Updated from 1 to 3
      setShowCreditPrompt(true);
      return;
    }

    setSaveStatus('saving');

    try {
      await api.post('/api/calculations/save', {
        calculator_type: 'pit',
        input_data: formData,
        result_data: result,
        tax_year: taxYear
      });
      setCreditBalance(prev => prev - 3); // Updated from 1 to 3
      setSaveStatus('success');
      
      window.dispatchEvent(new CustomEvent('calculation-saved'));
      
      setTimeout(() => setSaveStatus(''), 3000);
    } catch (err) {
      console.error('Save error:', err);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  }, [isLoggedIn, creditBalance, formData, result, taxYear, setCreditBalance]);

  // Handle report click
  const handleReportClick = useCallback(() => {
    if (!isLoggedIn) {
      setPendingAction('report');
      setShowLoginPrompt(true);
      return;
    }
    if (creditBalance < 5) { // Updated from 3 to 5
      setShowCreditPrompt(true);
      return;
    }
    setShowReportModal(true);
  }, [isLoggedIn, creditBalance]);

  // Handle What-If
  const handleWhatIf = useCallback(() => {
    if (!isLoggedIn) {
      setPendingAction('compare');
      setShowLoginPrompt(true);
      return;
    }
    if (creditBalance < 4) { // Updated from 2 to 4
      setShowCreditPrompt(true);
      return;
    }
    setShowWhatIf(true);
  }, [isLoggedIn, creditBalance]);

  // Handle login from modal
  const handleLoginClick = useCallback(() => {
    setShowLoginPrompt(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      document.dispatchEvent(new CustomEvent('open-auth-modal', { 
        detail: { pendingAction, formData, result, taxYear }
      }));
    }, 300);
  }, [pendingAction, formData, result, taxYear]);

  // Clear form
  const clearForm = useCallback(() => {
    setFormData({
      employment_salary: '', employment_basic: '', employment_housing: '', employment_transport: '',
      employment_bonus: '',
      business_name: '', business_type: '', business_profit: '', business_revenue: '', business_expenses: '',
      pension_income: '', rental_income: '', dividend_income: '', interest_income: '',
      other_income_description: '', other_income_amount: '',
      pension_rsa: '', nhis: '', nhf: '', rent_paid: '', paye_deducted: '', wht_credits: ''
    });
    setResult(null);
    setCurrentStep(1);
    setError(null);
    setFieldErrors({});
  }, []);

  // Step labels
  const stepLabels = useMemo(() => ['Employment', 'Business', 'Other Income', 'Deductions', 'Tax Paid'], []);

  // Rent savings preview
  const rentSavings = useMemo(() => {
    if (!formData.rent_paid) return null;
    return calculateRentSavings();
  }, [formData.rent_paid, calculateRentSavings]);

  // Total other income for preview
  const totalOtherIncome = useMemo(() => calculateTotalOtherIncome(), [calculateTotalOtherIncome]);

  return (
    <div className="pit-calculator-container">
      {/* Progress Bar */}
      <div className="progress-bar-container">
        <div className="progress-steps">
          {[1, 2, 3, 4, 5].map(step => (
            <div 
              key={step} 
              className={`progress-step ${currentStep >= step ? 'completed' : ''}`}
              onClick={() => setCurrentStep(step)}
            >
              <div className={`step-indicator ${currentStep >= step ? 'active' : ''}`}>
                {step}
              </div>
              <div className="step-label">{stepLabels[step-1]}</div>
            </div>
          ))}
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${(currentStep / 5) * 100}%` }}></div>
        </div>
      </div>

      {/* Mumu Alerts */}
      {mumuAlerts.length > 0 && (
        <div className="alerts-container">
          {mumuAlerts.map((alert, i) => (
            <MumuAlert 
              key={i} 
              alert={alert} 
              onDismiss={() => setDismissedAlerts(prev => [...prev, alert.type])} 
            />
          ))}
        </div>
      )}

      <div className="form-section">
        <div className="form-header">
          <h2>Personal Income Tax Calculator</h2>
          <div className="header-actions">
            <select value={taxYear} onChange={(e) => setTaxYear(parseInt(e.target.value))}>
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
            <button className="clear-btn" onClick={clearForm}>Clear</button>
          </div>
        </div>

        {/* Step 1: Employment Income */}
        {currentStep === 1 && (
          <div className="step-content">
            <h3>💰 Employment Income</h3>
            <p className="step-hint">Enter amounts for the LAST 12 MONTHS (your tax year). If paid monthly, multiply by 12.</p>
            
            <div className="form-group">
              <label>Annual Salary (₦)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="employment_salary"
                  value={formData.employment_salary}
                  onChange={handleChange}
                  placeholder="e.g., 5,000,000"
                />
              </div>
              <small>Your total salary for the year. If monthly ×12.</small>
            </div>

            <div className="form-group">
              <label>Basic Salary (₦)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="employment_basic"
                  value={formData.employment_basic}
                  onChange={handleChange}
                  placeholder="e.g., 3,000,000"
                />
              </div>
              <small>Your base salary for the year. Used for pension/NHIS/NHF calculations.</small>
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label>Housing Allowance (₦)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="employment_housing"
                    value={formData.employment_housing}
                    onChange={handleChange}
                    placeholder="e.g., 1,000,000"
                  />
                </div>
              </div>
              <div className="form-group half">
                <label>Transport Allowance (₦)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="employment_transport"
                    value={formData.employment_transport}
                    onChange={handleChange}
                    placeholder="e.g., 600,000"
                  />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>13th Month Bonus (₦)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="employment_bonus"
                  value={formData.employment_bonus}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="skip-section">
              <button className="skip-btn" onClick={skipToNext}>
                Not employed? Skip to Business Income →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Business Income */}
        {currentStep === 2 && (
          <div className="step-content">
            <div className="step-header-with-skip">
              <h3>🏪 Business Income</h3>
              <button className="skip-btn" onClick={skipToNext}>
                Skip to Other Income →
              </button>
            </div>
            <p className="step-hint">Enter your business profit for the LAST 12 MONTHS</p>
            
            <div className="form-group">
              <label>Business Name (if registered)</label>
              <input
                type="text"
                name="business_name"
                value={formData.business_name || ''}
                onChange={handleChange}
                placeholder="e.g., Deolu's Enterprise"
                className="text-input"
              />
            </div>

            <div className="form-group">
              <label>Type of business</label>
              <div className="custom-select-wrapper">
                <select 
                  name="business_type" 
                  value={formData.business_type || ''} 
                  onChange={handleChange}
                  className="custom-select"
                >
                  <option value="">Select business type</option>
                  <option value="retail">Retail / Trading</option>
                  <option value="services">Services</option>
                  <option value="food">Food / Restaurant</option>
                  <option value="transport">Transport</option>
                  <option value="agriculture">Farming / Agriculture</option>
                  <option value="professional">Professional Services</option>
                  <option value="other">Other</option>
                </select>
                <div className="select-arrow">▼</div>
              </div>
              {fieldErrors.business_name && (
                <div className="field-error">{fieldErrors.business_name}</div>
              )}
            </div>

            <div className="form-group highlight">
              <label>Business Profit (₦) <span className="required">*</span></label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="business_profit"
                  value={formData.business_profit}
                  onChange={handleChange}
                  placeholder="e.g., 2,000,000"
                />
              </div>
              <small>Your profit for the year (Total Sales − All Costs)</small>
            </div>
          </div>
        )}

        {/* Step 3: Other Income - IMPROVED UX */}
        {currentStep === 3 && (
          <div className="step-content">
            <h3>📦 Other Income (Last 12 Months)</h3>
            <p className="step-hint">Tell us about any other money you received in the PAST 12 MONTHS</p>
            
            {/* Pension Income */}
            <div className="income-category">
              <div className="category-header">
                <span className="category-icon">👴</span>
                <h4>Pension Income</h4>
              </div>
              <div className="form-group">
                <label>Total Pension Received (last 12 months)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="pension_income"
                    value={formData.pension_income}
                    onChange={handleChange}
                    placeholder="e.g., 1,200,000"
                  />
                </div>
                <small>If you receive ₦100,000 monthly, enter ₦1,200,000 (×12)</small>
              </div>
            </div>

            {/* Rental Income */}
            <div className="income-category">
              <div className="category-header">
                <span className="category-icon">🏘️</span>
                <h4>Rental Income</h4>
              </div>
              <div className="form-group">
                <label>Total Rent Collected (last 12 months)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="rental_income"
                    value={formData.rental_income || ''}
                    onChange={handleChange}
                    placeholder="e.g., 2,400,000"
                  />
                </div>
                <small>If you collect ₦200,000 monthly, enter ₦2,400,000 (×12)</small>
              </div>
            </div>

            {/* Dividend Income */}
            <div className="income-category">
              <div className="category-header">
                <span className="category-icon">📈</span>
                <h4>Dividend Income</h4>
              </div>
              <div className="form-group">
                <label>Total Dividends Received (last 12 months)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="dividend_income"
                    value={formData.dividend_income || ''}
                    onChange={handleChange}
                    placeholder="e.g., 500,000"
                  />
                </div>
              </div>
            </div>

            {/* Interest Income */}
            <div className="income-category">
              <div className="category-header">
                <span className="category-icon">🏦</span>
                <h4>Interest Income</h4>
              </div>
              <div className="form-group">
                <label>Total Interest Earned (last 12 months)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="interest_income"
                    value={formData.interest_income || ''}
                    onChange={handleChange}
                    placeholder="e.g., 150,000"
                  />
                </div>
              </div>
            </div>

            {/* Other Income - Custom */}
            <div className="income-category other">
              <div className="category-header">
                <span className="category-icon">📌</span>
                <h4>Other Income</h4>
              </div>
              <div className="form-row">
                <div className="form-group half">
                  <label>Description</label>
                  <input
                    type="text"
                    name="other_income_description"
                    value={formData.other_income_description || ''}
                    onChange={handleChange}
                    placeholder="e.g., Freelance, Royalties"
                    className="text-input"
                  />
                </div>
                <div className="form-group half">
                  <label>Amount (last 12 months)</label>
                  <div className="input-wrapper">
                    <span className="currency">₦</span>
                    <input
                      type="text"
                      name="other_income_amount"
                      value={formData.other_income_amount || ''}
                      onChange={handleChange}
                      placeholder="e.g., 300,000"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Live Total Calculation */}
            <div className="income-total-preview">
              <h4>Total Other Income (Last 12 Months)</h4>
              <div className="total-calc">
                {formData.pension_income && (
                  <div className="calc-row">
                    <span>Pension:</span>
                    <span>{formatCurrency(parseFormattedNumber(formData.pension_income))}</span>
                  </div>
                )}
                {formData.rental_income && (
                  <div className="calc-row">
                    <span>Rental:</span>
                    <span>{formatCurrency(parseFormattedNumber(formData.rental_income))}</span>
                  </div>
                )}
                {formData.dividend_income && (
                  <div className="calc-row">
                    <span>Dividends:</span>
                    <span>{formatCurrency(parseFormattedNumber(formData.dividend_income))}</span>
                  </div>
                )}
                {formData.interest_income && (
                  <div className="calc-row">
                    <span>Interest:</span>
                    <span>{formatCurrency(parseFormattedNumber(formData.interest_income))}</span>
                  </div>
                )}
                {formData.other_income_amount && (
                  <div className="calc-row">
                    <span>{formData.other_income_description || 'Other'}:</span>
                    <span>{formatCurrency(parseFormattedNumber(formData.other_income_amount))}</span>
                  </div>
                )}
                <div className="calc-row total">
                  <span>TOTAL OTHER INCOME:</span>
                  <span className="total-amount">{formatCurrency(totalOtherIncome)}</span>
                </div>
              </div>
            </div>

            <div className="info-box">
              <strong>📌 Important:</strong> All amounts should be for the LAST 12 MONTHS. 
              If you receive payments monthly, multiply by 12.
            </div>

            <div className="skip-section">
              <button className="skip-btn" onClick={skipToNext}>
                No other income? Skip to deductions →
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Deductions */}
        {currentStep === 4 && (
          <div className="step-content">
            <h3>💰 Allowable Deductions</h3>
            <p className="step-hint">These reduce your taxable income (NTA 2025)</p>
            
            <div className="form-group highlight">
              <label>RSA Pension Contribution (₦)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="pension_rsa"
                  value={formData.pension_rsa}
                  onChange={handleChange}
                  placeholder="e.g., 240,000"
                />
              </div>
              <small>Your RSA contributions for the year. Up to 8% of qualifying income is tax-free.</small>
            </div>

            <div className="form-row">
              <div className="form-group half highlight">
                <label>NHIS (₦)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="nhis"
                    value={formData.nhis}
                    onChange={handleChange}
                    placeholder="e.g., 150,000"
                  />
                </div>
                <small>Health insurance contributions. Up to 5% of basic salary deductible.</small>
              </div>
              <div className="form-group half highlight">
                <label>NHF (₦)</label>
                <div className="input-wrapper">
                  <span className="currency">₦</span>
                  <input
                    type="text"
                    name="nhf"
                    value={formData.nhf}
                    onChange={handleChange}
                    placeholder="e.g., 75,000"
                  />
                </div>
                <small>National Housing Fund. Up to 2.5% of basic salary deductible.</small>
              </div>
            </div>

            <div className="form-group rent-section">
              <label>Rent Paid (₦) - 20% deductible up to ₦500,000</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="rent_paid"
                  value={formData.rent_paid}
                  onChange={handleChange}
                  placeholder="e.g., 2,000,000"
                />
              </div>
              {rentSavings && (
                <div className="rent-savings">
                  🎉 You can claim <strong>{formatCurrency(rentSavings.relief)}</strong> as rent relief, 
                  saving approximately <strong>{formatCurrency(rentSavings.taxSaved)}</strong> in tax!
                </div>
              )}
            </div>

            <div className="skip-section">
              <button className="skip-btn" onClick={skipToNext}>
                No deductions? Skip to tax paid →
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Tax Already Paid */}
        {currentStep === 5 && (
          <div className="step-content">
            <h3>🏦 Tax Already Paid</h3>
            <p className="step-hint">PAYE deducted by employer and WHT credits for the year</p>
            
            <div className="form-group">
              <label>PAYE Deducted (₦)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="paye_deducted"
                  value={formData.paye_deducted}
                  onChange={handleChange}
                  placeholder="e.g., 900,000"
                />
              </div>
              <small>Tax your employer already deducted. Check your payslips for the year.</small>
            </div>

            <div className="form-group">
              <label>WHT Credits (₦)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="wht_credits"
                  value={formData.wht_credits}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
              <small>Withholding Tax deducted by customers. Keep your WHT certificates.</small>
            </div>

            <div className="tip-box">
              <strong>📌 NTA 2025 Requirement:</strong> Keep these documents for 6 years:
              <ul>
                <li>Payslips (PAYE records)</li>
                <li>Rent receipts and tenancy agreement</li>
                <li>RSA pension statements</li>
                <li>NHIS/NHF payment receipts</li>
                <li>WHT credit certificates</li>
              </ul>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="step-navigation">
          {currentStep > 1 && (
            <button className="secondary-btn" onClick={prevStep}>← Back</button>
          )}
          {currentStep < 5 ? (
            <button className="primary-btn" onClick={nextStep}>Next →</button>
          ) : (
            <button className="calculate-btn" onClick={calculateTax} disabled={loading}>
              {loading ? 'Calculating...' : 'Calculate Tax'}
            </button>
          )}
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        {/* Results */}
        {result && (
          <div className="results-card">
            <h3>Your Tax Result (NTA 2025)</h3>
            
            <div className={`result-banner ${result.result_type}`}>
              <span className="banner-icon">
                {result.result_type === 'refund' ? '🎉' : result.result_type === 'additional' ? '⚠️' : '✅'}
              </span>
              <span className="banner-text">
                {result.result_type === 'refund' && ` You overpaid by ${formatCurrency(result.refund_amount)}`}
                {result.result_type === 'additional' && ` You owe ${formatCurrency(result.additional_tax)}`}
                {result.result_type === 'balanced' && ' Your tax is perfectly balanced'}
              </span>
            </div>

            <div className="result-summary">
              <div className="summary-item">
                <span>Total Income</span>
                <strong>{formatCurrency(result.total_income)}</strong>
              </div>
              <div className="summary-item">
                <span>Total Deductions</span>
                <strong className="success">- {formatCurrency(result.total_deductions)}</strong>
              </div>
              <div className="summary-item highlight">
                <span>Taxable Income</span>
                <strong>{formatCurrency(result.chargeable_income)}</strong>
              </div>
            </div>

            {/* Tax Bands Chart - Shows ACTUAL NTA 2025 progressive bands */}
            {result.chargeable_income > 0 && (
              <TaxBandsChart chargeableIncome={result.chargeable_income} />
            )}

            {isLoggedIn && (
              <div className="mumu-score-section">
                <button className="mumu-score-btn" onClick={() => setShowMumuScore(true)}>
                  🛡️ View Your Mumu Score
                </button>
              </div>
            )}

            <div className="what-this-means">
              <h4>What This Means</h4>
              <p>
                {result.result_type === 'refund' ? (
                  <>You overpaid by <strong>{formatCurrency(result.refund_amount)}</strong>. File for a refund by March 31st.</>
                ) : result.result_type === 'additional' ? (
                  <>You owe <strong>{formatCurrency(result.additional_tax)}</strong>. Pay by March 31st to avoid penalties.</>
                ) : (
                  <>Your tax is perfectly balanced. No payment or refund needed.</>
                )}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="action-buttons">
              <button 
                className="action-btn save-btn" 
                onClick={saveCalculation}
                disabled={!isLoggedIn && creditBalance < 3}
              >
                {!isLoggedIn ? '🔒 Login to Save' : 
                 creditBalance < 3 ? '⚠️ Need 3 credits' : 
                 '💾 Save (3 credits)'}
              </button>
              
              <button 
                className="action-btn report-btn" 
                onClick={handleReportClick}
                disabled={!isLoggedIn && creditBalance < 5}
              >
                {!isLoggedIn ? '🔒 Login to Download Report' : 
                 creditBalance < 5 ? '⚠️ Need 5 credits' : 
                 '📥 Download Report (5 credits)'}
              </button>
              
              <button 
                className="action-btn whatif-btn" 
                onClick={handleWhatIf}
                disabled={!isLoggedIn && creditBalance < 4}
              >
                {!isLoggedIn ? '🔒 Login to Compare' : 
                 creditBalance < 4 ? '⚠️ Need 4 credits' : 
                 '🔄 Compare Scenarios (4 credits)'}
              </button>
            </div>

            {saveStatus === 'success' && (
              <div className="save-success">✅ Calculation saved! (3 credits used)</div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {showReportModal && result && (
        <ReportGenerator
          calculation={{ input: formData, result }}
          type="pit"
          user={user}
          onClose={() => setShowReportModal(false)}
          creditBalance={creditBalance}
          setCreditBalance={setCreditBalance}
        />
      )}

      {showWhatIf && (
        <div className="modal-overlay">
          <WhatIfComparison
            baseScenario={formData}
            onClose={() => setShowWhatIf(false)}
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
            calculatorType="pit"
          />
        </div>
      )}

      {showMumuScore && result && (
        <div className="modal-overlay">
          <MumuScoreDashboard
            user={user}
            calculations={[{
              calculator_type: 'pit',
              input_data: formData,
              result_data: result,
              created_at: new Date().toISOString()
            }]}
            onClose={() => setShowMumuScore(false)}
          />
        </div>
      )}

      {/* Login Prompt Modal */}
      {showLoginPrompt && (
        <div className="modal-overlay">
          <div className="modal-card">
            <button className="close-btn" onClick={() => setShowLoginPrompt(false)}>×</button>
            <div className="modal-icon">🔒</div>
            <h3>Login Required</h3>
            <p>Please log in to access this feature.</p>
            <div className="credit-note">💡 New users get 10 free credits!</div>
            <div className="modal-actions">
              <button className="modal-cancel-btn" onClick={() => setShowLoginPrompt(false)}>Cancel</button>
              <button className="modal-login-btn" onClick={handleLoginClick}>
                Login
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Credit Prompt Modal */}
      {showCreditPrompt && (
        <div className="modal-overlay">
          <div className="modal-card">
            <button className="close-btn" onClick={() => setShowCreditPrompt(false)}>×</button>
            <div className="modal-icon">⚠️</div>
            <h3>Insufficient Credits</h3>
            <p>You need more credits for this feature.</p>
            <p className="balance">Your balance: {creditBalance} credits</p>
            <div className="modal-actions">
              <button className="modal-cancel-btn" onClick={() => setShowCreditPrompt(false)}>Cancel</button>
              <button className="modal-login-btn" onClick={() => { 
                setShowCreditPrompt(false); 
                window.dispatchEvent(new CustomEvent('open-credit-modal')); 
              }}>
                Buy Credits
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PITCalculator;