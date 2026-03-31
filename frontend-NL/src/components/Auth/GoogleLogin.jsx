import React, { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../../utils/api';

const GoogleLogin = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const login = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      setLoading(true);
      setError('');
      
      try {
        const response = await api.post('/api/auth/google', {
          code: codeResponse.code
        });
        
        if (response.data.success) {
          onSuccess(
            response.data.user, 
            response.data.access_token, 
            response.data.refresh_token,
            response.data.is_new_user
          );
        }
      } catch (err) {
        console.error('Login error:', err);
        setError(err.response?.data?.error || 'Google login failed');
      } finally {
        setLoading(false);
      }
    },
    onError: (error) => {
      console.error('Google login error:', error);
      setError('Google login failed. Please try again.');
    },
    flow: 'auth-code',
  });

  return (
    <div className="google-login-container">
      {error && <div className="error-message">⚠️ {error}</div>}
      <button onClick={() => login()} disabled={loading} className="google-btn">
        {loading ? (
          <div className="spinner"></div>
        ) : (
          <>
            <img 
              src="https://www.google.com/favicon.ico" 
              alt="Google" 
              className="google-icon" 
            />
            Sign in with Google
          </>
        )}
      </button>
    </div>
  );
};

export default GoogleLogin;