// frontend/src/hooks/useCredits.js
import { useState, useCallback } from 'react';
import api from '../utils/api';

export const useCredits = (initialBalance = 0) => {
  const [creditBalance, setCreditBalance] = useState(() => {
    const balance = Number(initialBalance);
    return isNaN(balance) ? 0 : Math.max(0, balance);
  });
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [creditError, setCreditError] = useState(null);
  const [lastTransaction, setLastTransaction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Refresh balance from server
  const refreshBalance = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/api/credits/balance');
      if (response.data.success) {
        setCreditBalance(response.data.balance);
        setCreditError(null);
        return response.data.balance;
      }
      return null;
    } catch (err) {
      console.error('Failed to refresh balance:', err);
      setCreditError('Could not fetch latest balance');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Deduct credits with server validation
  const deductCredits = useCallback(async (amount, feature, context = {}) => {
    try {
      const deductAmount = Number(amount);
      if (isNaN(deductAmount) || deductAmount <= 0) {
        throw new Error('Invalid deduction amount');
      }

      setIsLoading(true);
      
      // Call server endpoint to deduct credits
      const response = await api.post('/api/credits/deduct', {
        amount: deductAmount,
        feature,
        context
      });

      if (response.data.success) {
        setCreditBalance(response.data.new_balance);
        setLastTransaction({
          type: 'deduct',
          amount: deductAmount,
          feature,
          newBalance: response.data.new_balance,
          timestamp: new Date().toISOString(),
          reference: response.data.reference
        });
        setCreditError(null);
        return { success: true, newBalance: response.data.new_balance };
      } else {
        setCreditError(response.data.error || 'Failed to deduct credits');
        return { success: false, error: response.data.error };
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'Network error';
      setCreditError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Add credits with server validation
  const addCredits = useCallback(async (amount, source = 'purchase', reference = null) => {
    try {
      const addAmount = Number(amount);
      if (isNaN(addAmount) || addAmount <= 0) {
        throw new Error('Invalid credit amount');
      }

      setIsLoading(true);
      
      const response = await api.post('/api/credits/add', {
        amount: addAmount,
        source,
        reference
      });

      if (response.data.success) {
        setCreditBalance(response.data.new_balance);
        setLastTransaction({
          type: 'add',
          amount: addAmount,
          source,
          newBalance: response.data.new_balance,
          timestamp: new Date().toISOString(),
          reference: response.data.reference
        });
        setCreditError(null);
        return { success: true, newBalance: response.data.new_balance };
      } else {
        setCreditError(response.data.error || 'Failed to add credits');
        return { success: false, error: response.data.error };
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'Network error';
      setCreditError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check if user has enough credits and execute action
  const requireCredits = useCallback((credits, action, onInsufficient) => {
    try {
      const requiredCredits = Number(credits);
      if (isNaN(requiredCredits) || requiredCredits < 0) {
        throw new Error('Invalid credit requirement');
      }

      if (requiredCredits === 0) {
        action();
        return true;
      }

      if (creditBalance >= requiredCredits) {
        action();
        return true;
      } else {
        onInsufficient?.();
        return false;
      }
    } catch (error) {
      setCreditError(error.message);
      onInsufficient?.();
      return false;
    }
  }, [creditBalance]);

  // Set credit balance with validation
  const setBalance = useCallback((newBalance) => {
    try {
      const balance = Number(newBalance);
      if (isNaN(balance)) {
        throw new Error('Invalid balance value');
      }
      setCreditBalance(Math.max(0, balance));
    } catch (error) {
      setCreditError(error.message);
    }
  }, []);

  // Reset credits (for logout)
  const resetCredits = useCallback(() => {
    setCreditBalance(0);
    setShowCreditModal(false);
    setCreditError(null);
    setLastTransaction(null);
  }, []);

  // Get credit history
  const getCreditHistory = useCallback(async (page = 1, perPage = 20) => {
    setIsLoading(true);
    try {
      const response = await api.get('/api/credits/history', {
        params: { page, per_page: Math.min(perPage, 100) }
      });
      return response.data;
    } catch (err) {
      console.error('Failed to fetch credit history:', err);
      setCreditError('Could not fetch credit history');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get credit balance (cached)
  const getBalance = useCallback(async () => {
    if (isLoading) return creditBalance;
    const newBalance = await refreshBalance();
    return newBalance !== null ? newBalance : creditBalance;
  }, [creditBalance, isLoading, refreshBalance]);

  // Clear credit error
  const clearError = useCallback(() => {
    setCreditError(null);
  }, []);

  return {
    creditBalance,
    setCreditBalance: setBalance,
    showCreditModal,
    setShowCreditModal,
    deductCredits,
    addCredits,
    requireCredits,
    creditError,
    clearError,
    lastTransaction,
    resetCredits,
    refreshBalance,
    getCreditHistory,
    getBalance,
    isLoading
  };
};