// frontend/src/utils/payment.js
import api from './api';

export const paymentMethods = {
  PAYSTACK: 'paystack',
  FLUTTERWAVE: 'flutterwave'
};

export const creditPacks = [
  { credits: 50, price: 750, popular: true, pricePerCredit: 15 },
  { credits: 150, price: 2000, popular: false, pricePerCredit: 13.33 },
  { credits: 500, price: 6000, popular: false, pricePerCredit: 12 },
  { credits: 1000, price: 10000, popular: false, pricePerCredit: 10 }
];

export const initializePayment = async (credits, gateway = 'paystack', callbackUrl = null) => {
  try {
    const response = await api.post('/api/payments/initialize', {
      credits,
      gateway,
      callback_url: callbackUrl || window.location.origin + '/payment/callback'
    });

    if (response.data.success) {
      return {
        success: true,
        authorizationUrl: response.data.authorization_url,
        reference: response.data.reference,
        payment: response.data.payment
      };
    } else {
      return {
        success: false,
        error: response.data.error || 'Payment initialization failed'
      };
    }
  } catch (err) {
    console.error('Payment initialization error:', err);
    return {
      success: false,
      error: err.response?.data?.error || 'Network error. Please try again.'
    };
  }
};

export const verifyPayment = async (reference) => {
  try {
    const response = await api.get(`/api/payments/verify/${reference}`);

    if (response.data.success) {
      return {
        success: true,
        status: response.data.status,
        payment: response.data.payment,
        newBalance: response.data.new_balance
      };
    } else {
      return {
        success: false,
        status: response.data.status,
        error: response.data.error || 'Payment verification failed'
      };
    }
  } catch (err) {
    console.error('Payment verification error:', err);
    return {
      success: false,
      error: err.response?.data?.error || 'Verification failed'
    };
  }
};

export const getPaymentHistory = async (page = 1) => {
  try {
    const response = await api.get('/api/payments/history', {
      params: { page, per_page: 20 }
    });

    if (response.data.success) {
      return {
        success: true,
        payments: response.data.payments,
        pagination: response.data.pagination
      };
    } else {
      return {
        success: false,
        error: response.data.error || 'Failed to fetch payment history'
      };
    }
  } catch (err) {
    console.error('Payment history error:', err);
    return {
      success: false,
      error: err.response?.data?.error || 'Network error'
    };
  }
};

export const getPaymentMethods = async () => {
  try {
    const response = await api.get('/api/payments/methods');

    if (response.data.success) {
      return {
        success: true,
        methods: response.data.methods,
        creditPacks: response.data.credit_packs
      };
    } else {
      return {
        success: false,
        error: response.data.error || 'Failed to fetch payment methods'
      };
    }
  } catch (err) {
    console.error('Payment methods error:', err);
    return {
      success: false,
      error: err.response?.data?.error || 'Network error'
    };
  }
};

export const formatPrice = (price) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(price);
};

export const calculatePricePerCredit = (price, credits) => {
  return price / credits;
};