import React from 'react';

const CreditBadge = ({ balance, onClick }) => {
  return (
    <div className="credit-badge" onClick={onClick}>
      <span>💰</span> {balance} credits
    </div>
  );
};

export default CreditBadge;