// frontend/src/components/common/StatusBadge.jsx
import React, { useState, useEffect } from 'react';
import api from '../../utils/api';

const StatusBadge = ({ status: initialStatus }) => {
  const [status, setStatus] = useState(initialStatus);

  // Double-check backend status on mount
  useEffect(() => {
    const checkBackend = async () => {
      try {
        await api.get('/health', { timeout: 5000 });
        setStatus('connected');
      } catch {
        setStatus('disconnected');
      }
    };
    
    // Only check if status is 'checking' or we want to verify
    if (initialStatus === 'checking' || initialStatus === 'connected') {
      checkBackend();
    }
  }, [initialStatus]);

  return (
    <div className={`status-badge ${status}`}>
      <span className="status-dot"></span>
      {status === 'connected' ? 'connected' : 'disconnected'}
    </div>
  );
};

export default StatusBadge;