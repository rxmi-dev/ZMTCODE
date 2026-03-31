// frontend/src/components/Dashboard/RecentActivity.jsx
import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

const RecentActivity = ({ entries, calculations, onViewCalculation }) => {
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Combine and sort all activities
  const allActivities = [
    ...entries.map(e => ({
      id: `entry-${e.date}`,
      type: 'entry',
      date: e.date,
      description: e.description,
      amount: e.amount,
      category: e.category,
      original: e
    })),
    ...calculations.map(c => ({
      id: `calc-${c.id}`,
      type: 'calculation',
      date: c.created_at,
      description: c.calculator_type === 'daily' ? 'Daily Entry' : `${c.calculator_type.toUpperCase()} Calculation`,
      amount: c.result_data?.profit || c.result_data?.tax_payable || c.result_data?.total_tax_payable,
      category: c.calculator_type,
      data: c
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  // Show only first 3 if not expanded, otherwise show all
  const displayedActivities = showAll ? allActivities : allActivities.slice(0, 3);
  const hasMore = allActivities.length > 3;

  const getActivityIcon = (activity) => {
    if (activity.type === 'entry') return '📝';
    if (activity.category === 'daily') return '📝';
    if (activity.category === 'pit') return '💰';
    if (activity.category === 'cit') return '🏢';
    if (activity.category === 'vat') return '🧾';
    if (activity.category === 'wht') return '🔍';
    if (activity.category === 'rent') return '🏠';
    return '📊';
  };

  const getActivityColor = (activity) => {
    if (activity.category === 'daily') return '#FFD700';
    if (activity.category === 'pit') return '#4dabf7';
    if (activity.category === 'cit') return '#8B5CF6';
    if (activity.category === 'vat') return '#FF8C00';
    if (activity.category === 'wht') return '#0B4F6C';
    if (activity.category === 'rent') return '#2E7D32';
    return '#4299E1';
  };

  return (
    <div className="recent-activity">
      <div style={styles.header}>
        <h3 style={styles.title}>📋 Recent Activity</h3>
        {hasMore && !showAll && (
          <button 
            onClick={() => setShowAll(true)}
            style={styles.showMoreButton}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
          >
            Show all ({allActivities.length})
          </button>
        )}
      </div>

      <div style={styles.activityList}>
        {displayedActivities.length === 0 ? (
          <p style={styles.noActivity}>No recent activity. Start tracking your income!</p>
        ) : (
          <>
            {displayedActivities.map((activity, index) => {
              const icon = getActivityIcon(activity);
              const color = getActivityColor(activity);
              const isLast = index === displayedActivities.length - 1;
              
              return (
                <div 
                  key={activity.id}
                  style={{
                    ...styles.activityItem,
                    borderBottom: isLast && !showAll ? 'none' : '1px solid rgba(255, 255, 255, 0.05)',
                    cursor: activity.type === 'calculation' ? 'pointer' : 'default'
                  }}
                  onClick={() => activity.type === 'calculation' && onViewCalculation(activity.data)}
                  onMouseEnter={(e) => {
                    if (activity.type === 'calculation') {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.02)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ ...styles.activityIcon, backgroundColor: `${color}20`, color }}>
                    {icon}
                  </div>
                  
                  <div style={styles.activityContent}>
                    <div style={styles.activityHeader}>
                      <span style={styles.activityDescription}>
                        {activity.description}
                        {activity.category === 'daily' && activity.amount && (
                          <span style={{ ...styles.activityAmount, color: '#FFD700', marginLeft: '8px' }}>
                            {formatCurrency(activity.amount)}
                          </span>
                        )}
                      </span>
                      <span style={styles.activityDate}>{formatDate(activity.date)}</span>
                    </div>
                    
                    <div style={styles.activityDetails}>
                      {activity.category !== 'daily' && activity.amount > 0 && (
                        <span style={{ ...styles.activityAmount, color }}>
                          {formatCurrency(activity.amount)}
                        </span>
                      )}
                      <span style={{ ...styles.activityCategory, backgroundColor: `${color}10`, color }}>
                        {activity.category === 'daily' ? 'Daily Entry' : activity.category.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {showAll && allActivities.length > 3 && (
              <button 
                onClick={() => setShowAll(false)}
                style={styles.showLessButton}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                ↑ Show less
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  title: {
    color: '#FFD700',
    fontSize: '1.1rem',
    margin: 0,
    fontWeight: '600'
  },
  showMoreButton: {
    background: 'none',
    border: 'none',
    color: '#94a3b8',
    fontSize: '0.85rem',
    cursor: 'pointer',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px',
    opacity: 0.7,
    transition: 'opacity 0.2s'
  },
  showLessButton: {
    width: '100%',
    padding: '0.75rem',
    background: 'none',
    border: '1px dashed rgba(255, 255, 255, 0.1)',
    borderRadius: '8px',
    color: '#94a3b8',
    fontSize: '0.85rem',
    cursor: 'pointer',
    marginTop: '0.5rem',
    transition: 'all 0.2s'
  },
  activityList: {
    background: 'rgba(0, 0, 0, 0.2)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: '16px',
    overflow: 'hidden'
  },
  activityItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '1rem 1.5rem',
    transition: 'background-color 0.2s',
    cursor: 'pointer'
  },
  activityIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.2rem',
    flexShrink: 0
  },
  activityContent: {
    flex: 1,
    minWidth: 0
  },
  activityHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.25rem',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  activityDescription: {
    color: 'white',
    fontWeight: '500',
    fontSize: '0.95rem',
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  activityDate: {
    color: '#94a3b8',
    fontSize: '0.8rem'
  },
  activityDetails: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
    flexWrap: 'wrap'
  },
  activityAmount: {
    fontWeight: '600',
    fontSize: '0.9rem'
  },
  activityCategory: {
    fontSize: '0.7rem',
    padding: '0.2rem 0.6rem',
    borderRadius: '20px',
    fontWeight: '600',
    textTransform: 'uppercase'
  },
  noActivity: {
    textAlign: 'center',
    padding: '2rem',
    color: '#94a3b8',
    margin: 0
  }
};

export default RecentActivity;