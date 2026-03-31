// frontend/src/components/DailyTracker/EndOfDaySummary.jsx
import React, { useState } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';

const EndOfDaySummary = ({ onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    sales: '',
    other_income: '',
    cost_of_goods: '',
    transport: '',
    rent: '',
    wages: '',
    utilities: '',
    ajo: '',
    other_expenses: '',
    personal_expenses: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Pidgin English interface for Mama Nkechi
  const handleChange = (e) => {
    const { name, value } = e.target;
    // Allow only numbers
    const numericValue = value.replace(/[^\d]/g, '');
    setFormData(prev => ({ ...prev, [name]: numericValue }));
  };

  const calculateTotals = () => {
    const sales = parseFloat(formData.sales) || 0;
    const otherIncome = parseFloat(formData.other_income) || 0;
    const costOfGoods = parseFloat(formData.cost_of_goods) || 0;
    const transport = parseFloat(formData.transport) || 0;
    const rent = parseFloat(formData.rent) || 0;
    const wages = parseFloat(formData.wages) || 0;
    const utilities = parseFloat(formData.utilities) || 0;
    const ajo = parseFloat(formData.ajo) || 0;
    const otherExpenses = parseFloat(formData.other_expenses) || 0;

    const totalIncome = sales + otherIncome;
    const totalBusinessExpenses = costOfGoods + transport + rent + wages + utilities + ajo + otherExpenses;
    const profit = totalIncome - totalBusinessExpenses;
    const estimatedTax = profit * 0.075; // Rough estimate

    return {
      totalIncome,
      totalBusinessExpenses,
      profit,
      estimatedTax
    };
  };

  const totals = calculateTotals();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const response = await api.post('/api/daily/summary', {
        date: new Date().toISOString().split('T')[0],
        ...formData,
        ...totals
      });

      if (response.data.success) {
        onSave?.(response.data);
      } else {
        setError(response.data.error || 'Fail to save');
      }
    } catch (err) {
      setError('Network error. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="eod-overlay">
      <div className="eod-card">
        <button className="eod-close" onClick={onCancel}>✕</button>
        <h2>💰 End of Day Summary</h2>
        <p className="eod-date">{new Date().toLocaleDateString('en-NG', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>

        <form onSubmit={handleSubmit}>
          {/* Income Section - Simple for Mama Nkechi */}
          <div className="form-section">
            <h3>💰 Money wey enter today</h3>
            <div className="form-group">
              <label>Sales (goods wey you sell)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="sales"
                  value={formData.sales}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
              <small>Total money customers pay you</small>
            </div>
            <div className="form-group">
              <label>Other money wey enter</label>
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
              <small>Like money wey person borrow pay back</small>
            </div>
          </div>

          {/* Expenses Section - What you spend */}
          <div className="form-section">
            <h3>💸 Money wey leave hand today</h3>
            <div className="form-group">
              <label>Cost of goods (what you buy to sell)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="cost_of_goods"
                  value={formData.cost_of_goods}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Transport / Fuel</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="transport"
                  value={formData.transport}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Rent (shop or house)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="rent"
                  value={formData.rent}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
              <small>If you pay monthly, divide by 30</small>
            </div>
            <div className="form-group">
              <label>Wages (money for your workers)</label>
              <div className="input-wrapper">
                <span className="currency">₦</span>
                <input
                  type="text"
                  name="wages"
                  value={formData.wages}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Utilities (light, water)</label>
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
            </div>
            <div className="form-group">
              <label>Ajo / Thrift</label>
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
            </div>
            <div className="form-group">
              <label>Other business expenses</label>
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
          </div>

          {error && <div className="error-message">⚠️ {error}</div>}

          {/* Instant feedback - What Mama Nkechi sees */}
          <div className="totals-preview">
            <h3>Today's Summary</h3>
            <div className="total-row">
              <span>Total money wey enter:</span>
              <span className="total-value">{formatCurrency(totals.totalIncome)}</span>
            </div>
            <div className="total-row">
              <span>Total money wey leave:</span>
              <span className="total-value">{formatCurrency(totals.totalBusinessExpenses)}</span>
            </div>
            <div className="total-row profit">
              <span>Your profit today:</span>
              <span className="total-value">{formatCurrency(totals.profit)}</span>
            </div>
            <div className="total-row tax">
              <span>Tax wey you go pay (approx):</span>
              <span className="total-value">{formatCurrency(totals.estimatedTax)}</span>
            </div>
            {totals.profit > 0 && (
              <div className="savings-tip">
                💡 If you save {formatCurrency(totals.estimatedTax)} every month, you go ready for tax time!
              </div>
            )}
          </div>

          <div className="action-buttons">
            <button type="button" className="cancel-btn" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="save-btn" disabled={saving}>
              {saving ? 'Saving...' : '✅ Save Today\'s Summary'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EndOfDaySummary;