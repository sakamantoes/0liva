import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';

const AppContext = createContext();

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userPreferences, setUserPreferences] = useState(() => {
    const saved = localStorage.getItem('encryptionEvaluatorPrefs');
    return saved ? JSON.parse(saved) : {
      theme: 'light',
      defaultProtocol: 'AES-256-GCM',
      defaultDataSize: 1024,
      showNotifications: true,
      autoRefresh: false,
      chartType: 'line'
    };
  });
  
  const [systemMetrics, setSystemMetrics] = useState({
    protocols: [],
    totalTests: 0,
    recentActivity: 0,
    systemHealth: 'unknown'
  });
  
  const [activeTests, setActiveTests] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Load system data on mount
  useEffect(() => {
    initializeApp();
    
    // Set up auto-refresh if enabled
    let refreshInterval;
    if (userPreferences.autoRefresh) {
      refreshInterval = setInterval(() => {
        fetchSystemMetrics();
      }, 30000); // Every 30 seconds
    }
    
    return () => {
      if (refreshInterval) clearInterval(refreshInterval);
    };
  }, [userPreferences.autoRefresh]);

  const initializeApp = async () => {
    try {
      setIsLoading(true);
      
      // Fetch initial data in parallel
      const [protocolsRes, metricsRes] = await Promise.allSettled([
        api.get('/encryption/protocols'),
        api.get('/health')
      ]);
      
      if (protocolsRes.status === 'fulfilled') {  
        setSystemMetrics(prev => ({
          ...prev,
          protocols: protocolsRes.value.data.protocols || []
        }));
      }
      
      if (metricsRes.status === 'fulfilled') {
        setSystemMetrics(prev => ({
          ...prev,
          systemHealth: 'healthy'
        }));
      }
      
    } catch (error) {
      setError('Failed to initialize application');
      console.error('Initialization error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSystemMetrics = async () => {
    try {
      const [protocolsRes, testsRes, healthRes] = await Promise.allSettled([
        api.get('/encryption/protocols'),
        api.get('/encryption/history'),
        api.get('/health')
      ]);
      
      let protocols = [];
      let totalTests = 0;
      let systemHealth = 'unknown';
      
      if (protocolsRes.status === 'fulfilled') {
        protocols = protocolsRes.value.data.protocols || [];
      }
      
      if (testsRes.status === 'fulfilled') {
        const tests = testsRes.value.data || [];
        totalTests = tests.length;
        
        // Calculate recent activity (last hour)
        const oneHourAgo = new Date(Date.now() - 3600000);
        const recentTests = tests.filter(test => 
          new Date(test.timestamp) > oneHourAgo
        );
        
        setSystemMetrics(prev => ({
          ...prev,
          protocols,
          totalTests,
          recentActivity: recentTests.length,
          systemHealth: healthRes.status === 'fulfilled' ? 'healthy' : 'unhealthy'
        }));
      }
      
    } catch (error) {
      console.error('Error fetching system metrics:', error);
    }
  };

  const updateUserPreferences = (updates) => {
    setUserPreferences(prev => {
      const newPrefs = { ...prev, ...updates };
      localStorage.setItem('encryptionEvaluatorPrefs', JSON.stringify(newPrefs));
      return newPrefs;
    });
  };

  const addNotification = (notification) => {
    const newNotification = {
      id: Date.now(),
      ...notification,
      timestamp: new Date().toISOString(),
      read: false
    };
    
    setNotifications(prev => [newNotification, ...prev.slice(0, 9)]); // Keep last 10
    
    // Auto-remove after 10 seconds if not error
    if (notification.type !== 'error') {
      setTimeout(() => {
        removeNotification(newNotification.id);
      }, 10000);
    }
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  };

  const markNotificationAsRead = (id) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const addActiveTest = (test) => {
    setActiveTests(prev => [...prev, test]);
  };

  const removeActiveTest = (testId) => {
    setActiveTests(prev => prev.filter(test => test.id !== testId));
  };

  const updateActiveTest = (testId, updates) => {
    setActiveTests(prev => 
      prev.map(test => 
        test.id === testId ? { ...test, ...updates } : test
      )
    );
  };

  const runQuickTest = async (protocol, dataSize = 1024) => {
    try {
      const testId = `quick-${Date.now()}`;
      
      addActiveTest({
        id: testId,
        protocol,
        status: 'running',
        startTime: new Date().toISOString()
      });
      
      addNotification({
        type: 'info',
        title: 'Test Started',
        message: `Running quick test for ${protocol}`
      });
      
      const response = await api.post('/encryption/test', {
        protocol,
        dataSize
      });
      
      updateActiveTest(testId, {
        status: 'completed',
        result: response.data,
        endTime: new Date().toISOString()
      });
      
      addNotification({
        type: 'success',
        title: 'Test Completed',
        message: `${protocol} test finished in ${response.data.totalTime?.toFixed(2)}ms`
      });
      
      // Update system metrics
      fetchSystemMetrics();
      
      return response.data;
      
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Test Failed',
        message: error.response?.data?.error || 'Test execution failed'
      });
      throw error;
    }
  };

  const runComparativeAnalysis = async () => {
    try {
      addNotification({
        type: 'info',
        title: 'Analysis Started',
        message: 'Running comparative analysis of all protocols'
      });
      
      const response = await api.post('/encryption/analyze');
      
      addNotification({
        type: 'success',
        title: 'Analysis Completed',
        message: `Analyzed ${response.data.length} protocols`
      });
      
      return response.data;
      
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Analysis Failed',
        message: error.response?.data?.error || 'Comparative analysis failed'
      });
      throw error;
    }
  };

  const generateReport = async (type, options = {}) => {
    try {
      addNotification({
        type: 'info',
        title: 'Generating Report',
        message: `Creating ${type} report...`
      });
      
      let response;
      switch (type) {
        case 'performance':
          response = await api.get('/reports/performance', {
            params: options
          });
          break;
        case 'summary':
          response = await api.get('/reports/summary');
          break;
        default:
          throw new Error('Invalid report type');
      }
      
      addNotification({
        type: 'success',
        title: 'Report Generated',
        message: `${type} report created successfully`
      });
      
      return response.data;
      
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Report Generation Failed',
        message: error.response?.data?.error || 'Failed to generate report'
      });
      throw error;
    }
  };

  const exportData = async (dataType, format = 'json') => {
    try {
      addNotification({
        type: 'info',
        title: 'Exporting Data',
        message: `Exporting ${dataType} data as ${format}...`
      });
      
      const response = await api.get('/reports/export', {
        params: { dataType, format }
      });
      
      addNotification({
        type: 'success',
        title: 'Export Completed',
        message: `${dataType} data exported successfully`
      });
      
      return response.data;
      
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Export Failed',
        message: error.response?.data?.error || 'Data export failed'
      });
      throw error;
    }
  };

  const getProtocolInfo = (protocol) => {
    // This would typically come from an API endpoint
    const protocolInfo = {
      'AES-256-GCM': {
        name: 'Advanced Encryption Standard 256-bit GCM',
        description: 'Modern authenticated encryption with high security',
        keySize: 256,
        recommended: true,
        performance: 'Excellent',
        security: 'High'
      },
      'AES-256-CBC': {
        name: 'Advanced Encryption Standard 256-bit CBC',
        description: 'Standard block cipher mode',
        keySize: 256,
        recommended: true,
        performance: 'Good',
        security: 'High'
      },
      'ChaCha20-Poly1305': {
        name: 'ChaCha20 Stream Cipher with Poly1305 MAC',
        description: 'Modern stream cipher with authentication',
        keySize: 256,
        recommended: true,
        performance: 'Excellent',
        security: 'High'
      },
      'AES-128-GCM': {
        name: 'Advanced Encryption Standard 128-bit GCM',
        description: 'Authenticated encryption with smaller key',
        keySize: 128,
        recommended: true,
        performance: 'Excellent',
        security: 'Medium-High'
      }
    };
    
    return protocolInfo[protocol] || {
      name: protocol,
      description: 'Encryption protocol',
      recommended: false,
      performance: 'Unknown',
      security: 'Unknown'
    };
  };

  const value = {
    // State
    isLoading,
    error,
    userPreferences,
    systemMetrics,
    activeTests,
    notifications,
    
    // Actions
    updateUserPreferences,
    addNotification,
    removeNotification,
    markNotificationAsRead,
    clearAllNotifications,
    addActiveTest,
    removeActiveTest,
    updateActiveTest,
    runQuickTest,
    runComparativeAnalysis,
    generateReport,
    exportData,
    getProtocolInfo,
    fetchSystemMetrics
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
