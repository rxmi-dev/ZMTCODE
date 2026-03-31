// src/components/auth/AuthContainer.jsx
import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import api from '../../utils/api';
import './Auth.css';

const AuthContainer = ({ onClose, onLogin }) => {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Handle Google login success
  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError('');

    try {
      console.log('Google credential received:', credentialResponse);
      
      const response = await api.post('/api/auth/google', {
        credential: credentialResponse.credential
      });

      console.log('Backend response:', response.data);

      if (response.data.success) {
        onLogin(
          response.data.user, 
          response.data.access_token, 
          response.data.refresh_token,
          response.data.is_new_user
        );
        onClose();
      } else {
        setError(response.data.error || 'Google login failed');
      }
    } catch (err) {
      console.error('Google login error:', err);
      console.error('Error details:', err.response?.data);
      setError(err.response?.data?.error || 'Failed to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Google login error
  const handleGoogleError = () => {
    setError('Google login failed. Please try again.');
  };

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={e => e.stopPropagation()}>
        <button className="auth-close" onClick={onClose}>×</button>
        
        <h2>Welcome to Zero Mumu Tax</h2>
        <p className="auth-subtitle">Sign in with your Google account</p>
        
        <div className="auth-bonus">
          💡 New users get <strong>10 free credits</strong>!
        </div>
        
        {/* ONLY Google Sign-in Button - No email/password */}
        <div className="google-auth-container">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            useOneTap
            theme="filled_black"
            shape="circle"
            text="signin_with"
          />
          {loading && <div className="google-spinner"></div>}
        </div>
        
        {error && (
          <div className="auth-error">
            ⚠️ {error}
          </div>
        )}
        
        <p className="auth-terms">
          By signing in, you agree to our <a href="/terms" target="_blank" rel="noopener noreferrer">Terms</a> and <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
};

export default AuthContainer;