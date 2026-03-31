// frontend/src/components/MultiYearTracking/MultiYearTracking.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import './MultiYearTracking.css';

const MultiYearTracking = ({ creditBalance, setCreditBalance, onClose }) => {
  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);
  const [yearData, setYearData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingYear, setLoadingYear] = useState(false);
  const [error, setError] = useState('');
  const [unlockedYears, setUnlockedYears] = useState([]);

  useEffect(() => {
    fetchYears();
  }, []);

  const fetchYears = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/tax-years');
      if (response.data.success) {
        setYears(response.data.years);
      }
    } catch (err) {
      setError('Failed to load tax years');
    } finally {
      setLoading(false);
    }
  };

  const handleYearClick = async (year) => {
    if (unlockedYears.includes(year)) {
      fetchYearData(year);
    } else {
      if (creditBalance < 7) { // Updated from 5 to 7
        setError('Need 7 credits to unlock this year');
        return;
      }
      unlockYear(year);
    }
  };

  const unlockYear = async (year) => {
    setLoadingYear(true);
    setError('');

    try {
      const response = await api.post('/api/tax-years/unlock', { year });
      
      if (response.data.success) {
        setCreditBalance(response.data.new_balance);
        setUnlockedYears([...unlockedYears, year]);
        fetchYearData(year);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to unlock year');
    } finally {
      setLoadingYear(false);
    }
  };

  const fetchYearData = async (year) => {
    setLoadingYear(true);
    try {
      const response = await api.get(`/api/tax-years/${year}`);
      if (response.data.success) {
        setYearData(response.data);
        setSelectedYear(year);
      }
    } catch (err) {
      setError('Failed to load year data');
    } finally {
      setLoadingYear(false);
    }
  };

  const getYearlyChange = (currentYear, previousYear) => {
    const current = years.find(y => y.year === currentYear);
    const previous = years.find(y => y.year === previousYear);
    
    if (!current || !previous) return null;
    
    const incomeChange = ((current.total_income - previous.total_income) / previous.total_income) * 100;
    const taxChange = ((current.total_tax_paid - previous.total_tax_paid) / previous.total_tax_paid) * 100;
    
    return { incomeChange, taxChange };
  };

  return (
    <div className="multi-year-tracking">
      <div className="tracking-header">
        <h2>Multi-Year Tax Tracking</h2>
        <div className="credit-badge">7 credits per year</div> {/* Updated from 5 to 7 */}
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="loading">Loading years...</div>
      ) : years.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3>No tax years yet</h3>
          <p>Save calculations across different years to see your tax history here.</p>
        </div>
      ) : (
        <>
          {/* Year Summary Cards */}
          <div className="years-grid">
            {years.map((year, index) => {
              const isUnlocked = unlockedYears.includes(year.year);
              const change = index > 0 ? getYearlyChange(year.year, years[index-1].year) : null;
              
              return (
                <div 
                  key={year.year}
                  className={`year-card ${selectedYear === year.year ? 'selected' : ''} ${isUnlocked ? 'unlocked' : 'locked'}`}
                  onClick={() => handleYearClick(year.year)}
                >
                  <div className="year-header">
                    <h3>{year.year}</h3>
                    {!isUnlocked && <span className="lock-badge">🔒</span>}
                  </div>
                  
                  {isUnlocked ? (
                    <>
                      <div className="year-stat">
                        <span className="stat-label">Income</span>
                        <span className="stat-value">{formatCurrency(year.total_income)}</span>
                      </div>
                      <div className="year-stat">
                        <span className="stat-label">Tax Paid</span>
                        <span className="stat-value">{formatCurrency(year.total_tax_paid)}</span>
                      </div>
                      <div className="year-stat">
                        <span className="stat-label">Effective Rate</span>
                        <span className="stat-value">{year.effective_rate.toFixed(1)}%</span>
                      </div>
                      
                      {change && (
                        <div className="year-change">
                          {change.incomeChange > 0 ? (
                            <span className="positive">▲ Income +{change.incomeChange.toFixed(1)}%</span>
                          ) : (
                            <span className="negative">▼ Income {change.incomeChange.toFixed(1)}%</span>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="lock-message">
                      <p>Click to unlock (7 credits)</p>
                      <button className="unlock-btn">Unlock →</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Detailed Year View */}
          {selectedYear && yearData && (
            <div className="year-details">
              <h3>{selectedYear} - Detailed Breakdown</h3>
              
              {loadingYear ? (
                <div className="loading">Loading details...</div>
              ) : (
                <>
                  <div className="summary-stats">
                    <div className="stat-card">
                      <div className="stat-title">Total Income</div>
                      <div className="stat-big">{formatCurrency(yearData.calculations.reduce((sum, c) => sum + (c.result_data?.total_income || 0), 0))}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-title">Total Tax</div>
                      <div className="stat-big">{formatCurrency(yearData.calculations.reduce((sum, c) => sum + (c.result_data?.tax_payable || c.result_data?.total_tax_payable || 0), 0))}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-title">Calculations</div>
                      <div className="stat-big">{yearData.calculations.length}</div>
                    </div>
                  </div>

                  <div className="calculations-list">
                    <h4>All Calculations from {selectedYear}</h4>
                    <table className="calculations-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Income</th>
                          <th>Tax</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {yearData.calculations.map(calc => (
                          <tr key={calc.id}>
                            <td>{new Date(calc.created_at).toLocaleDateString()}</td>
                            <td>
                              <span className={`type-badge type-${calc.calculator_type}`}>
                                {calc.calculator_type.toUpperCase()}
                              </span>
                            </td>
                            <td>{formatCurrency(calc.result_data?.total_income || calc.result_data?.assessable_profit || 0)}</td>
                            <td>{formatCurrency(calc.result_data?.tax_payable || calc.result_data?.total_tax_payable || 0)}</td>
                            <td>
                              <button className="view-btn" onClick={() => window.open(`/?tab=${calc.calculator_type}&restore=${calc.id}`, '_blank')}>
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Trend Chart Placeholder */}
                  <div className="trend-section">
                    <h4>Year-over-Year Trend</h4>
                    <div className="trend-chart">
                      <div className="chart-placeholder">
                        <div className="trend-bars">
                          {years.map((y, i) => (
                            <div key={y.year} className="trend-bar-group">
                              <div 
                                className="trend-bar income-bar" 
                                style={{ height: `${(y.total_income / Math.max(...years.map(y => y.total_income))) * 150}px` }}
                                title={`Income: ${formatCurrency(y.total_income)}`}
                              ></div>
                              <div 
                                className="trend-bar tax-bar" 
                                style={{ height: `${(y.total_tax_paid / Math.max(...years.map(y => y.total_income))) * 150}px` }}
                                title={`Tax: ${formatCurrency(y.total_tax_paid)}`}
                              ></div>
                              <div className="trend-year-label">{y.year}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MultiYearTracking;