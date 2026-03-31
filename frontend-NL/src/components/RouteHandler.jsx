import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const RouteHandler = ({ setActiveTab, setRestoreCalculation }) => {
  const location = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = ['pit', 'cit', 'vat', 'wht', 'rent', 'guidance', 'account'];
    
    // Only set tab from URL on initial load or when explicitly changed via navigation
    if (tab && validTabs.includes(tab)) {
      // Use setTimeout to avoid race conditions with tab bar
      setTimeout(() => {
        setActiveTab(tab);
      }, 0);
    }
    
    // Check for restore data in sessionStorage
    const restoreData = sessionStorage.getItem('restore_calculation');
    if (restoreData) {
      try {
        const parsed = JSON.parse(restoreData);
        setRestoreCalculation(parsed);
        sessionStorage.removeItem('restore_calculation');
      } catch (e) {
        console.error('Failed to parse restore data', e);
      }
    }
  }, [location.search, setActiveTab, setRestoreCalculation]);

  return null;
};

export default RouteHandler;