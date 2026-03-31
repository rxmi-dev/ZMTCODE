import React, { useState } from 'react';
import api from '../../utils/api';

const PostSignupOffer = ({ onClose, onPurchase, creditBalance }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePurchase = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/api/credits/purchase', {
        credits: 50
      });

      if (response.data.success) {
        onPurchase(response.data.new_balance);
        onClose();
      } else {
        setError(response.data.error || 'Purchase failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="offer-overlay">
      <div className="offer-card">
        <button className="offer-close" onClick={onClose}>✕</button>
        <div className="offer-icon">🎁</div>
        <h2>Get Started with 50 Credits!</h2>
        <p className="offer-subtitle">For just ₦750 – less than a pack of recharge cards</p>
        
        <div className="offer-benefits">
          <div className="benefit-item">
            <span className="benefit-icon">✅</span>
            <span>16 Company Income Tax calculations (3 credits each)</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">✅</span>
            <span>25 Withholding Tax checks (2 credits each)</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">✅</span>
            <span>10 Comprehensive Tax Reports (5 credits each)</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">✅</span>
            <span>No expiration – use anytime</span>
          </div>
        </div>

        {error && <div className="offer-error">⚠️ {error}</div>}

        <div className="offer-pricing">
          <span className="offer-price">₦750</span>
          <span className="offer-credits">for 50 credits</span>
        </div>

        <div className="offer-actions">
          <button 
            className="offer-buy-btn" 
            onClick={handlePurchase}
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Yes, Get 50 Credits'}
          </button>
          <button className="offer-later-btn" onClick={onClose}>
            Maybe Later
          </button>
        </div>

        <p className="offer-note">
          Your current balance: {creditBalance} credits. This offer is only available once.
        </p>
      </div>

      <style>{`
        .offer-overlay {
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
        }
        .offer-card {
          background: #1A202C;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 32px;
          padding: 40px;
          max-width: 500px;
          width: 100%;
          position: relative;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
          animation: slideUp 0.3s ease;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .offer-close {
          position: absolute;
          top: 16px;
          right: 16px;
          background: none;
          border: none;
          color: #A0AEC0;
          font-size: 20px;
          cursor: pointer;
        }
        .offer-icon {
          font-size: 48px;
          text-align: center;
          margin-bottom: 16px;
        }
        h2 {
          text-align: center;
          color: #FFD700;
          margin: 0 0 8px 0;
        }
        .offer-subtitle {
          text-align: center;
          color: #A0AEC0;
          margin-bottom: 24px;
        }
        .offer-benefits {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 24px;
        }
        .benefit-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          color: #CBD5E0;
        }
        .benefit-item:last-child {
          border-bottom: none;
        }
        .benefit-icon {
          font-size: 16px;
        }
        .offer-error {
          background: rgba(178, 34, 34, 0.1);
          border: 1px solid rgba(178, 34, 34, 0.3);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 20px;
          color: #ff6b6b;
          text-align: center;
        }
        .offer-pricing {
          text-align: center;
          margin-bottom: 24px;
        }
        .offer-price {
          font-size: 48px;
          font-weight: 700;
          color: #FFD700;
          display: block;
          line-height: 1;
        }
        .offer-credits {
          color: #A0AEC0;
        }
        .offer-actions {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .offer-buy-btn {
          width: 100%;
          padding: 16px;
          background: linear-gradient(135deg, #0B4F6C, #145C7A);
          border: none;
          border-radius: 40px;
          color: white;
          font-weight: 600;
          font-size: 16px;
          cursor: pointer;
        }
        .offer-buy-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(11, 79, 108, 0.3);
        }
        .offer-later-btn {
          background: none;
          border: none;
          color: #A0AEC0;
          font-size: 14px;
          cursor: pointer;
          padding: 8px;
        }
        .offer-later-btn:hover {
          color: white;
        }
        .offer-note {
          margin-top: 16px;
          text-align: center;
          color: #4A5568;
          font-size: 12px;
        }
        @media (max-width: 480px) {
          .offer-card {
            padding: 32px 20px;
          }
        }
      `}</style>
    </div>
  );
};

export default PostSignupOffer;