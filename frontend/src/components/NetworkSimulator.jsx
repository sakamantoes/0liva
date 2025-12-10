import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  GlobeAltIcon,
  WifiIcon,
  ArrowPathIcon,
  ServerIcon,
  ChartBarIcon,
  BoltIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

const NetworkSimulator = () => {
  const { register, handleSubmit, watch, reset } = useForm({
    defaultValues: {
      protocol: 'TCP',
      dataSize: 1024,
      encryption: 'AES-256-GCM',
      latency: 100,
      packetLoss: 0,
      bandwidth: 1000000,
      duration: 30
    }
  });

  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResults, setSimulationResults] = useState(null);
  const [history, setHistory] = useState([]);
  const [servers, setServers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchHistory();
    fetchActiveServers();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await api.get('/performance/history');
      const networkTests = response.data.filter(
        test => test.testType === 'network' || test.networkMetrics
      );
      setHistory(networkTests.slice(-5).reverse());
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const fetchActiveServers = async () => {
    try {
      const response = await api.get('/performance/active-servers');
      setServers(response.data.servers || []);
    } catch (error) {
      console.error('Error fetching servers:', error);
    }
  };

  const onSubmit = async (data) => {
    setIsSimulating(true);
    setError(null);

    try {
      // Generate test data
      const testData = generateTestData(parseInt(data.dataSize));

      const response = await api.post('/performance/simulate-network', {
        protocol: data.protocol,
        data: testData,
        options: {
          latency: parseInt(data.latency),
          packetLoss: parseInt(data.packetLoss),
          bandwidth: parseInt(data.bandwidth),
          encryption: data.encryption !== 'none'
        }
      });

      setSimulationResults(response.data);
      await fetchHistory();
    } catch (error) {
      setError(error.response?.data?.error || 'Simulation failed');
    } finally {
      setIsSimulating(false);
    }
  };

  const generateTestData = (size) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < size; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const startServer = async () => {
    try {
      const port = Math.floor(Math.random() * 1000) + 8000;
      await api.post('/performance/start-server', {
        port,
        protocol: watch('protocol')
      });
      await fetchActiveServers();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to start server');
    }
  };

  const stopServer = async (port) => {
    try {
      await api.post('/performance/stop-server', { port });
      await fetchActiveServers();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to stop server');
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatBits = (bits) => {
    if (bits === 0) return '0 bps';
    const k = 1000;
    const sizes = ['bps', 'Kbps', 'Mbps', 'Gbps'];
    const i = Math.floor(Math.log(bits) / Math.log(k));
    return parseFloat((bits / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const networkPresets = [
    { name: 'LAN', latency: 1, packetLoss: 0, bandwidth: 1000000000 },
    { name: 'WAN', latency: 50, packetLoss: 0.1, bandwidth: 10000000 },
    { name: '4G Mobile', latency: 100, packetLoss: 1, bandwidth: 10000000 },
    { name: '3G Mobile', latency: 300, packetLoss: 5, bandwidth: 2000000 },
    { name: 'Satellite', latency: 600, packetLoss: 10, bandwidth: 1000000 },
    { name: 'Dial-up', latency: 150, packetLoss: 2, bandwidth: 56000 }
  ];

  const applyPreset = (preset) => {
    reset({
      ...watch(),
      latency: preset.latency,
      packetLoss: preset.packetLoss,
      bandwidth: preset.bandwidth
    });
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Network Simulator</h2>
            <p className="text-gray-600 mt-1">
              Simulate network conditions and test encryption protocols
            </p>
          </div>
          <GlobeAltIcon className="h-10 w-10 text-blue-500" />
        </div>

        {/* Network Presets */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Presets</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {networkPresets.map((preset) => (
              <button
                key={preset.name}
                onClick={() => applyPreset(preset)}
                className="flex flex-col items-center justify-center p-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <WifiIcon className="h-6 w-6 text-gray-600 mb-2" />
                <span className="font-medium text-gray-900">{preset.name}</span>
                <span className="text-xs text-gray-500 mt-1">
                  {preset.latency}ms, {preset.packetLoss}% loss
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Protocol Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Network Protocol
              </label>
              <select
                {...register('protocol')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
                <option value="TLS">TLS</option>
              </select>
            </div>

            {/* Encryption Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Encryption Protocol
              </label>
              <select
                {...register('encryption')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="none">No Encryption</option>
                <option value="AES-128-CBC">AES-128-CBC</option>
                <option value="AES-256-CBC">AES-256-CBC</option>
                <option value="AES-128-GCM">AES-128-GCM</option>
                <option value="AES-256-GCM">AES-256-GCM</option>
                <option value="ChaCha20-Poly1305">ChaCha20-Poly1305</option>
              </select>
            </div>
          </div>

          {/* Data Size */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Test Data Size
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[128, 1024, 8192, 65536].map((size) => (
                <label
                  key={size}
                  className={`flex flex-col items-center justify-center p-4 border rounded-lg cursor-pointer transition-colors ${
                    parseInt(watch('dataSize')) === size
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    value={size}
                    {...register('dataSize')}
                    className="sr-only"
                  />
                  <span className="text-lg font-semibold">
                    {formatBytes(size)}
                  </span>
                  <span className="text-sm text-gray-600 mt-1">
                    {size === 65536 ? '64KB' : size === 8192 ? '8KB' : size === 1024 ? '1KB' : '128B'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Network Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center">
                  <BoltIcon className="h-4 w-4 text-yellow-500 mr-2" />
                  Latency (ms)
                </div>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="0"
                  max="1000"
                  step="10"
                  {...register('latency')}
                  className="flex-1"
                />
                <span className="w-20 text-center font-medium">
                  {watch('latency')}ms
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center">
                  <ExclamationTriangleIcon className="h-4 w-4 text-red-500 mr-2" />
                  Packet Loss (%)
                </div>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="0.1"
                  {...register('packetLoss')}
                  className="flex-1"
                />
                <span className="w-20 text-center font-medium">
                  {watch('packetLoss')}%
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center">
                  <ChartBarIcon className="h-4 w-4 text-green-500 mr-2" />
                  Bandwidth
                </div>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="1000"
                  max="1000000000"
                  step="1000"
                  {...register('bandwidth')}
                  className="flex-1"
                />
                <span className="w-24 text-center font-medium text-sm">
                  {formatBits(watch('bandwidth'))}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4 pt-4">
            <button
              type="submit"
              disabled={isSimulating}
              className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-1"
            >
              {isSimulating ? (
                <>
                  <ArrowPathIcon className="h-5 w-5 animate-spin mr-2" />
                  Simulating...
                </>
              ) : (
                <>
                  <WifiIcon className="h-5 w-5 mr-2" />
                  Start Simulation
                </>
              )}
            </button>

            <button
              type="button"
              onClick={startServer}
              className="flex items-center justify-center px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
            >
              <ServerIcon className="h-5 w-5 mr-2" />
              Start Server
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700 font-medium">{error}</span>
            </div>
          </div>
        )}
      </div>

      {/* Active Servers */}
      {servers.length > 0 && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-green-50 to-green-100 border-b border-green-200">
            <h3 className="text-xl font-semibold text-gray-900">
              Active Test Servers
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {servers.length} server(s) running
            </p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {servers.map((server) => (
                <div
                  key={server.port}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center">
                      <ServerIcon className="h-6 w-6 text-green-500 mr-2" />
                      <span className="font-medium text-gray-900">
                        Port {server.port}
                      </span>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Active
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Protocol:</span>
                      <span className="font-medium">{server.protocol || 'TCP'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Status:</span>
                      <span className="font-medium">{server.status}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => stopServer(server.port)}
                    className="mt-4 w-full px-4 py-2 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200 transition-colors"
                  >
                    Stop Server
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Simulation Results */}
      {simulationResults && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
            <h3 className="text-xl font-semibold text-gray-900">
              Simulation Results
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Network transmission test completed
            </p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1">Transmission Time</div>
                <div className="text-2xl font-bold text-blue-700">
                  {simulationResults.transmissionTime?.toFixed(2)} ms
                </div>
              </div>
              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1">Throughput</div>
                <div className="text-2xl font-bold text-green-700">
                  {formatBits(simulationResults.throughput * 8)}
                </div>
              </div>
              <div className="bg-purple-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1">Status</div>
                <div className="text-2xl font-bold text-purple-700">
                  {simulationResults.success ? 'Success' : 'Failed'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Network Conditions</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Latency</span>
                    <span className="font-medium">
                      {simulationResults.latency} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Packet Loss</span>
                    <span className="font-medium">
                      {simulationResults.packetLoss}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Bandwidth</span>
                    <span className="font-medium">
                      {formatBits(simulationResults.bandwidth)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Encryption</span>
                    <span className="font-medium">
                      {simulationResults.encryptionEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Performance Metrics</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Data Size</span>
                    <span className="font-medium">
                      {formatBytes(simulationResults.dataSize)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Encryption Time</span>
                    <span className="font-medium">
                      {simulationResults.encryptionTime?.toFixed(2)} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Decryption Time</span>
                    <span className="font-medium">
                      {simulationResults.decryptionTime?.toFixed(2)} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Processing Time</span>
                    <span className="font-medium">
                      {(simulationResults.encryptionTime + simulationResults.decryptionTime).toFixed(2)} ms
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Simulations */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900">
            Recent Simulations
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Latest network simulation tests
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
                  Conditions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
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
              {history.map((test, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <ServerIcon className="h-5 w-5 text-blue-500 mr-2" />
                      <span className="font-medium text-gray-900">
                        {test.protocol}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {test.latency}ms, {test.packetLoss}% loss
                    </div>
                    <div className="text-sm text-gray-500">
                      {formatBits(test.bandwidth)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-900">
                      {test.transmissionTime?.toFixed(2) || 'N/A'} ms
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <ChartBarIcon className="h-4 w-4 text-green-500 mr-1" />
                      <span className="text-gray-900">
                        {test.throughput ? formatBits(test.throughput * 8) : 'N/A'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      test.success !== false
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {test.success !== false ? 'Success' : 'Failed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NetworkSimulator;