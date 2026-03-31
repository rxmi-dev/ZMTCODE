import React from 'react';

const LogoutButton = ({ onClick }) => {
  return (
    <button className="logout-btn" onClick={onClick}>
      🚪 Logout
    </button>
  );
};

export default LogoutButton;