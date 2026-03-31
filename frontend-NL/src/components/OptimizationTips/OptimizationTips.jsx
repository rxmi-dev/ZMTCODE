// frontend/src/components/OptimizationTips/OptimizationTips.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import './OptimizationTips.css';

const OptimizationTips = ({ creditBalance, setCreditBalance, onClose }) => {
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedTip, setSelectedTip] = useState(null);
  const [implementedTips, setImplementedTips] = useState([]);

  const fetchTips = async () => {
    if (creditBalance < 5) { // Updated from 3 to 5
      setError('You need 5 credits for tax optimization tips');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.get('/api/optimization-tips');
      
      if (response.data.success) {
        setTips(response.data.tips);
        setCreditBalance(response.data.new_balance);
      }
    } catch (err) {
      console.error('Failed to load optimization tips:', err);
      setError(err.response?.data?.error || 'Failed to load optimization tips');
    } finally {
      setLoading(false);
    }
  };

  const markImplemented = (tipIndex) => {
    setImplementedTips([...implementedTips, tipIndex]);
  };

  const getTotalPotentialSavings = () => {
    return tips.reduce((sum, tip) => sum + (tip.potential_savings || 0), 0);
  };

  return (
    <div className="optimization-tips">
      <div className="tips-header">
        <h2>Tax Saving Tips</h2>
        <div className="credit-badge">5 credits</div> {/* Updated from 3 to 5 */}
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      {tips.length === 0 && !loading && (
        <div className="welcome-screen">
          <div className="welcome-icon">💡</div>
          <h3>Get Personalized Tax Tips</h3>
          <p>Our system analyzes your tax situation and finds ways to help you save money.</p>
          <button 
            className="generate-btn"
            onClick={fetchTips}
            disabled={loading || creditBalance < 5} // Updated from 3 to 5
          >
            {loading ? 'Analyzing...' : creditBalance < 5 ? 'Need 5 credits' : 'Get My Tips (5 credits)'}
          </button>
          {creditBalance < 5 && ( // Updated from 3 to 5
            <div className="insufficient-notice">
              You need 5 credits. <button className="buy-link" onClick={() => window.dispatchEvent(new CustomEvent('open-credit-modal'))}>Buy credits</button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Analyzing your tax situation...</p>
        </div>
      )}

      {tips.length > 0 && (
        <>
          <div className="savings-summary">
            <div className="summary-icon">💰</div>
            <div className="summary-text">
              <span className="summary-label">Total Potential Savings</span>
              <span className="summary-amount">{formatCurrency(getTotalPotentialSavings())}</span>
            </div>
          </div>

          <div className="tips-list">
            {tips.map((tip, index) => (
              <div 
                key={index}
                className={`tip-card ${implementedTips.includes(index) ? 'implemented' : ''}`}
                onClick={() => setSelectedTip(selectedTip === index ? null : index)}
              >
                <div className="tip-header">
                  <div className="tip-icon">
                    {tip.type === 'pension' && '🏦'}
                    {tip.type === 'rent_relief' && '🏠'}
                    {tip.type === 'nhis' && '🏥'}
                    {tip.type === 'nhf' && '💧'}
                    {tip.type === 'business_expenses' && '📊'}
                    {tip.type === 'filing' && '📅'}
                  </div>
                  <div className="tip-title">
                    <h4>{tip.title}</h4>
                    <p className="tip-preview">{tip.description.substring(0, 60)}...</p>
                  </div>
                  <div className="tip-savings-badge">
                    {tip.potential_savings > 0 ? (
                      <>
                        <span className="savings-amount">{formatCurrency(tip.potential_savings)}</span>
                        <span className="savings-label">potential savings</span>
                      </>
                    ) : (
                      <span className="savings-label">No cost tip</span>
                    )}
                  </div>
                  <div className="tip-expand">
                    {selectedTip === index ? '▼' : '▶'}
                  </div>
                </div>

                {selectedTip === index && (
                  <div className="tip-details">
                    <p className="tip-description">{tip.description}</p>
                    
                    <div className="tip-actions">
                      {!implementedTips.includes(index) ? (
                        <button 
                          className="implement-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            markImplemented(index);
                          }}
                        >
                          ✓ Mark as Done
                        </button>
                      ) : (
                        <span className="implemented-badge">✅ Implemented</span>
                      )}
                      <button className="tip-action-btn" onClick={() => window.location.href = '/?tab=guidance'}>
                        Learn More
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="tips-footer">
            <p className="disclaimer">
              ⚠️ These are estimates based on your tax information. Consult a tax professional for official advice.
            </p>
            <button 
              className="refresh-btn"
              onClick={fetchTips}
              disabled={loading}
            >
              ↻ Get New Tips (5 credits)
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default OptimizationTips;