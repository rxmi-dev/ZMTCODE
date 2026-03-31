import React, { useState, useEffect } from 'react';
import AuthContainer from '../Auth/AuthContainer';
import './ProtectedFeature.css';

const ProtectedFeature = ({ children, feature, onFeatureClick }) => {
  const [showAuth, setShowAuth] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const auth = localStorage.getItem('isAuthenticated') === 'true';
    setIsAuthenticated(auth);
  }, []);

  const handleClick = () => {
    if (isAuthenticated) {
      onFeatureClick?.();
    } else {
      setShowPrompt(true);
    }
  };

  const handleLogin = (user) => {
    setIsAuthenticated(true);
    setShowAuth(false);
    setShowPrompt(false);
    onFeatureClick?.();
  };

  if (!isAuthenticated && showPrompt) {
    return (
      <>
        <div className="feature-overlay">
          <div className="feature-prompt">
            <h3>🔒 Login Required</h3>
            <p>Please log in to access this feature.</p>
            <p className="credits-note">💡 New users get 15 free credits!</p>
            <div className="prompt-buttons">
              <button className="cancel-btn" onClick={() => setShowPrompt(false)}>
                Cancel
              </button>
              <button className="login-btn" onClick={() => {
                setShowPrompt(false);
                setShowAuth(true);
              }}>
                Login
              </button>
            </div>
          </div>
        </div>
        {showAuth && <AuthContainer onClose={() => setShowAuth(false)} onLogin={handleLogin} />}
      </>
    );
  }

  return (
    <div onClick={handleClick} className="protected-feature">
      {!isAuthenticated && <span className="lock-icon">🔒</span>}
      {children}
    </div>
  );
};

export default ProtectedFeature;