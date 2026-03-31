// frontend/src/components/Auth/SavedCalculationViewer.jsx
import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';
import CITReportGenerator from '../Reports/CITReportGenerator';
import ReportGenerator from '../Reports/ReportGenerator';

const SavedCalculationViewer = ({ calculation, user, onClose, onUse, creditBalance, setCreditBalance, setActiveTab: setParentActiveTab }) => {
  const [currentTab, setCurrentTab] = useState('details');
  const [showReportModal, setShowReportModal] = useState(false);

  if (!calculation) {
    return (
      <div className="modal-overlay">
        <div className="modal-card">No calculation data available</div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const formatNumber = (val) => {
    if (!val && val !== 0) return '₦0';
    return formatCurrency(val);
  };

  const formatFieldName = (key) => {
    return key
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase());
  };

  const getResultTypeInfo = () => {
    const result = calculation.result_data || {};
    
    if (calculation.calculator_type === 'pit') {
      if (result.exempt) {
        return {
          icon: '🎉',
          title: 'Tax Exempt',
          message: 'Your income is below the minimum wage threshold.',
          color: '#48BB78',
          bgColor: 'rgba(72, 187, 120, 0.1)'
        };
      }
      
      switch(result.result_type) {
        case 'refund':
          return {
            icon: '💰',
            title: 'Refund Due',
            message: `You overpaid by ${formatNumber(result.refund_amount)}`,
            color: '#48BB78',
            bgColor: 'rgba(72, 187, 120, 0.1)'
          };
        case 'additional':
          return {
            icon: '⚠️',
            title: 'Tax Payable',
            message: `You owe ${formatNumber(result.additional_tax)}`,
            color: '#FF8C00',
            bgColor: 'rgba(255, 140, 0, 0.1)'
          };
        default:
          return {
            icon: '✅',
            title: 'Tax Balanced',
            message: 'No payment or refund needed',
            color: '#4299E1',
            bgColor: 'rgba(66, 153, 225, 0.1)'
          };
      }
    }
    
    if (calculation.calculator_type === 'cit') {
      return {
        icon: result.company_tier === 'small' ? '✅' : '🏢',
        title: result.company_tier === 'small' ? 'Small Company (0% CIT)' : 'Standard Company',
        message: `Total tax payable: ${formatNumber(result.total_tax_payable)}`,
        color: result.company_tier === 'small' ? '#48BB78' : '#FFD700',
        bgColor: result.company_tier === 'small' ? 'rgba(72, 187, 120, 0.1)' : 'rgba(255, 215, 0, 0.1)'
      };
    }
    
    if (calculation.calculator_type === 'daily') {
      return {
        icon: '📝',
        title: 'Daily Entry',
        message: `Profit: ${formatNumber(result.profit)} | Tax: ${formatNumber(result.estimatedTax)}`,
        color: '#FFD700',
        bgColor: 'rgba(255, 215, 0, 0.1)'
      };
    }
    
    return {
      icon: '📊',
      title: 'Calculation Result',
      message: 'View details below',
      color: '#4299E1',
      bgColor: 'rgba(66, 153, 225, 0.1)'
    };
  };

  // ===== FULL DETAILS TAB =====
  const renderFullDetails = () => {
    const result = calculation.result_data || {};
    const input = calculation.input_data || {};
    const resultInfo = getResultTypeInfo();

    // DAILY ENTRY CASE
    if (calculation.calculator_type === 'daily') {
      return (
        <div className="details-container daily-entry">
          <div className="result-banner daily" style={{ background: 'rgba(255, 215, 0, 0.1)', borderColor: '#FFD700' }}>
            <span className="banner-icon">📝</span>
            <div className="banner-content">
              <h3 style={{ color: '#FFD700' }}>Daily Entry Summary</h3>
              <p>{new Date(result.date).toLocaleDateString('en-NG', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}</p>
            </div>
          </div>

          <div className="details-section">
            <h4>💰 Income (Today)</h4>
            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Sales</span>
                <span className="detail-value">{formatNumber(result.totalIncome)}</span>
              </div>
              {input.other_income_source && (
                <div className="detail-item">
                  <span className="detail-label">Other Income</span>
                  <span className="detail-value">{formatNumber(
                    input.other_income_source === 'other' 
                      ? parseFloat(String(input.other_income_custom).replace(/,/g, '')) 
                      : parseFloat(String(input.other_income).replace(/,/g, ''))
                  )}</span>
                </div>
              )}
            </div>
          </div>

          <div className="details-section">
            <h4>💸 Expenses (Today)</h4>
            <div className="details-grid">
              {input.cost_of_goods && (
                <div className="detail-item">
                  <span className="detail-label">Cost of Goods</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.cost_of_goods).replace(/,/g, '')))}</span>
                </div>
              )}
              {input.transport && (
                <div className="detail-item">
                  <span className="detail-label">Transport</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.transport).replace(/,/g, '')))}</span>
                </div>
              )}
              {input.rent && (
                <div className="detail-item">
                  <span className="detail-label">Rent (daily portion)</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.rent).replace(/,/g, '')) / 30)}</span>
                  <small className="note">Monthly: {formatNumber(parseFloat(String(input.rent).replace(/,/g, '')))}</small>
                </div>
              )}
              {input.wages && (
                <div className="detail-item">
                  <span className="detail-label">Wages</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.wages).replace(/,/g, '')))}</span>
                </div>
              )}
              {input.utilities && (
                <div className="detail-item">
                  <span className="detail-label">Utilities</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.utilities).replace(/,/g, '')))}</span>
                </div>
              )}
              {input.ajo && (
                <div className="detail-item">
                  <span className="detail-label">Ajo</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.ajo).replace(/,/g, '')))}</span>
                </div>
              )}
              {input.other_expenses && (
                <div className="detail-item">
                  <span className="detail-label">Other Expenses</span>
                  <span className="detail-value negative">-{formatNumber(parseFloat(String(input.other_expenses).replace(/,/g, '')))}</span>
                </div>
              )}
            </div>
          </div>

          <div className="details-section results">
            <h4>📊 Today's Results</h4>
            <div className="results-grid">
              <div className="result-row">
                <span>Total Income</span>
                <strong>{formatNumber(result.totalIncome)}</strong>
              </div>
              <div className="result-row">
                <span>Total Expenses</span>
                <strong className="expense">{formatNumber(result.totalBusinessExpenses)}</strong>
              </div>
              <div className="result-row profit">
                <span>Profit</span>
                <strong className={result.profit >= 0 ? 'positive' : 'negative'}>
                  {formatNumber(result.profit)}
                </strong>
              </div>
              {result.profit > 0 && (
                <>
                  <div className="result-row tax">
                    <span>Estimated Tax (Daily)</span>
                    <strong>{formatNumber(result.estimatedTax)}</strong>
                  </div>
                  <div className="result-row net">
                    <span>Net Income</span>
                    <strong>{formatNumber(result.netIncome)}</strong>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="projections-section">
            <h4>📈 Annual Projection (if every day like today)</h4>
            <div className="projections-grid">
              <div className="projection-item">
                <span className="projection-label">Monthly Profit</span>
                <span className="projection-value">{formatNumber(result.monthlyProjectedProfit)}</span>
              </div>
              <div className="projection-item">
                <span className="projection-label">Monthly Tax</span>
                <span className="projection-value tax">{formatNumber(result.monthlyProjectedTax)}</span>
              </div>
              <div className="projection-item">
                <span className="projection-label">Yearly Profit</span>
                <span className="projection-value">{formatNumber(result.annualProjectedProfit)}</span>
              </div>
              <div className="projection-item">
                <span className="projection-label">Yearly Tax</span>
                <span className="projection-value tax">{formatNumber(result.annualProjectedTax)}</span>
              </div>
            </div>
          </div>

          <div className="filing-note">
            <span className="note-icon">📌</span>
            <span className="note-text">This daily entry will count toward your annual tax calculation when you run PIT/CIT.</span>
          </div>
        </div>
      );
    }

    // PIT CALCULATION CASE
    if (calculation.calculator_type === 'pit') {
      if (result.exempt) {
        return (
          <div className="details-container exempt">
            <div className="exempt-banner">
              <span className="exempt-icon">🎉</span>
              <div className="exempt-text">
                <h3>Tax Exempt</h3>
                <p>Your income is below the minimum wage threshold of ₦840,000</p>
              </div>
            </div>
            
            <div className="income-summary">
              <div className="summary-card">
                <span className="label">Your Income</span>
                <span className="value">{formatNumber(result.total_income)}</span>
              </div>
              <div className="summary-card">
                <span className="label">Minimum Wage</span>
                <span className="value">{formatNumber(result.minimum_wage)}</span>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="details-container">
          <div className="details-section">
            <h4>💰 Income Breakdown</h4>
            <div className="details-grid">
              {input.employment_salary && (
                <div className="detail-item">
                  <span className="detail-label">Employment Salary</span>
                  <span className="detail-value">{formatNumber(input.employment_salary)}</span>
                </div>
              )}
              {input.employment_basic && (
                <div className="detail-item">
                  <span className="detail-label">Basic Salary</span>
                  <span className="detail-value">{formatNumber(input.employment_basic)}</span>
                </div>
              )}
              {input.employment_housing && (
                <div className="detail-item">
                  <span className="detail-label">Housing Allowance</span>
                  <span className="detail-value">{formatNumber(input.employment_housing)}</span>
                </div>
              )}
              {input.employment_transport && (
                <div className="detail-item">
                  <span className="detail-label">Transport Allowance</span>
                  <span className="detail-value">{formatNumber(input.employment_transport)}</span>
                </div>
              )}
              {input.employment_bonus && (
                <div className="detail-item">
                  <span className="detail-label">13th Month Bonus</span>
                  <span className="detail-value">{formatNumber(input.employment_bonus)}</span>
                </div>
              )}
              {input.business_profit && (
                <div className="detail-item">
                  <span className="detail-label">Business Profit</span>
                  <span className="detail-value">{formatNumber(input.business_profit)}</span>
                </div>
              )}
              {input.pension_income && (
                <div className="detail-item">
                  <span className="detail-label">Pension Income</span>
                  <span className="detail-value">{formatNumber(input.pension_income)}</span>
                </div>
              )}
              {input.rental_income && (
                <div className="detail-item">
                  <span className="detail-label">Rental Income</span>
                  <span className="detail-value">{formatNumber(input.rental_income)}</span>
                </div>
              )}
              {input.dividend_income && (
                <div className="detail-item">
                  <span className="detail-label">Dividend Income</span>
                  <span className="detail-value">{formatNumber(input.dividend_income)}</span>
                </div>
              )}
              {input.interest_income && (
                <div className="detail-item">
                  <span className="detail-label">Interest Income</span>
                  <span className="detail-value">{formatNumber(input.interest_income)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="details-section">
            <h4>🧾 Deductions Claimed</h4>
            <div className="details-grid">
              {input.pension_rsa && (
                <div className="detail-item">
                  <span className="detail-label">RSA Pension</span>
                  <span className="detail-value success">{formatNumber(input.pension_rsa)}</span>
                </div>
              )}
              {input.nhis && (
                <div className="detail-item">
                  <span className="detail-label">NHIS</span>
                  <span className="detail-value success">{formatNumber(input.nhis)}</span>
                </div>
              )}
              {input.nhf && (
                <div className="detail-item">
                  <span className="detail-label">NHF</span>
                  <span className="detail-value success">{formatNumber(input.nhf)}</span>
                </div>
              )}
              {input.rent_paid && (
                <div className="detail-item">
                  <span className="detail-label">Rent Paid</span>
                  <span className="detail-value success">{formatNumber(input.rent_paid)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="details-section results">
            <h4>📊 Tax Calculation Results</h4>
            <div className="results-grid">
              <div className="result-row">
                <span>Total Income</span>
                <strong>{formatNumber(result.total_income)}</strong>
              </div>
              <div className="result-row">
                <span>Total Deductions</span>
                <strong className="success">- {formatNumber(result.total_deductions)}</strong>
              </div>
              <div className="result-row highlight">
                <span>Taxable Income</span>
                <strong>{formatNumber(result.chargeable_income)}</strong>
              </div>
              <div className="result-row">
                <span>Tax Payable</span>
                <strong>{formatNumber(result.tax_payable)}</strong>
              </div>
              {result.paye_deducted > 0 && (
                <div className="result-row">
                  <span>PAYE Already Paid</span>
                  <strong>{formatNumber(result.paye_deducted)}</strong>
                </div>
              )}
              <div className="result-row total">
                <span>Final Result</span>
                <strong className={result.result_type === 'refund' ? 'refund' : result.result_type === 'additional' ? 'additional' : 'balanced'}>
                  {result.result_type === 'refund' ? `REFUND: ${formatNumber(result.refund_amount)}` :
                   result.result_type === 'additional' ? `TAX DUE: ${formatNumber(result.additional_tax)}` :
                   'BALANCED'}
                </strong>
              </div>
              <div className="result-row">
                <span>Effective Tax Rate</span>
                <strong>{result.effective_rate || 0}%</strong>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // CIT CALCULATION CASE
    if (calculation.calculator_type === 'cit') {
      return (
        <div className="details-container">
          <div className="details-section">
            <h4>🏢 Company Information</h4>
            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Business Name</span>
                <span className="detail-value">{input.business_name || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Business Type</span>
                <span className="detail-value">{input.business_type || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Annual Turnover</span>
                <span className="detail-value">{formatNumber(input.turnover)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Total Assets</span>
                <span className="detail-value">{formatNumber(input.total_assets)}</span>
              </div>
            </div>
          </div>

          <div className="details-section results">
            <h4>📊 Tax Calculation</h4>
            <div className="results-grid">
              <div className="result-row">
                <span>Company Classification</span>
                <strong className={result.company_tier === 'small' ? 'success' : ''}>
                  {result.company_tier === 'small' ? 'Small Company (0% CIT)' : 'Large Company'}
                </strong>
              </div>
              <div className="result-row">
                <span>Profit Before Tax</span>
                <strong>{formatNumber(result.pbt)}</strong>
              </div>
              <div className="result-row">
                <span>Capital Allowances</span>
                <strong className="success">{formatNumber(result.capital_allowances)}</strong>
              </div>
              <div className="result-row">
                <span>Assessable Profit</span>
                <strong>{formatNumber(result.assessable_profit)}</strong>
              </div>
              {result.cit > 0 && (
                <div className="result-row">
                  <span>CIT ({result.cit_rate}%)</span>
                  <strong>{formatNumber(result.cit)}</strong>
                </div>
              )}
              {result.levy > 0 && (
                <div className="result-row">
                  <span>Development Levy</span>
                  <strong>{formatNumber(result.levy)}</strong>
                </div>
              )}
              <div className="result-row total">
                <span>TOTAL TAX PAYABLE</span>
                <strong className="total-amount">{formatNumber(result.total_tax_payable)}</strong>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // VAT, WHT, Rent relief cases
    return <pre className="json-viewer">{JSON.stringify(calculation, null, 2)}</pre>;
  };

  // ===== WHAT YOU ENTERED TAB =====
  const renderInputs = () => {
    const input = calculation.input_data || {};
    const entries = Object.entries(input).filter(([_, value]) => 
      value && value !== '0' && value !== '' && value !== 0
    );

    if (entries.length === 0) {
      return (
        <div className="empty-state">
          <p>No input data available for this calculation.</p>
        </div>
      );
    }

    return (
      <div className="inputs-container">
        <h4>📝 Information You Provided</h4>
        <div className="inputs-grid">
          {entries.map(([key, value]) => (
            <div key={key} className="input-card">
              <span className="input-label">{formatFieldName(key)}</span>
              <span className="input-value">
                {typeof value === 'number' || !isNaN(parseFloat(String(value).replace(/,/g, ''))) 
                  ? formatNumber(value) 
                  : value}
              </span>
            </div>
          ))}
        </div>
        <p className="inputs-note">These are the details you provided when saving this calculation.</p>
      </div>
    );
  };

  // ===== NEXT STEPS TAB =====
  const renderNextSteps = () => {
    const result = calculation.result_data || {};
    const type = calculation.calculator_type;

    const handleGoToGuidance = () => {
      if (setParentActiveTab) {
        setParentActiveTab('guidance');
        onClose();
      } else {
        window.location.href = '/?tab=guidance';
      }
    };

    const handleGoToWhatIf = () => {
      if (setParentActiveTab) {
        setParentActiveTab(type);
        onClose();
        setTimeout(() => {
          if (window.restoreWhatIf) {
            window.restoreWhatIf(calculation.input_data);
          }
        }, 500);
      }
    };

    const handleGoToDaily = () => {
      if (setParentActiveTab) {
        setParentActiveTab('account');
        onClose();
        setTimeout(() => {
          document.dispatchEvent(new CustomEvent('open-daily-modal'));
        }, 500);
      }
    };

    return (
      <div className="next-steps-container">
        <h4>📋 Recommended Next Steps</h4>
        
        <div className="steps-grid">
          {/* Step 1: Take Action */}
          <div className="step-card primary">
            <div className="step-header">
              <span className="step-number">1</span>
              <h5>Take Action</h5>
            </div>
            <div className="step-content">
              {type === 'pit' && result.result_type === 'refund' && (
                <>
                  <p className="step-description">
                    You're due a refund of <strong className="refund-text">{formatNumber(result.refund_amount)}</strong>
                  </p>
                  <button className="step-action-btn guidance" onClick={handleGoToGuidance}>
                    View Refund Process →
                  </button>
                </>
              )}
              {type === 'pit' && result.result_type === 'additional' && (
                <>
                  <p className="step-description">
                    You need to pay <strong className="additional-text">{formatNumber(result.additional_tax)}</strong>
                  </p>
                  <button className="step-action-btn guidance" onClick={handleGoToGuidance}>
                    Learn How to Pay →
                  </button>
                </>
              )}
              {type === 'pit' && result.result_type === 'balanced' && (
                <p className="step-description">Your tax is perfectly balanced. No action needed.</p>
              )}
              {type === 'cit' && (
                <p className="step-description">
                  Your company tax liability is <strong>{formatNumber(result.total_tax_payable)}</strong>
                </p>
              )}
              {type === 'daily' && (
                <>
                  <p className="step-description">
                    Today's profit: <strong className={result.profit >= 0 ? 'positive' : 'negative'}>
                      {formatNumber(result.profit)}
                    </strong>
                  </p>
                  <p className="step-description">
                    Estimated tax: <strong className="tax">{formatNumber(result.estimatedTax)}</strong>
                  </p>
                  <button className="step-action-btn daily" onClick={handleGoToDaily}>
                    Add Another Day →
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Step 2: Use Calculation */}
          <div className="step-card">
            <div className="step-header">
              <span className="step-number">2</span>
              <h5>Use This Calculation</h5>
            </div>
            <div className="step-content">
              <p className="step-description">Load these numbers into the calculator</p>
              <button className="step-action-btn use" onClick={onUse}>
                🔄 Load into Calculator
              </button>
            </div>
          </div>

          {/* Step 3: Compare Scenarios */}
          <div className="step-card">
            <div className="step-header">
              <span className="step-number">3</span>
              <h5>Compare Scenarios</h5>
            </div>
            <div className="step-content">
              <p className="step-description">See how changes affect your tax</p>
              <button 
                className="step-action-btn compare" 
                onClick={handleGoToWhatIf}
                disabled={creditBalance < 4}
              >
                {creditBalance < 4 ? '⚠️ Need 4 credits' : '🔄 Compare Scenarios'}
              </button>
            </div>
          </div>

          {/* Step 4: Download Report */}
          <div className="step-card">
            <div className="step-header">
              <span className="step-number">4</span>
              <h5>Get Official Report</h5>
            </div>
            <div className="step-content">
              <p className="step-description">Generate NRS-compatible filing form</p>
              <button 
                className="step-action-btn report" 
                onClick={() => setShowReportModal(true)}
                disabled={creditBalance < 5}
              >
                {creditBalance < 5 ? '⚠️ Need 5 credits' : '📥 Download Report'}
              </button>
            </div>
          </div>
        </div>

        {/* Document Reminder */}
        <div className="documents-reminder">
          <h5>📎 Keep These Documents Safe</h5>
          <div className="documents-list">
            {type === 'daily' ? (
              <>
                <span className="document-tag">Daily Sales Records</span>
                <span className="document-tag">Expense Receipts</span>
                <span className="document-tag">Transport Receipts</span>
                <span className="document-tag">Rent Receipts</span>
              </>
            ) : (
              <>
                <span className="document-tag">Payslips</span>
                <span className="document-tag">Rent Receipts</span>
                <span className="document-tag">Pension Statements</span>
                <span className="document-tag">NHIS Receipts</span>
                <span className="document-tag">WHT Certificates</span>
              </>
            )}
          </div>
          <p className="reminder-note">NTA 2025 requires you to keep records for 6 years</p>
        </div>
      </div>
    );
  };

  const resultInfo = getResultTypeInfo();

  return (
    <div className="modal-overlay">
      <div className="viewer-modal">
        {/* Header */}
        <div className="viewer-header">
          <div className="viewer-title">
            <div className="title-icon" style={{ background: resultInfo.bgColor, color: resultInfo.color }}>
              {resultInfo.icon}
            </div>
            <div>
              <h2>
                {calculation.calculator_type === 'daily' ? 'Daily Entry' : 
                 calculation.calculator_type?.toUpperCase() || 'Unknown'} 
                {calculation.calculator_type === 'daily' ? '' : ' Calculation'}
              </h2>
              <p className="viewer-date">Saved on {formatDate(calculation.created_at)}</p>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Result Banner */}
        <div className="result-banner" style={{ background: resultInfo.bgColor, borderColor: resultInfo.color }}>
          <span className="banner-icon">{resultInfo.icon}</span>
          <div className="banner-content">
            <h3 style={{ color: resultInfo.color }}>{resultInfo.title}</h3>
            <p>{resultInfo.message}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="viewer-tabs">
          <button 
            className={`tab-btn ${currentTab === 'details' ? 'active' : ''}`}
            onClick={() => setCurrentTab('details')}
          >
            📊 Full Details
          </button>
          <button 
            className={`tab-btn ${currentTab === 'inputs' ? 'active' : ''}`}
            onClick={() => setCurrentTab('inputs')}
          >
            📝 What You Entered
          </button>
          <button 
            className={`tab-btn ${currentTab === 'next' ? 'active' : ''}`}
            onClick={() => setCurrentTab('next')}
          >
            📋 Next Steps
          </button>
        </div>

        {/* Content */}
        <div className="viewer-content">
          {currentTab === 'details' && renderFullDetails()}
          {currentTab === 'inputs' && renderInputs()}
          {currentTab === 'next' && renderNextSteps()}
        </div>

        {/* Actions */}
        <div className="viewer-actions">
          <button className="secondary-btn" onClick={onClose}>Close</button>
          <button className="primary-btn" onClick={onUse}>🔄 Use This Calculation</button>
          <button 
            className="report-btn" 
            onClick={() => setShowReportModal(true)}
            disabled={creditBalance < 5}
          >
            {creditBalance < 5 ? '⚠️ Need 5 credits' : '📥 Download Report (5 credits)'}
          </button>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        calculation.calculator_type === 'cit' ? (
          <CITReportGenerator
            calculation={{ input: calculation.input_data, result: calculation.result_data }}
            user={user}
            onClose={() => setShowReportModal(false)}
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
          />
        ) : (
          <ReportGenerator
            calculation={{ input: calculation.input_data, result: calculation.result_data }}
            type={calculation.calculator_type}
            user={user}
            onClose={() => setShowReportModal(false)}
            creditBalance={creditBalance}
            setCreditBalance={setCreditBalance}
          />
        )
      )}
    </div>
  );
};

export default SavedCalculationViewer;