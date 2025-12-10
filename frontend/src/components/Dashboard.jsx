import React, { useState, useEffect } from 'react';
import { 
  ArrowTrendingUpIcon, 
  CpuChipIcon, 
  ServerIcon, 
  ClockIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

const Dashboard = () => {
  const [metrics, setMetrics] = useState({
    protocols: 0,
    testsRun: 0,
    avgEncryptionTime: 0,
    systemHealth: 'Good'
  });
  const [recentTests, setRecentTests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const [protocolsRes, testsRes] = await Promise.all([
        api.get('/encryption/protocols'),
        api.get('/encryption/history')
      ]);

      const protocols = protocolsRes.data.protocols || [];
      const tests = testsRes.data || [];

      // Calculate metrics
      const totalEncryptionTime = tests.reduce((sum, test) => sum + (test.totalTime || 0), 0);
      const avgEncryptionTime = tests.length > 0 ? totalEncryptionTime / tests.length : 0;

      setMetrics({
        protocols: protocols.length,
        testsRun: tests.length,
        avgEncryptionTime: avgEncryptionTime.toFixed(2),
        systemHealth: tests.length > 10 ? 'Excellent' : 'Good'
      });

      setRecentTests(tests.slice(-5).reverse());
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const metricCards = [
    {
      title: 'Supported Protocols',
      value: metrics.protocols,
      icon: ShieldCheckIcon,
      color: 'blue',
      description: 'Encryption protocols available'
    },
    {
      title: 'Tests Run',
      value: metrics.testsRun,
      icon: ChartBarIcon,
      color: 'green',
      description: 'Total performance tests executed'
    },
    {
      title: 'Avg. Encryption Time',
      value: `${metrics.avgEncryptionTime}ms`,
      icon: ClockIcon,
      color: 'purple',
      description: 'Average encryption duration'
    },
    {
      title: 'System Health',
      value: metrics.systemHealth,
      icon: ServerIcon,
      color: metrics.systemHealth === 'Excellent' ? 'green' : 'yellow',
      description: 'Overall system status'
    }
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Network Encryption Evaluator
        </h1>
        <p className="text-gray-600">
          Evaluate and compare encryption protocols for performance, security, and reliability
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((card, index) => (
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

      {/* Recent Tests */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Recent Tests
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Latest encryption protocol performance tests
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Protocol
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data Size
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Encryption Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Throughput
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentTests.map((test, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <CpuChipIcon className="h-5 w-5 text-blue-500 mr-2" />
                      <span className="font-medium text-gray-900">
                        {test.protocol}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-900">
                      {(test.dataSize / 1024).toFixed(2)} KB
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-900">
                      {test.encryptionTime?.toFixed(2) || 'N/A'} ms
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <ArrowTrendingUpIcon className="h-4 w-4 text-green-500 mr-1" />
                      <span className="text-gray-900">
                        {test.throughput ? `${(test.throughput / 1024).toFixed(2)} KB/s` : 'N/A'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      test.integrityVerified
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {test.integrityVerified ? 'Verified' : 'Failed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl shadow-md p-6 text-white">
          <h3 className="text-lg font-semibold mb-2">Run Benchmark</h3>
          <p className="text-blue-100 mb-4">
            Execute comprehensive performance tests across all protocols
          </p>
          <button className="bg-white text-blue-600 px-4 py-2 rounded-lg font-medium hover:bg-blue-50 transition-colors">
            Start Benchmark
          </button>
        </div>
        
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl shadow-md p-6 text-white">
          <h3 className="text-lg font-semibold mb-2">Network Simulation</h3>
          <p className="text-purple-100 mb-4">
            Test protocols under simulated network conditions
          </p>
          <button className="bg-white text-purple-600 px-4 py-2 rounded-lg font-medium hover:bg-purple-50 transition-colors">
            Simulate Network
          </button>
        </div>
        
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl shadow-md p-6 text-white">
          <h3 className="text-lg font-semibold mb-2">Generate Report</h3>
          <p className="text-green-100 mb-4">
            Create detailed performance and security reports
          </p>
          <button className="bg-white text-green-600 px-4 py-2 rounded-lg font-medium hover:bg-green-50 transition-colors">
            Create Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;