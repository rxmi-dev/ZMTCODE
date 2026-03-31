import { useState, useEffect } from 'react';
import api from '../utils/api';

export const useBackend = () => {
  const [backendStatus, setBackendStatus] = useState('checking');

  useEffect(() => {
    checkBackend();
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkBackend = async () => {
    try {
      await api.get('/health');
      setBackendStatus('connected');
    } catch {
      setBackendStatus('disconnected');
    }
  };

  return { backendStatus };
};