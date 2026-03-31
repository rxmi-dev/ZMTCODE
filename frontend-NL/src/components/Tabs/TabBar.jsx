// frontend/src/components/tabs/TabBar.jsx
import React from 'react';

const TABS = [
  { id: 'pit', label: 'Personal Income Tax', cost: 0, free: true },
  { id: 'cit', label: 'Company Income Tax', cost: 4 },  // Was 2
  { id: 'vat', label: 'Value Added Tax (VAT)', cost: 3 },  // Was 1
  { id: 'wht', label: 'Withholding Tax (WHT)', cost: 3 },  // Was 1
  { id: 'rent', label: 'Rent Relief', cost: 3 },  // Was 1
  { id: 'guidance', label: 'NRS Guidance', cost: 0, free: true },
  { id: 'account', label: 'My Account', cost: 0, free: true }
];

const TabBar = ({ activeTab, isLoggedIn, creditBalance, onTabClick }) => {
  return (
    <div className="app-tabs">
      {TABS.map(tab => {
        const isFree = tab.free || tab.id === 'pit';
        const showLock = !isFree && !isLoggedIn;
        const showWarning = isLoggedIn && !isFree && creditBalance < tab.cost;
        
        return (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabClick(tab.id, tab.cost)}
          >
            {tab.label}
            {showLock && <span className="lock-badge">🔒</span>}
            {showWarning && <span className="warning-badge">⚠️</span>}
          </button>
        );
      })}
    </div>
  );
};

export default TabBar;