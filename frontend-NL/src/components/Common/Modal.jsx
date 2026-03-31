// frontend/src/components/common/Modal.jsx
import React from 'react';

const Modal = ({ isOpen, onClose, title, icon, children }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <button className="close-btn" onClick={onClose}>✕</button>
        {icon && <div className="modal-icon">{icon}</div>}
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  );
};

export default Modal;