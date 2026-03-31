// frontend/src/components/CreditPurchase/CreditPurchaseModal.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { initializePayment, verifyPayment, creditPacks, formatPrice } from '../../utils/payment';
import { useAuth } from '../../hooks/useAuth';

const CreditPurchaseModal = ({ isOpen, onClose, onPurchase, requiredCredits = 1 }) => {
  const { refreshBalance } = useAuth();
  
  const [selectedPack, setSelectedPack] = useState('50');
  const [selectedGateway, setSelectedGateway] = useState('paystack');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentStep, setPaymentStep] = useState('select'); // select, processing, success
  const [paymentReference, setPaymentReference] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Check for payment callback on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const reference = urlParams.get('reference');
    const status = urlParams.get('status');
    
    if (reference && status === 'success' && isOpen) {
      handleVerification(reference);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const creditPacksList = [
    { credits: 50, price: 750, popular: true, pricePerCredit: 15, description: "Perfect for daily trackers - lasts 1-2 months" },
    { credits: 150, price: 2000, popular: false, pricePerCredit: 13.33, description: "Great for business owners - lasts 3-4 months" },
    { credits: 500, price: 6000, popular: false, pricePerCredit: 12, description: "Best value - lasts 6+ months" },
    { credits: 1000, price: 10000, popular: false, pricePerCredit: 10, description: "For power users - lasts a year+" }
  ];

  const gateways = [
    { id: 'paystack', name: 'Paystack', icon: '💳', description: 'Cards, Bank Transfer, USSD' },
    { id: 'flutterwave', name: 'Flutterwave', icon: '🌊', description: 'Cards, Bank, Mobile Money' }
  ];

  const handlePurchase = async () => {
    setLoading(true);
    setError('');
    setPaymentStep('processing');

    const pack = creditPacksList.find(p => p.credits === parseInt(selectedPack));

    try {
      const result = await initializePayment(
        pack.credits,
        selectedGateway,
        window.location.origin + '/payment/callback'
      );

      if (result.success) {
        setPaymentReference(result.reference);
        
        // Store reference in session storage to check on return
        sessionStorage.setItem('pending_payment', JSON.stringify({
          reference: result.reference,
          credits: pack.credits,
          timestamp: Date.now()
        }));

        // Redirect to payment gateway
        window.location.href = result.authorizationUrl;
      } else {
        setError(result.error || 'Payment initialization failed');
        setPaymentStep('select');
      }
    } catch (err) {
      console.error('Purchase error:', err);
      setError(err.message || 'An unexpected error occurred');
      setPaymentStep('select');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (reference) => {
    setVerifying(true);
    setError('');

    try {
      const result = await verifyPayment(reference);

      if (result.success) {
        // Clear pending payment
        sessionStorage.removeItem('pending_payment');

        // Refresh user's credit balance
        await refreshBalance();

        setPaymentStep('success');
        
        // Notify parent component
        const pack = creditPacksList.find(p => p.credits === result.payment?.credits);
        if (pack) {
          onPurchase(pack.price, pack.credits, result.newBalance);
        }

        // Close modal after 3 seconds
        setTimeout(() => {
          onClose();
        }, 3000);
      } else {
        setError(result.error || 'Payment verification failed');
        setPaymentStep('select');
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError('Failed to verify payment. Please contact support.');
      setPaymentStep('select');
    } finally {
      setVerifying(false);
    }
  };

  const handleRetry = () => {
    setPaymentStep('select');
    setError('');
  };

  const renderPaymentStep = () => {
    if (paymentStep === 'processing') {
      return (
        <div className="payment-processing">
          <div className="spinner-large"></div>
          <h3>Redirecting to payment gateway...</h3>
          <p>Please do not close this window.</p>
        </div>
      );
    }

    if (paymentStep === 'success') {
      return (
        <div className="payment-success">
          <div className="success-icon">✅</div>
          <h3>Payment Successful!</h3>
          <p>Your credits have been added to your account.</p>
          <p className="redirect-note">This window will close automatically...</p>
        </div>
      );
    }

    return (
      <>
        <div className="modal-icon">💰</div>
        <h2>Buy Credits</h2>
        <p className="balance-info">
          Current balance: <strong>{creditPacksList.find(p => p.credits === parseInt(selectedPack))?.credits} credits</strong>
        </p>
        
        {requiredCredits > 0 && (
          <div className="info-message">
            You need {requiredCredits} credits for this action
          </div>
        )}

        {error && (
          <div className="error-message">
            ⚠️ {error}
            <button className="retry-btn" onClick={handleRetry}>Try Again</button>
          </div>
        )}

        <div className="gateway-selector">
          <label>Select Payment Method</label>
          <div className="gateway-grid">
            {gateways.map(gateway => (
              <div
                key={gateway.id}
                className={`gateway-card ${selectedGateway === gateway.id ? 'selected' : ''}`}
                onClick={() => setSelectedGateway(gateway.id)}
              >
                <div className="gateway-icon">{gateway.icon}</div>
                <div className="gateway-info">
                  <div className="gateway-name">{gateway.name}</div>
                  <div className="gateway-desc">{gateway.description}</div>
                </div>
                {selectedGateway === gateway.id && (
                  <div className="selected-check">✓</div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="packs">
          {creditPacksList.map(pack => (
            <div
              key={pack.credits}
              className={`pack ${selectedPack === pack.credits.toString() ? 'selected' : ''}`}
              onClick={() => setSelectedPack(pack.credits.toString())}
            >
              {pack.popular && <span className="popular-badge">BEST VALUE</span>}
              <div className="pack-credits">{pack.credits} Credits</div>
              <div className="pack-price">{formatPrice(pack.price)}</div>
              <div className="pack-per-credit">₦{pack.pricePerCredit.toFixed(2)}/credit</div>
              <div className="pack-description">{pack.description}</div>
            </div>
          ))}
        </div>

        <button 
          className="purchase-btn" 
          onClick={handlePurchase} 
          disabled={loading}
        >
          {loading ? 'Processing...' : `Pay ${formatPrice(creditPacksList.find(p => p.credits === parseInt(selectedPack))?.price)}`}
        </button>

        <p className="note">
          Credits never expire. You'll be redirected to {selectedGateway === 'paystack' ? 'Paystack' : 'Flutterwave'} to complete payment.
        </p>
      </>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="credit-modal" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>✕</button>
        {renderPaymentStep()}
      </div>

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.8);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 20000;
        }
        .credit-modal {
          background: #1A202C;
          border-radius: 24px;
          padding: 32px;
          max-width: 600px;
          width: 90%;
          max-height: 90vh;
          overflow-y: auto;
          color: white;
          position: relative;
        }
        .close-btn {
          position: absolute;
          top: 16px;
          right: 16px;
          background: none;
          border: none;
          color: #A0AEC0;
          font-size: 20px;
          cursor: pointer;
        }
        .modal-icon {
          font-size: 48px;
          text-align: center;
          margin-bottom: 16px;
        }
        h2 {
          text-align: center;
          margin: 0 0 8px 0;
          color: #FFD700;
        }
        .balance-info {
          text-align: center;
          color: #A0AEC0;
          margin-bottom: 16px;
        }
        .info-message {
          background: rgba(66, 153, 225, 0.1);
          border: 1px solid #4299E1;
          border-radius: 8px;
          padding: 10px;
          color: #90CDF4;
          text-align: center;
          margin-bottom: 20px;
        }
        .error-message {
          background: rgba(221,107,32,0.1);
          border: 1px solid #DD6B20;
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 20px;
          color: #FBD38D;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .retry-btn {
          background: #DD6B20;
          border: none;
          border-radius: 4px;
          padding: 4px 12px;
          color: white;
          cursor: pointer;
        }
        .gateway-selector {
          margin-bottom: 24px;
        }
        .gateway-selector label {
          display: block;
          margin-bottom: 12px;
          color: white;
          font-weight: 500;
        }
        .gateway-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .gateway-card {
          background: #2D3748;
          border: 2px solid transparent;
          border-radius: 12px;
          padding: 16px;
          cursor: pointer;
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          transition: all 0.2s;
        }
        .gateway-card:hover {
          background: #364153;
        }
        .gateway-card.selected {
          border-color: #FFD700;
          background: rgba(255,215,0,0.1);
        }
        .gateway-icon {
          font-size: 24px;
        }
        .gateway-name {
          font-weight: 600;
          margin-bottom: 4px;
        }
        .gateway-desc {
          font-size: 12px;
          color: #A0AEC0;
        }
        .selected-check {
          position: absolute;
          top: 8px;
          right: 8px;
          color: #FFD700;
          font-weight: bold;
        }
        .packs {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 24px;
        }
        .pack {
          background: #2D3748;
          border: 2px solid transparent;
          border-radius: 12px;
          padding: 16px;
          cursor: pointer;
          position: relative;
          transition: all 0.2s;
        }
        .pack:hover {
          background: #364153;
        }
        .pack.selected {
          border-color: #FFD700;
          background: rgba(255,215,0,0.1);
        }
        .popular-badge {
          position: absolute;
          top: -10px;
          left: 20px;
          background: #FFD700;
          color: black;
          padding: 2px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }
        .pack-credits {
          font-size: 20px;
          font-weight: 700;
          margin-bottom: 4px;
        }
        .pack-price {
          font-size: 24px;
          color: #FFD700;
          font-weight: 700;
        }
        .pack-per-credit {
          color: #A0AEC0;
          font-size: 13px;
          margin-bottom: 4px;
        }
        .pack-description {
          color: #CBD5E0;
          font-size: 13px;
        }
        .purchase-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #FFD700, #FFA500);
          border: none;
          border-radius: 8px;
          color: black;
          font-weight: 600;
          font-size: 16px;
          cursor: pointer;
        }
        .purchase-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .note {
          text-align: center;
          color: #718096;
          font-size: 12px;
          margin-top: 16px;
        }
        .payment-processing {
          text-align: center;
          padding: 40px 20px;
        }
        .spinner-large {
          width: 50px;
          height: 50px;
          border: 4px solid rgba(255,255,255,0.1);
          border-top-color: #FFD700;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 20px;
        }
        .payment-success {
          text-align: center;
          padding: 40px 20px;
        }
        .success-icon {
          font-size: 64px;
          margin-bottom: 20px;
        }
        .redirect-note {
          color: #718096;
          font-size: 14px;
          margin-top: 20px;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default CreditPurchaseModal;