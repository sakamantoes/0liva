import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import {
  Play,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Cpu,
  TrendingUp,
  History,
  FileText
} from 'lucide-react';

const ProtocolTester = () => {
  const { register, handleSubmit, watch } = useForm({
    defaultValues: {
      protocol: 'AES-256-CBC',
      dataSize: 1024,
      testType: 'single',
      customData: ''
    }
  });

  const [protocols, setProtocols] = useState([]);
  const [isTesting, setIsTesting] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchProtocols();
    fetchTestHistory();
  }, []);

  const fetchProtocols = async () => {
    try {
      const response = await api.get('/encryption/protocols');
      setProtocols(response.data.protocols || []);
    } catch (err) {
      console.error('Error fetching protocols:', err);
      setError('Failed to load protocols');
    }
  };

  const fetchTestHistory = async () => {
    try {
      const response = await api.get('/encryption/history');
      const historyData = response.data || [];
      setHistory(historyData.slice(-10).reverse());
    } catch (err) {
      console.error('Error fetching test history:', err);
      setHistory([]);
    }
  };

  const onSubmit = async (data) => {
    setIsTesting(true);
    setError(null);
    
    try {
      let response;
      
      if (data.testType === 'single') {
        response = await api.post('/encryption/test', {
          protocol: data.protocol,
          dataSize: parseInt(data.dataSize),
          customData: data.customData || undefined
        });
      } else {
        response = await api.post('/encryption/analyze');
      }
      
      setTestResults(response.data);
      await fetchTestHistory();
    } catch (err) {
      setError(err.response?.data?.error || 'Test failed');
      setTestResults(null);
    } finally {
      setIsTesting(false);
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const testType = watch('testType');

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Protocol Performance Testing
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Test Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Test Type
              </label>
              <div className="grid grid-cols-2 gap-4">
                {['single', 'comparative'].map((type) => (
                  <label
                    key={type}
                    className={`flex items-center justify-center p-4 border rounded-lg cursor-pointer transition-colors ${
                      testType === type
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      value={type}
                      {...register('testType')}
                      className="sr-only"
                    />
                    <span className="font-medium">
                      {type === 'single' ? 'Single Protocol' : 'Comparative Analysis'}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Protocol Selection */}
            {testType === 'single' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Encryption Protocol
                </label>
                <select
                  {...register('protocol')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {protocols.map((protocol) => (
                    <option key={protocol} value={protocol}>
                      {protocol}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {testType === 'single' && (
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
          )}

          {/* Custom Data Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Custom Test Data
            </label>
            <textarea
              {...register('customData')}
              placeholder="Enter custom data to encrypt (optional)"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[100px]"
              rows={3}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4 pt-4">
            <button
              type="submit"
              disabled={isTesting}
              className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-1"
            >
              {isTesting ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                  Testing...
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 mr-2" />
                  {testType === 'single' ? 'Test Protocol' : 'Run Comparative Analysis'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setTestResults(null);
                setError(null);
              }}
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Clear Results
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700 font-medium">{error}</span>
            </div>
          </div>
        )}
      </div>

      {/* Test Results */}
      {testResults && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
            <h3 className="text-xl font-semibold text-gray-900">
              Test Results
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {Array.isArray(testResults)
                ? `Comparative analysis of ${testResults.length} protocols`
                : `Performance results for ${testResults.protocol}`}
            </p>
          </div>

          {Array.isArray(testResults) ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Protocol
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Encryption Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Decryption Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Throughput
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Integrity
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {testResults.map((result, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Cpu className="h-5 w-5 text-blue-500 mr-2" />
                          <span className="font-medium text-gray-900">
                            {result.protocol}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-gray-900">
                          {result.encryptionTime?.toFixed(2) || 'N/A'} ms
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-gray-900">
                          {result.decryptionTime?.toFixed(2) || 'N/A'} ms
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                          <span className="text-gray-900">
                            {result.throughput
                              ? `${(result.throughput / 1024).toFixed(2)} KB/s`
                              : 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            result.integrityVerified
                              ? 'bg-green-100 text-green-800'
                              : result.error
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {result.integrityVerified
                            ? 'Verified'
                            : result.error
                            ? 'Error'
                            : 'Unknown'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Protocol</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {testResults.protocol || 'N/A'}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Data Size</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {formatBytes(testResults.dataSize)}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Total Time</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {testResults.totalTime?.toFixed(2) || 'N/A'} ms
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Performance Metrics</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Encryption Time</span>
                      <span className="font-medium">
                        {testResults.encryptionTime?.toFixed(2) || 'N/A'} ms
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Decryption Time</span>
                      <span className="font-medium">
                        {testResults.decryptionTime?.toFixed(2) || 'N/A'} ms
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Throughput</span>
                      <span className="font-medium">
                        {testResults.throughput ? `${(testResults.throughput / 1024).toFixed(2)} KB/s` : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Test Status</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Data Integrity</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          testResults.integrityVerified
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {testResults.integrityVerified ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Verified
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Failed
                          </>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Test Timestamp</span>
                      <span className="font-medium text-sm">
                        {testResults.timestamp ? new Date(testResults.timestamp).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Test History */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <History className="h-5 w-5 text-gray-500 mr-2" />
              <h3 className="text-xl font-semibold text-gray-900">
                Recent Test History
              </h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Protocol
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Result
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {history.map((test, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">
                        {test.timestamp ? new Date(test.timestamp).toLocaleTimeString() : 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FileText className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="font-medium text-gray-900">
                          {test.protocol || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          test.integrityVerified
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {test.integrityVerified ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Success
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Failed
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-gray-900">
                        {test.totalTime?.toFixed(2) || 'N/A'} ms
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProtocolTester;