import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';

const MonthlyReport = ({ onClose, onPurchase, creditBalance }) => {
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [monthData, setMonthData] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  useEffect(() => {
    fetchMonthData();
  }, [selectedMonth]);

  const fetchMonthData = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/daily/month?month=${selectedMonth}`);
      if (response.data.success) {
        setMonthData(response.data.data);
      }
    } catch (err) {
      setError('Failed to load month data');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (creditBalance < 7) {
      setError('Insufficient credits. You need 7 credits.');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      const response = await api.post('/api/reports/monthly', {
        month: selectedMonth
      });

      if (response.data.success) {
        onPurchase(response.data.new_balance);
        // Open report in new tab
        window.open(response.data.report_url, '_blank');
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const months = [];
  for (let i = 0; i < 12; i++) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const label = date.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' });
    months.push({ value, label });
  }

  return (
    <div className="monthly-report-overlay">
      <div className="monthly-report-card">
        <button className="close-btn" onClick={onClose}>✕</button>
        <h2>Monthly Tax Report</h2>
        <p className="report-subtitle">Generate a comprehensive report of your monthly tax position</p>

        <div className="month-selector">
          <label>Select Month</label>
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="month-select"
          >
            {months.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-spinner"></div>
        ) : monthData ? (
          <div className="report-preview">
            <h3>Preview for {new Date(selectedMonth + '-01').toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}</h3>
            
            <div className="preview-section">
              <h4>Monthly Summary</h4>
              <div className="preview-row">
                <span>Total Sales:</span>
                <span className="preview-value">{formatCurrency(monthData.total_sales)}</span>
              </div>
              <div className="preview-row">
                <span>Total Expenses:</span>
                <span className="preview-value">{formatCurrency(monthData.total_expenses)}</span>
              </div>
              <div className="preview-row profit">
                <span>Profit:</span>
                <span className="preview-value">{formatCurrency(monthData.profit)}</span>
              </div>
              <div className="preview-row">
                <span>Estimated Tax (PIT/CIT):</span>
                <span className="preview-value">{formatCurrency(monthData.estimated_tax)}</span>
              </div>
            </div>

            <div className="preview-section">
              <h4>VAT Summary</h4>
              <div className="preview-row">
                <span>VAT Collected:</span>
                <span className="preview-value">{formatCurrency(monthData.vat_collected)}</span>
              </div>
              <div className="preview-row">
                <span>VAT Paid:</span>
                <span className="preview-value">{formatCurrency(monthData.vat_paid)}</span>
              </div>
              <div className="preview-row vat">
                <span>VAT Payable:</span>
                <span className="preview-value">{formatCurrency(monthData.vat_payable)}</span>
              </div>
            </div>

            <div className="preview-section">
              <h4>WHT Summary</h4>
              <div className="preview-row">
                <span>WHT Deducted from you:</span>
                <span className="preview-value">{formatCurrency(monthData.wht_deducted_from_you)}</span>
              </div>
              <div className="preview-row">
                <span>WHT You Deducted:</span>
                <span className="preview-value">{formatCurrency(monthData.wht_you_deducted)}</span>
              </div>
            </div>

            <div className="tax-due-section">
              <h4>TAX TO PAY THIS MONTH</h4>
              <div className="due-row">
                <span>VAT Payable (due 21st):</span>
                <span className="due-value">{formatCurrency(monthData.vat_payable)}</span>
              </div>
              <div className="due-row">
                <span>WHT to Remit (due 21st):</span>
                <span className="due-value">{formatCurrency(monthData.wht_you_deducted)}</span>
              </div>
              <div className="due-row total">
                <span>TOTAL DUE:</span>
                <span className="due-value total">{formatCurrency(monthData.vat_payable + monthData.wht_you_deducted)}</span>
              </div>
            </div>

            <div className="year-to-date">
              <h4>YEAR-TO-DATE</h4>
              <div className="ytd-row">
                <span>Total Profit (Jan-{new Date().toLocaleDateString('en-NG', { month: 'short' })}):</span>
                <span className="ytd-value">{formatCurrency(monthData.ytd_profit)}</span>
              </div>
              <div className="ytd-row">
                <span>Estimated Annual Tax:</span>
                <span className="ytd-value">{formatCurrency(monthData.estimated_annual_tax)}</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${monthData.progress_percent}%` }}
                ></div>
              </div>
              <div className="progress-label">Progress toward filing: {monthData.progress_percent}%</div>
            </div>

            {error && <div className="error-message">⚠️ {error}</div>}

            <div className="report-actions">
              <button className="secondary-btn" onClick={onClose}>Cancel</button>
              <button 
                className="generate-btn" 
                onClick={handleGenerateReport}
                disabled={generating || creditBalance < 7}
              >
                {generating ? 'Generating...' : `GENERATE FULL REPORT (7 CREDITS)`}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <style>{`
        .monthly-report-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          padding: 20px;
          overflow-y: auto;
        }

        .monthly-report-card {
          background: #1A202C;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 24px;
          padding: 40px;
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          position: relative;
        }

        h2 {
          color: #FFD700;
          margin: 0 0 8px 0;
        }

        .report-subtitle {
          color: #A0AEC0;
          margin-bottom: 24px;
        }

        .month-selector {
          margin-bottom: 24px;
        }

        .month-selector label {
          display: block;
          margin-bottom: 8px;
          color: white;
        }

        .month-select {
          width: 100%;
          padding: 12px;
          background: #2D3748;
          border: 1px solid #4A5568;
          border-radius: 8px;
          color: white;
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid rgba(255, 255, 255, 0.1);
          border-top-color: #4299E1;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 40px auto;
        }

        .report-preview {
          margin-top: 24px;
        }

        .preview-section {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 20px;
        }

        .preview-section h4 {
          color: #4299E1;
          margin: 0 0 16px 0;
        }

        .preview-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .preview-row.profit {
          border-bottom: 2px solid #4299E1;
        }

        .preview-row.vat {
          color: #FF8C00;
        }

        .preview-value {
          font-weight: 600;
        }

        .tax-due-section {
          background: rgba(255, 140, 0, 0.1);
          border: 1px solid rgba(255, 140, 0, 0.3);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 20px;
        }

        .tax-due-section h4 {
          color: #FF8C00;
          margin: 0 0 16px 0;
        }

        .due-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
        }

        .due-row.total {
          border-top: 2px solid #FF8C00;
          margin-top: 8px;
          padding-top: 16px;
        }

        .due-value.total {
          color: #FF8C00;
          font-weight: 700;
          font-size: 18px;
        }

        .year-to-date {
          background: rgba(72, 187, 120, 0.1);
          border: 1px solid rgba(72, 187, 120, 0.3);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 24px;
        }

        .year-to-date h4 {
          color: #48BB78;
          margin: 0 0 16px 0;
        }

        .ytd-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
        }

        .progress-bar {
          height: 8px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
          margin: 16px 0 8px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #48BB78, #FFD700);
          transition: width 0.3s;
        }

        .progress-label {
          color: #A0AEC0;
          font-size: 13px;
          text-align: center;
        }

        .error-message {
          background: rgba(178, 34, 34, 0.1);
          border: 1px solid rgba(178, 34, 34, 0.3);
          border-radius: 8px;
          padding: 12px;
          margin: 20px 0;
          color: #ff6b6b;
        }

        .report-actions {
          display: flex;
          gap: 12px;
          margin-top: 24px;
        }

        .secondary-btn {
          flex: 1;
          padding: 14px;
          background: transparent;
          border: 1px solid #4A5568;
          border-radius: 8px;
          color: white;
          cursor: pointer;
        }

        .generate-btn {
          flex: 2;
          padding: 14px;
          background: linear-gradient(135deg, #0B4F6C, #145C7A);
          border: none;
          border-radius: 8px;
          color: white;
          font-weight: 600;
          cursor: pointer;
        }

        .generate-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default MonthlyReport;