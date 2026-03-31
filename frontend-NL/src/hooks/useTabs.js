import { useState, useEffect } from 'react';

const VALID_TABS = ['pit', 'cit', 'vat', 'wht', 'rent', 'guidance', 'account'];

export const useTabs = () => {
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get('tab');
    if (urlTab && VALID_TABS.includes(urlTab)) {
      return urlTab;
    }
    const isLoggedIn = !!sessionStorage.getItem('access_token');
    return isLoggedIn ? 'account' : 'pit';
  });

  useEffect(() => {
    sessionStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  const goToTab = (tabName) => {
    if (!VALID_TABS.includes(tabName)) return;
    
    // Update URL only on explicit user action
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.set('tab', tabName);
    window.history.pushState({}, '', currentUrl.toString());
    
    setActiveTab(tabName);
  };

  return {
    activeTab,
    setActiveTab: goToTab,
    validTabs: VALID_TABS
  };
};