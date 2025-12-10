import React, { useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import Dashboard from '../components/Dashboard';
import ResultsTable from '../components/ResultsTable';
import PerformanceChart from '../components/PerformanceChart';
import {
  ArrowTrendingUpIcon,
  CpuChipIcon,
  ServerIcon,
  ClockIcon,
  ChartBarIcon,
  DocumentArrowDownIcon,
  BoltIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const Home = () => {
  const { 
    systemMetrics, 
    notifications, 
    runQuickTest,
    addNotification 
  } = useAppContext();
  
  const [quickTestProtocol, setQuickTestProtocol] = useState('AES-256-GCM');
  const [isRunningQuickTest, setIsRunningQuickTest] = useState(false);
  const [recentResults, setRecentResults] = useState([]);

  useEffect(() => {
    // Load recent results or fetch from API
    const loadRecentResults = () => {
      // In a real app, this would come from an API
      const mockResults = [
        { protocol: 'AES-256-GCM', time: 45.2, throughput: 12500, status: 'success' },
        { protocol: 'ChaCha20-Poly1305', time: 38.7, throughput: 14200, status: 'success' },
        { protocol: 'AES-256-CBC', time: 52.1, throughput: 9800, status: 'success' },
        { protocol: 'AES-128-GCM', time: 41.3, throughput: 13200, status: 'success' }
      ];
      setRecentResults(mockResults);
    };

    loadRecentResults();
  }, []);

  const handleQuickTest = async () => {
    try {
      setIsRunningQuickTest(true);
      const result = await runQuickTest(quickTestProtocol, 1024);
      
      // Update recent results
      setRecentResults(prev => [{
        protocol: quickTestProtocol,
        time: result.totalTime || 0,
        throughput: result.throughput || 0,
        status: result.integrityVerified ? 'success' : 'failed'
      }, ...prev.slice(0, 3)]);
      
    } catch (error) {
      console.error('Quick test failed:', error);
    } finally {
      setIsRunningQuickTest(false);
    }
  };

  const systemHealthCards = [
    {
      title: 'System Health',
      value: systemMetrics.systemHealth === 'healthy' ? 'Excellent' : 'Needs Attention',
      icon: CheckCircleIcon,
      color: systemMetrics.systemHealth === 'healthy' ? 'green' : 'yellow',
      description: 'Overall system status'
    },
    {
      title: 'Active Tests',
      value: systemMetrics.recentActivity || 0,
      icon: BoltIcon,
      color: 'blue',
      description: 'Tests in last hour'
    },
    {
      title: 'Total Tests',
      value: systemMetrics.totalTests || 0,
      icon: ChartBarIcon,
      color: 'purple',
      description: 'All time test count'
    },
    {
      title: 'Protocols',
      value: systemMetrics.protocols?.length || 0,
      icon: CpuChipIcon,
      color: 'indigo',
      description: 'Supported protocols'
    }
  ];

  const quickActions = [
    {
      title: 'Run Benchmark',
      description: 'Execute comprehensive performance tests',
      icon: ChartBarIcon,
      action: () => addNotification({
        type: 'info',
        title: 'Benchmark',
        message: 'Starting comprehensive benchmark...'
      }),
      color: 'blue'
    },
    {
      title: 'Network Simulation',
      description: 'Test under simulated network conditions',
      icon: ServerIcon,
      action: () => window.location.hash = '#/testing',
      color: 'green'
    },
    {
      title: 'Generate Report',
      description: 'Create performance analysis report',
      icon: DocumentArrowDownIcon,
      action: () => window.location.hash = '#/reports',
      color: 'purple'
    },
    {
      title: 'Comparative Analysis',
      description: 'Compare all protocols side by side',
      icon: ArrowTrendingUpIcon,
      action: () => {
        addNotification({
          type: 'info',
          title: 'Analysis',
          message: 'Starting comparative analysis...'
        });
        // Navigate to protocols page
        window.location.hash = '#/protocols';
      },
      color: 'orange'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-xl shadow-lg text-white p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Welcome to Encryption Evaluator</h1>
            <p className="text-blue-100">
              Analyze, compare, and optimize encryption protocols for your applications
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <span className="inline-flex items-center px-4 py-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <CheckCircleIcon className="h-5 w-5 mr-2" />
              System Operational
            </span>
          </div>
        </div>
      </div>

      {/* Quick Test Section */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Quick Test</h2>
            <p className="text-gray-600 mt-1">
              Run a single protocol test instantly
            </p>
          </div>
          <BoltIcon className="h-10 w-10 text-yellow-500" />
        </div>

        <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Protocol
            </label>
            <select
              value={quickTestProtocol}
              onChange={(e) => setQuickTestProtocol(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {systemMetrics.protocols?.map(protocol => (
                <option key={protocol} value={protocol}>
                  {protocol}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex space-x-4">
            <button
              onClick={handleQuickTest}
              disabled={isRunningQuickTest}
              className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isRunningQuickTest ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Testing...
                </>
              ) : (
                <>
                  <BoltIcon className="h-5 w-5 mr-2" />
                  Run Quick Test
                </>
              )}
            </button>
            
            <button
              onClick={() => {
                setQuickTestProtocol('AES-256-GCM');
                addNotification({
                  type: 'info',
                  title: 'Reset',
                  message: 'Quick test settings reset'
                });
              }}
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Recent Quick Test Results */}
        {recentResults.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Tests</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {recentResults.map((result, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                      <CpuChipIcon className="h-5 w-5 text-blue-500 mr-2" />
                      <span className="font-medium text-gray-900">
                        {result.protocol}
                      </span>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      result.status === 'success'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {result.status === 'success' ? '✓' : '✗'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Time:</span>
                      <span className="font-medium">{result.time.toFixed(2)} ms</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Throughput:</span>
                      <span className="font-medium">
                        {(result.throughput / 1024).toFixed(2)} KB/s
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* System Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {systemHealthCards.map((card, index) => (
          <div
            key={index}
            className="bg-white rounded-xl shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg bg-${card.color}-100`}>
                <card.icon className={`h-6 w-6 text-${card.color}-600`} />
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {card.value}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {card.title}
            </h3>
            <p className="text-sm text-gray-600">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quickActions.map((action, index) => (
          <button
            key={index}
            onClick={action.action}
            className={`bg-gradient-to-r from-${action.color}-500 to-${action.color}-600 rounded-xl shadow-md p-6 text-white text-left hover:shadow-lg transition-all hover:scale-[1.02]`}
          >
            <div className="flex items-center mb-4">
              <action.icon className="h-8 w-8 mr-3" />
              <h3 className="text-lg font-semibold">{action.title}</h3>
            </div>
            <p className="text-sm opacity-90 mb-4">{action.description}</p>
            <div className="flex items-center text-sm opacity-80">
              <span>Click to start</span>
              <ArrowTrendingUpIcon className="h-4 w-4 ml-2" />
            </div>
          </button>
        ))}
      </div>

      {/* Performance Chart */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Performance Overview</h2>
        <PerformanceChart />
      </div>

      {/* Recent Results Table */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Test Results</h2>
        <ResultsTable type="all" limit={10} />
      </div>

      {/* Notifications Panel */}
      {notifications.length > 0 && (
        <div className="fixed bottom-4 right-4 w-96 max-h-96 overflow-y-auto z-50">
          {notifications.slice(0, 3).map(notification => (
            <div
              key={notification.id}
              className={`mb-2 p-4 rounded-lg shadow-lg border-l-4 ${
                notification.type === 'error'
                  ? 'bg-red-50 border-red-500'
                  : notification.type === 'warning'
                  ? 'bg-yellow-50 border-yellow-500'
                  : 'bg-green-50 border-green-500'
              }`}
            >
              <div className="flex items-start">
                {notification.type === 'error' ? (
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                ) : (
                  <CheckCircleIcon className="h-5 w-5 text-green-500 mr-3 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="font-medium text-gray-900">
                    {notification.title}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {notification.message}
                  </div>
                </div>
                <button
                  onClick={() => removeNotification(notification.id)}
                  className="ml-4 text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                {new Date(notification.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;