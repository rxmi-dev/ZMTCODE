// frontend/src/components/ExportExcel/ExportExcel.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import './ExportExcel.css'; // Add this import

const ExportExcel = ({ creditBalance, setCreditBalance, onClose }) => {
  const [calculations, setCalculations] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    fetchCalculations();
  }, []);

  const fetchCalculations = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/calculations');
      if (response.data.success) {
        setCalculations(response.data.calculations);
      }
    } catch (err) {
      setError('Failed to load calculations');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedIds([]);
    } else {
      setSelectedIds(calculations.map(c => c.id));
    }
    setSelectAll(!selectAll);
  };

  const handleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
      setSelectAll(false);
    } else {
      setSelectedIds([...selectedIds, id]);
      if (selectedIds.length + 1 === calculations.length) {
        setSelectAll(true);
      }
    }
  };

  const handleExport = async () => {
    if (selectedIds.length === 0) {
      setError('Please select at least one calculation');
      return;
    }

    if (creditBalance < 4) { // Updated from 2 to 4
      setError('Need 4 credits for export');
      return;
    }

    setExporting(true);
    setError('');

    try {
      const response = await api.post('/api/export/excel', {
        calculation_ids: selectedIds
      }, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tax_calculations_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      setCreditBalance(prev => prev - 4); // Updated from 2 to 4

      setSelectedIds([]);
      setSelectAll(false);
    } catch (err) {
      setError('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const getCalculationSummary = (calc) => {
    if (calc.calculator_type === 'pit') {
      return {
        amount: calc.result_data?.tax_payable,
        income: calc.result_data?.total_income,
        type: 'PIT'
      };
    } else if (calc.calculator_type === 'cit') {
      return {
        amount: calc.result_data?.total_tax_payable,
        income: calc.result_data?.assessable_profit,
        type: 'CIT'
      };
    } else if (calc.calculator_type === 'vat') {
      return {
        amount: calc.result_data?.vat,
        income: calc.result_data?.net,
        type: 'VAT'
      };
    } else if (calc.calculator_type === 'wht') {
      return {
        amount: calc.result_data?.rate,
        income: null,
        type: 'WHT'
      };
    } else if (calc.calculator_type === 'rent') {
      return {
        amount: calc.result_data?.actual_relief,
        income: calc.result_data?.rent,
        type: 'Rent'
      };
    } else if (calc.calculator_type === 'daily') {
      return {
        amount: calc.result_data?.profit,
        income: calc.result_data?.totalIncome,
        type: 'Daily'
      };
    }
    return { amount: 0, income: 0, type: 'Unknown' };
  };

  return (
    <div className="export-excel">
      <div className="export-header">
        <h2>Export to Excel</h2>
        <div className="credit-badge">4 credits</div> {/* Updated from 2 to 4 */}
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      <div className="export-container">
        <div className="selection-bar">
          <div className="selection-info">
            <span className="selected-count">{selectedIds.length} selected</span>
            <span className="total-count">of {calculations.length} calculations</span>
          </div>
          <button className="select-all-btn" onClick={handleSelectAll}>
            {selectAll ? 'Deselect All' : 'Select All'}
          </button>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading calculations...</p>
          </div>
        ) : calculations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📊</div>
            <h3>No calculations to export</h3>
            <p>Save some calculations first, then export them here.</p>
          </div>
        ) : (
          <div className="calculations-list">
            <table className="calculations-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Income/Amount</th>
                  <th>Tax/Result</th>
                  <th>Year</th>
                </tr>
              </thead>
              <tbody>
                {calculations.map(calc => {
                  const summary = getCalculationSummary(calc);
                  return (
                    <tr key={calc.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(calc.id)}
                          onChange={() => handleSelect(calc.id)}
                        />
                      </td>
                      <td>{new Date(calc.created_at).toLocaleDateString()}</td>
                      <td>
                        <span className={`type-badge type-${calc.calculator_type}`}>
                          {summary.type}
                        </span>
                      </td>
                      <td>{summary.income ? formatCurrency(summary.income) : '-'}</td>
                      <td className="amount-cell">{summary.amount ? formatCurrency(summary.amount) : '-'}</td>
                      <td>{calc.tax_year || '2026'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="export-footer">
          <div className="export-summary">
            <div className="summary-item">
              <span className="summary-label">Selected:</span>
              <span className="summary-value">{selectedIds.length} calculations</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Credit cost:</span>
              <span className="summary-value">4 credits</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Your balance:</span>
              <span className={`summary-value ${creditBalance < 4 ? 'insufficient' : 'sufficient'}`}>
                {creditBalance} credits
              </span>
            </div>
          </div>

          <button
            className="export-btn"
            onClick={handleExport}
            disabled={exporting || selectedIds.length === 0 || creditBalance < 4}
          >
            {exporting ? (
              <>
                <span className="spinner"></span>
                Exporting...
              </>
            ) : creditBalance < 4 ? (
              'Need 4 credits'
            ) : (
              'Export to Excel (4 credits)'
            )}
          </button>
        </div>

        <div className="export-info">
          <h4>📋 What's included in the Excel file:</h4>
          <ul>
            <li><strong>Summary Sheet:</strong> Overview of all selected calculations</li>
            <li><strong>Individual Sheets:</strong> Detailed input and results for each calculation</li>
            <li><strong>Formatted Numbers:</strong> Proper currency formatting</li>
            <li><strong>Timestamps:</strong> When each calculation was created</li>
            <li><strong>Tax Year:</strong> Year of calculation</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ExportExcel;