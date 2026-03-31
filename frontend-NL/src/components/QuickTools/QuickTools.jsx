// frontend/src/components/QuickTools/QuickTools.jsx
import React from 'react';

const QuickTools = ({ creditBalance, onAction, userType }) => {
  // UPDATED CREDIT COSTS - All +2 from previous
  const tools = [
    {
      id: 'pit',
      name: 'Personal Income Tax',
      description: 'Calculate your annual PIT',
      icon: '💰',
      cost: 0,
      for: 'all'
    },
    {
      id: 'vat',
      name: 'VAT Calculator',
      description: 'Calculate VAT on transactions',
      icon: '🧾',
      cost: 3, // Was 1
      for: 'all'
    },
    {
      id: 'rent',
      name: 'Rent Relief',
      description: 'Claim up to ₦500,000 deduction',
      icon: '🏠',
      cost: 3, // Was 1
      for: 'all'
    },
    {
      id: 'report',
      name: 'Tax Report',
      description: 'Generate comprehensive report',
      icon: '📋',
      cost: 5, // Was 3
      for: 'all'
    },
    {
      id: 'wht',
      name: 'WHT Finder',
      description: 'Check withholding tax rates',
      icon: '🔍',
      cost: 3, // Was 1
      for: 'business'
    },
    {
      id: 'cit',
      name: 'CIT Calculator',
      description: 'Calculate company income tax',
      icon: '🏢',
      cost: 4, // Was 2
      for: 'business'
    }
  ];

  const filteredTools = tools.filter(tool => 
    tool.for === 'all' || tool.for === userType
  );

  return (
    <div className="quick-tools">
      <h3>⚡ Quick Actions</h3>
      <div className="tools-grid">
        {filteredTools.map(tool => (
          <div key={tool.id} className="tool-card">
            <div className="tool-icon">{tool.icon}</div>
            <div className="tool-info">
              <h4>{tool.name}</h4>
              <p>{tool.description}</p>
              <div className="tool-cost">
                {tool.cost === 0 ? 'Free' : `${tool.cost} credits`}
              </div>
              <button 
                className="tool-btn"
                onClick={() => onAction(tool.id, tool.cost)}
                disabled={tool.cost > 0 && creditBalance < tool.cost}
              >
                {tool.cost === 0 ? 'Open' : 
                 creditBalance < tool.cost ? `Need ${tool.cost} credits` : 'Use Tool'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Debug info - remove in production */}
      <div style={{ display: 'none' }}>
        Current Balance: {creditBalance}
      </div>
    </div>
  );
};

export default QuickTools;