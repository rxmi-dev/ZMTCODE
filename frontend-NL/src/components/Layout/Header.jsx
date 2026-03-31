// frontend/src/components/layout/Header.jsx
import React from 'react';
import NigerianLogo from '../Logo/NigerianLogo';
import CreditBadge from '../common/CreditBadge';
import LogoutButton from '../common/LogoutButton';
import StatusBadge from '../common/StatusBadge';

const Header = ({ isLoggedIn, creditBalance, backendStatus, onLogout, onCreditClick, onSignInClick }) => {
  return (
    <header className="header">
      <div className="logo-container">
        <NigerianLogo />
        <div className="logo-text">
          <h1>ZERO MUMU TAX</h1>
          <p className="subtitle">NTA 2025 • Nigeria Revenue Service</p>
        </div>
      </div>
      
      <div className="header-actions">  
        {isLoggedIn ? (
          <>
            <CreditBadge balance={creditBalance} onClick={onCreditClick} />
            <LogoutButton onClick={onLogout} />
          </>
        ) : (
          <button className="signin-btn" onClick={onSignInClick}>
            Sign In
          </button>
        )}
        
        <StatusBadge status={backendStatus} />
      </div>
    </header>
  );
};

export default Header;