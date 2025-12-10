import React, { useState } from 'react';
import ProtocolTester from '../components/ProtocolTester';
import NetworkSimulator from '../components/NetworkSimulator';
import PerformanceChart from '../components/PerformanceChart';
import ResultsTable from '../components/ResultsTable';
import {
  BeakerIcon,
  WifiIcon,
  ChartBarIcon,
  TableCellsIcon,
  BoltIcon,
  CpuChipIcon,
  ServerIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  CheckCircleIcon // Added missing import
} from '@heroicons/react/24/outline';

const Testing = () => {
  const [activeTest, setActiveTest] = useState('protocol');
  const [selectedProtocol, setSelectedProtocol] = useState('AES-256-GCM');
  const [testInProgress, setTestInProgress] = useState(false);

  const testTypes = [
    {
      id: 'protocol',
      name: 'Protocol Testing',
      description: 'Test individual encryption protocols',
      icon: BeakerIcon,
      color: 'blue'
    },
    {
      id: 'network',
      name: 'Network Simulation',
      description: 'Test under simulated network conditions',
      icon: WifiIcon,
      color: 'green'
    },
    {
      id: 'performance',
      name: 'Performance Analysis',
      description: 'Detailed performance metrics and charts',
      icon: ChartBarIcon,
      color: 'purple'
    },
    {
      id: 'results',
      name: 'Results Review',
      description: 'View and analyze test results',
      icon: TableCellsIcon,
      color: 'orange'
    }
  ];

  const testSuites = [
    {
      name: 'Quick Security Suite',
      description: 'Basic security and integrity tests',
      protocols: ['AES-256-GCM', 'ChaCha20-Poly1305'],
      duration: '2-3 minutes',
      icon: ShieldCheckIcon
    },
    {
      name: 'Performance Benchmark',
      description: 'Comprehensive performance testing',
      protocols: ['AES-128-CBC', 'AES-256-CBC', 'AES-128-GCM', 'AES-256-GCM', 'ChaCha20-Poly1305'],
      duration: '5-7 minutes',
      icon: BoltIcon
    },
    {
      name: 'Network Stress Test',
      description: 'High-load network simulation',
      protocols: ['AES-256-GCM', 'ChaCha20-Poly1305'],
      duration: '10-15 minutes',
      icon: ServerIcon
    },
    {
      name: 'Comprehensive Analysis',
      description: 'Full protocol comparison suite',
      protocols: ['All Protocols'],
      duration: '15-20 minutes',
      icon: ChartBarIcon
    }
  ];

  // Get the current test type
  const currentTestType = testTypes.find(t => t.id === activeTest);

  const renderTestContent = () => {
    switch (activeTest) {
      case 'protocol':
        return <ProtocolTester />;
      case 'network':
        return <NetworkSimulator />;
      case 'performance':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Performance Analysis
              </h3>
              <PerformanceChart protocol={selectedProtocol} />
            </div>
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Compare Protocols
              </h3>
              <PerformanceChart />
            </div>
          </div>
        );
      case 'results':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                All Test Results
              </h3>
              <ResultsTable type="all" />
            </div>
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Network Test Results
              </h3>
              <ResultsTable type="network" />
            </div>
          </div>
        );
      default:
        return <ProtocolTester />;
    }
  };

  const runTestSuite = (suite) => {
    setTestInProgress(true);
    // Simulate test suite execution
    setTimeout(() => {
      setTestInProgress(false);
      alert(`${suite.name} completed successfully!`);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Testing Center</h1>
            <p className="text-gray-600 mt-2">
              Run comprehensive encryption protocol tests and simulations
            </p>
          </div>
          <BeakerIcon className="h-12 w-12 text-blue-500" />
        </div>

        {/* Test Type Selection */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Select Test Type
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {testTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => setActiveTest(type.id)}
                className={`flex flex-col items-center p-6 border-2 rounded-xl transition-all ${
                  activeTest === type.id
                    ? `border-${type.color}-500 bg-${type.color}-50 text-${type.color}-700`
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <type.icon className={`h-10 w-10 mb-3 text-${type.color}-500`} />
                <span className="font-semibold text-lg">{type.name}</span>
                <span className="text-sm text-gray-600 mt-2 text-center">
                  {type.description}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Protocol Selection for Performance Testing */}
        {activeTest === 'performance' && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Protocol for Analysis
            </label>
            <select
              value={selectedProtocol}
              onChange={(e) => setSelectedProtocol(e.target.value)}
              className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="AES-128-CBC">AES-128-CBC</option>
              <option value="AES-256-CBC">AES-256-CBC</option>
              <option value="AES-128-GCM">AES-128-GCM</option>
              <option value="AES-256-GCM">AES-256-GCM</option>
              <option value="ChaCha20-Poly1305">ChaCha20-Poly1305</option>
            </select>
          </div>
        )}

        {/* Test Suites */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Pre-configured Test Suites
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testSuites.map((suite, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start mb-4">
                  <suite.icon className="h-8 w-8 text-blue-500 mr-3 mt-1" />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {suite.name}
                    </h3>
                    <p className="text-gray-600 mt-1">{suite.description}</p>
                  </div>
                </div>
                
                <div className="mb-4">
                  <div className="text-sm font-medium text-gray-700 mb-1">
                    Protocols:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {suite.protocols.map((protocol, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        <CpuChipIcon className="h-3 w-3 mr-1" />
                        {protocol}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    ⏱️ {suite.duration}
                  </div>
                  <button
                    onClick={() => runTestSuite(suite)}
                    disabled={testInProgress}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {testInProgress ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Running...
                      </>
                    ) : (
                      <>
                        <BoltIcon className="h-4 w-4 mr-2" />
                        Run Suite
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Test Content */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center mb-6">
          {currentTestType && currentTestType.icon && (
            <currentTestType.icon className="h-8 w-8 text-blue-500 mr-3" />
          )}
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {currentTestType?.name || 'Testing'}
            </h2>
            <p className="text-gray-600 mt-1">
              {currentTestType?.description || ''}
            </p>
          </div>
        </div>

        {renderTestContent()}
      </div>

      {/* Testing Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start">
          <InformationCircleIcon className="h-6 w-6 text-blue-500 mr-3 mt-1" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Testing Tips & Best Practices
            </h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2"></div>
                <span>Run multiple iterations for accurate performance measurements</span>
              </li>
              <li className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2"></div>
                <span>Test with different data sizes to understand scaling behavior</span>
              </li>
              <li className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2"></div>
                <span>Use network simulation to understand real-world performance</span>
              </li>
              <li className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2"></div>
                <span>Compare protocols using the comparative analysis feature</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Testing;