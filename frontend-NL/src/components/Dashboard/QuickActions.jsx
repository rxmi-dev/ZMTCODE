// frontend/src/components/Dashboard/QuickActions.jsx
import React from 'react';

const QuickActions = ({ creditBalance, onAction, userType }) => {
  // Clean, modern color palette
  const actions = [
    {
      id: 'pit',
      name: 'Personal Income Tax',
      description: 'Calculate your annual PIT',
      icon: '💰',
      cost: 0,
      for: 'all',
      color: '#10b981', // Emerald green
      lightColor: '#d1fae5'
    },
    {
      id: 'cit',
      name: 'Company Income Tax',
      description: 'Calculate CIT for your business',
      icon: '🏢',
      cost: 4,
      for: 'business',
      color: '#8b5cf6', // Purple
      lightColor: '#ede9fe'
    },
    {
      id: 'vat',
      name: 'VAT Calculator',
      description: 'Calculate VAT on transactions',
      icon: '🧾',
      cost: 3,
      for: 'all',
      color: '#f59e0b', // Amber
      lightColor: '#fef3c7'
    },
    {
      id: 'wht',
      name: 'WHT Finder',
      description: 'Find correct withholding tax rates',
      icon: '🔍',
      cost: 3,
      for: 'business',
      color: '#3b82f6', // Blue
      lightColor: '#dbeafe'
    },
    {
      id: 'rent',
      name: 'Rent Relief',
      description: 'Claim up to ₦500,000 deduction',
      icon: '🏠',
      cost: 3,
      for: 'all',
      color: '#14b8a6', // Teal
      lightColor: '#ccfbf1'
    },
    {
      id: 'report',
      name: 'Tax Report',
      description: 'Generate comprehensive report',
      icon: '📋',
      cost: 5,
      for: 'all',
      color: '#ef4444', // Red
      lightColor: '#fee2e2'
    }
  ];

  const filteredActions = actions.filter(action => 
    action.for === 'all' || action.for === userType
  );

  const styles = {
    container: {
      margin: '2rem 0',
      width: '100%'
    },
    title: {
      color: '#fbbf24',
      fontSize: '1.25rem',
      fontWeight: '600',
      marginBottom: '1.5rem',
      letterSpacing: '-0.3px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '1rem',
      width: '100%'
    },
    card: (action, isDisabled) => ({
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      padding: '1.25rem',
      backgroundColor: '#1e293b',
      border: '1px solid #334155',
      borderRadius: '16px',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      transition: 'all 0.2s ease',
      width: '100%',
      textAlign: 'left',
      opacity: isDisabled ? 0.6 : 1,
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
    }),
    iconContainer: (action) => ({
      width: '48px',
      height: '48px',
      borderRadius: '12px',
      backgroundColor: action.lightColor + '20',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '1.5rem',
      flexShrink: 0
    }),
    content: {
      flex: 1
    },
    cardTitle: {
      margin: '0 0 0.25rem 0',
      color: '#ffffff',
      fontSize: '1rem',
      fontWeight: '600'
    },
    cardDesc: {
      margin: '0 0 0.5rem 0',
      color: '#94a3b8',
      fontSize: '0.85rem'
    },
    badge: (action) => ({
      display: 'inline-block',
      padding: '0.25rem 0.75rem',
      backgroundColor: action.lightColor + '20',
      border: `1px solid ${action.color}40`,
      borderRadius: '20px',
      color: action.color,
      fontSize: '0.75rem',
      fontWeight: '600'
    }),
    freeBadge: {
      display: 'inline-block',
      padding: '0.25rem 0.75rem',
      backgroundColor: '#10b98120',
      border: '1px solid #10b98140',
      borderRadius: '20px',
      color: '#10b981',
      fontSize: '0.75rem',
      fontWeight: '600'
    },
    warning: {
      marginTop: '1.5rem',
      padding: '1rem',
      backgroundColor: '#451a1a',
      border: '1px solid #7f1d1d',
      borderRadius: '12px',
      color: '#fca5a5',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      fontSize: '0.95rem'
    },
    buyButton: {
      background: 'none',
      border: 'none',
      color: '#fbbf24',
      textDecoration: 'underline',
      cursor: 'pointer',
      fontSize: '0.95rem',
      padding: '0 0.25rem'
    },
    warningIcon: {
      fontSize: '1.25rem'
    }
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>⚡ Quick Actions</h3>
      
      <div style={styles.grid}>
        {filteredActions.map(action => {
          const isDisabled = action.cost > 0 && creditBalance < action.cost;
          
          return (
            <button
              key={action.id}
              onClick={() => onAction(action.id, action.cost)}
              disabled={isDisabled}
              style={styles.card(action, isDisabled)}
              onMouseEnter={(e) => {
                if (!isDisabled) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)';
                  e.currentTarget.style.borderColor = action.color + '80';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)';
                e.currentTarget.style.borderColor = '#334155';
              }}
            >
              <div style={styles.iconContainer(action)}>
                {action.icon}
              </div>
              
              <div style={styles.content}>
                <h4 style={styles.cardTitle}>{action.name}</h4>
                <p style={styles.cardDesc}>{action.description}</p>
                
                {action.cost === 0 ? (
                  <span style={styles.freeBadge}>Free</span>
                ) : (
                  <span style={styles.badge(action)}>{action.cost} credits</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {creditBalance < 5 && creditBalance > 0 && (
        <div style={styles.warning}>
          <span style={styles.warningIcon}>⚠️</span>
          <span>
            Low credits: {creditBalance} remaining. 
            <button 
              onClick={() => window.dispatchEvent(new CustomEvent('open-credit-modal'))}
              style={styles.buyButton}
            >
              Buy more
            </button>
          </span>
        </div>
      )}
    </div>
  );
};

export default QuickActions;