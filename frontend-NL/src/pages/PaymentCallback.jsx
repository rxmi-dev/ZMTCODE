// frontend/src/pages/PaymentCallback.jsx
import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';

const PaymentCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const verifyPayment = async () => {
      const reference = searchParams.get('reference');
      const status = searchParams.get('status');
      
      if (status === 'success' && reference) {
        try {
          const response = await api.get(`/api/payments/verify/${reference}`);
          if (response.data.success) {
            // Payment successful - redirect to account with success message
            navigate('/?tab=account&payment=success');
          } else {
            navigate('/?tab=account&payment=failed');
          }
        } catch (err) {
          console.error('Payment verification failed:', err);
          navigate('/?tab=account&payment=error');
        }
      } else {
        navigate('/?tab=account&payment=cancelled');
      }
    };

    verifyPayment();
  }, [searchParams, navigate]);

  return (
    <div className="payment-callback">
      <div className="loading-spinner"></div>
      <p>Verifying your payment...</p>
    </div>
  );
};

export default PaymentCallback;