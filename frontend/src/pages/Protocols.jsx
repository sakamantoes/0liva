import React, { useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import ProtocolTester from '../components/ProtocolTester';
import PerformanceChart from '../components/PerformanceChart';
import ResultsTable from '../components/ResultsTable';
import {
  Cpu,
  ShieldCheck,
  BarChart3,
  Clock,
  TrendingUp,
  AlertTriangle,
  Info,
  CheckCircle
} from 'lucide-react';

const Protocols = () => {
  const { systemMetrics, getProtocolInfo } = useAppContext();
  const [selectedProtocol, setSelectedProtocol] = useState('AES-256-GCM');
  const [protocolDetails, setProtocolDetails] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (selectedProtocol) {
      const details = getProtocolInfo(selectedProtocol);
      setProtocolDetails(details);
    }
  }, [selectedProtocol, getProtocolInfo]);

  const protocolTabs = [
    { id: 'overview', name: 'Overview', icon: Info },
    { id: 'testing', name: 'Testing', icon: Cpu },
    { id: 'performance', name: 'Performance', icon: BarChart3 },
    { id: 'results', name: 'Results', icon: ShieldCheck }
  ];

  const protocolCategories = {
    'AES': ['AES-128-CBC', 'AES-192-CBC', 'AES-256-CBC', 'AES-128-GCM', 'AES-256-GCM'],
    'RSA': ['RSA-OAEP', 'RSA-PKCS1'],
    'DES': ['DES-CBC', '3DES-CBC'],
    'Modern': ['ChaCha20-Poly1305']
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
            {/* Protocol Information */}
            {protocolDetails && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  {protocolDetails.name}
                </h3>
                <p className="text-gray-600 mb-6">{protocolDetails.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <ShieldCheck className="h-5 w-5 text-blue-500 mr-2" />
                      <span className="font-medium text-gray-900">Security Level</span>
                    </div>
                    <div className="text-2xl font-bold text-blue-700">
                      {protocolDetails.security}
                    </div>
                  </div>
                  
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <TrendingUp className="h-5 w-5 text-green-500 mr-2" />
                      <span className="font-medium text-gray-900">Performance</span>
                    </div>
                    <div className="text-2xl font-bold text-green-700">
                      {protocolDetails.performance}
                    </div>
                  </div>
                  
                  <div className={`rounded-lg p-4 ${
                    protocolDetails.recommended 
                      ? 'bg-green-50' 
                      : 'bg-yellow-50'
                  }`}>
                    <div className="flex items-center mb-2">
                      {protocolDetails.recommended ? (
                        <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-yellow-500 mr-2" />
                      )}
                      <span className="font-medium text-gray-900">Recommendation</span>
                    </div>
                    <div className={`text-2xl font-bold ${
                      protocolDetails.recommended 
                        ? 'text-green-700' 
                        : 'text-yellow-700'
                    }`}>
                      {protocolDetails.recommended ? 'Recommended' : 'Not Recommended'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Protocol Comparison */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Protocol Comparison
              </h3>
              <PerformanceChart protocol={selectedProtocol} />
            </div>

            {/* Technical Details */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Technical Specifications
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Key Characteristics</h4>
                  <ul className="space-y-2">
                    <li className="flex items-center">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <span>Key Size: {protocolDetails?.keySize || 'Varies'} bits</span>
                    </li>
                    <li className="flex items-center">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <span>Block Mode: {selectedProtocol.includes('GCM') ? 'GCM' : 'CBC'}</span>
                    </li>
                    <li className="flex items-center">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <span>Authentication: {selectedProtocol.includes('GCM') || selectedProtocol.includes('Poly1305') ? 'Yes' : 'No'}</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Use Cases</h4>
                  <ul className="space-y-2">
                    <li className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <span>TLS/SSL Encryption</span>
                    </li>
                    <li className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <span>VPN Connections</span>
                    </li>
                    <li className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <span>Data at Rest Encryption</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );

      case 'testing':
        return <ProtocolTester />;

      case 'performance':
        return (
          <div className="space-y-6">
            <PerformanceChart protocol={selectedProtocol} />
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Performance History
              </h3>
              <ResultsTable 
                type="performance" 
                filters={{ protocol: selectedProtocol }}
                limit={20}
              />
            </div>
          </div>
        );

      case 'results':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Test Results for {selectedProtocol}
              </h3>
              <ResultsTable 
                type="encryption" 
                filters={{ protocol: selectedProtocol }}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Protocols</h1>
            <p className="text-gray-600 mt-2">
              Analyze and test different encryption protocols
            </p>
          </div>
          <Cpu className="h-12 w-12 text-blue-500" />
        </div>

        {/* Protocol Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">
            Select Protocol
          </h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(protocolCategories).map(([category, protocols]) => (
              <div key={category} className="mb-4">
                <div className="text-sm font-medium text-gray-500 mb-2">
                  {category}
                </div>
                <div className="flex flex-wrap gap-2">
                  {protocols.map(protocol => (
                    <button
                      key={protocol}
                      onClick={() => setSelectedProtocol(protocol)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        selectedProtocol === protocol
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {protocol}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {protocolTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-5 w-5 inline mr-2" />
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {renderTabContent()}

      {/* Protocol Statistics */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-6">
          Protocol Statistics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center mb-3">
              <ShieldCheck className="h-6 w-6 text-green-500 mr-2" />
              <span className="font-medium text-gray-900">Most Secure</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">AES-256-GCM</div>
            <div className="text-sm text-gray-600 mt-1">256-bit key with authentication</div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center mb-3">
              <TrendingUp className="h-6 w-6 text-blue-500 mr-2" />
              <span className="font-medium text-gray-900">Fastest</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">ChaCha20-Poly1305</div>
            <div className="text-sm text-gray-600 mt-1">Optimized for modern CPUs</div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center mb-3">
              <BarChart3 className="h-6 w-6 text-purple-500 mr-2" />
              <span className="font-medium text-gray-900">Most Tested</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">AES-256-CBC</div>
            <div className="text-sm text-gray-600 mt-1">Industry standard, widely used</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Protocols;