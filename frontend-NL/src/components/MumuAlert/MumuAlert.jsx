// frontend/src/components/MumuAlert/MumuAlert.jsx
import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

const MumuAlert = ({ alert, onAction, onDismiss }) => {
  const [dismissed, setDismissed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  if (dismissed) return null;

  const getSeverityColor = (severity) => {
    switch(severity) {
      case 'critical': return '#B22222'; // Red - urgent
      case 'high': return '#FF8C00';     // Orange - important
      case 'medium': return '#FFD700';    // Gold - good to know
      default: return '#0B4F6C';
    }
  };

  const getSeverityIcon = (severity) => {
    switch(severity) {
      case 'critical': return '🚨';
      case 'high': return '⚠️';
      case 'medium': return '💡';
      default: return 'ℹ️';
    }
  };

  const color = getSeverityColor(alert.severity);
  const icon = getSeverityIcon(alert.severity);

  return (
    <div className="mumu-alert" style={{ borderLeftColor: color }}>
      <div className="alert-header">
        <div className="alert-icon" style={{ color }}>{icon}</div>
        <div className="alert-title">{alert.title}</div>
        <button className="alert-dismiss" onClick={() => { setDismissed(true); onDismiss?.(alert.type); }}>✕</button>
      </div>

      {isExpanded && (
        <div className="alert-details">
          <p className="alert-message">{alert.message}</p>
          {alert.potential_savings > 0 && (
            <div className="savings-box">
              <span>Potential savings: </span>
              <strong>{formatCurrency(alert.potential_savings)}</strong>
            </div>
          )}
          <button className="alert-action-btn" style={{ background: color }} onClick={() => onAction?.(alert)}>
            {alert.action || "Learn More"}
          </button>
          <button className="alert-close-btn" onClick={() => setIsExpanded(false)}>Close</button>
        </div>
      )}

      {!isExpanded && (
        <div className="alert-footer">
          <button className="alert-expand" onClick={() => setIsExpanded(true)}>
            View Details →
          </button>
        </div>
      )}
    </div>
  );
};

export default MumuAlert;