// frontend/src/components/Dashboard/TaxEligibilityCard.jsx
import React from 'react';
import { formatCurrency } from '../../utils/formatters';

const TaxEligibilityCard = ({ eligibility, userType, onCalculate }) => {
  const { isEligible, threshold, currentIncome, taxDue, nextMilestone } = eligibility;

  return (
    <div className={`eligibility-card ${isEligible ? 'eligible' : 'not-eligible'}`}>
      <div className="eligibility-header">
        <h3>Tax Eligibility Status</h3>
        <span className="status-badge">
          {isEligible ? '✓ Tax Eligible' : '⏳ Below Threshold'}
        </span>
      </div>

      <div className="eligibility-content">
        <div className="threshold-info">
          <div className="info-item">
            <span className="label">NTA 2025 Threshold</span>
            <span className="value">{formatCurrency(threshold)}/year</span>
          </div>
          <div className="info-item">
            <span className="label">Your Projected Annual</span>
            <span className="value">{formatCurrency(currentIncome)}</span>
          </div>
        </div>

        <div className="progress-container">
          <div 
            className="progress-bar" 
            style={{ width: `${Math.min(100, (currentIncome / threshold) * 100)}%` }}
          ></div>
          <div className="progress-labels">
            <span>₦0</span>
            <span>{formatCurrency(threshold)}</span>
          </div>
        </div>

        {isEligible ? (
          <div className="eligible-message">
            <p>You have exceeded the tax threshold.</p>
            <p className="tax-due">Estimated tax due: <strong>{formatCurrency(taxDue)}</strong></p>
            <button className="calculate-tax-btn" onClick={onCalculate}>
              Calculate Exact Tax →
            </button>
          </div>
        ) : (
          <div className="not-eligible-message">
            <p>You need {formatCurrency(nextMilestone)} more to reach the tax threshold.</p>
            <p className="tip">Continue tracking your income to see when you become eligible.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaxEligibilityCard;