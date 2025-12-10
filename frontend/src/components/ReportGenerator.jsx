import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  DocumentArrowDownIcon,
  ChartBarIcon,
  TableCellsIcon,
  DocumentTextIcon,
  DocumentMagnifyingGlassIcon,
  ArrowDownTrayIcon,
  DocumentChartBarIcon,
  ShieldCheckIcon,
  CpuChipIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

const ReportGenerator = () => {
  const { register, handleSubmit, watch } = useForm({
    defaultValues: {
      reportType: 'performance',
      format: 'json',
      dateRange: '7d',
      protocols: []
    }
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [report, setReport] = useState(null);
  const [reportsHistory, setReportsHistory] = useState([]);
  const [availableProtocols, setAvailableProtocols] = useState([]);
  const [selectedProtocols, setSelectedProtocols] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAvailableProtocols();
    fetchReportsHistory();
  }, []);

  const fetchAvailableProtocols = async () => {
    try {
      const response = await api.get('/encryption/protocols');
      setAvailableProtocols(response.data.protocols || []);
    } catch (error) {
      console.error('Error fetching protocols:', error);
    }
  };

  const fetchReportsHistory = async () => {
    try {
      const response = await api.get('/reports/history');
      setReportsHistory(response.data || []);
    } catch (error) {
      console.error('Error fetching reports history:', error);
    }
  };

  const onSubmit = async (data) => {
    setIsGenerating(true);
    setError(null);

    try {
      let response;

      switch (data.reportType) {
        case 'performance':
          response = await api.get('/reports/performance', {
            params: {
              startDate: getDateRange(data.dateRange).start,
              endDate: getDateRange(data.dateRange).end,
              format: data.format
            }
          });
          break;

        case 'comparative':
          if (selectedProtocols.length < 2) {
            throw new Error('Select at least 2 protocols for comparative analysis');
          }
          response = await api.post('/reports/comparative', {
            protocols: selectedProtocols,
            format: data.format
          });
          break;

        case 'security':
          response = await api.get('/reports/security-analysis', {
            params: {
              protocol: data.protocol || undefined
            }
          });
          break;

        case 'summary':
          response = await api.get('/reports/summary');
          break;

        default:
          throw new Error('Invalid report type');
      }

      // Handle file downloads
      if (data.format === 'csv' || data.format === 'pdf') {
        downloadFile(response.data, `report.${data.format}`);
      } else {
        setReport(response.data);
      }

      await fetchReportsHistory();
    } catch (error) {
      setError(error.response?.data?.error || error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const getDateRange = (range) => {
    const now = new Date();
    const start = new Date();

    switch (range) {
      case '24h':
        start.setHours(now.getHours() - 24);
        break;
      case '7d':
        start.setDate(now.getDate() - 7);
        break;
      case '30d':
        start.setDate(now.getDate() - 30);
        break;
      case '90d':
        start.setDate(now.getDate() - 90);
        break;
      default:
        start.setDate(now.getDate() - 7);
    }

    return {
      start: start.toISOString(),
      end: now.toISOString()
    };
  };

  const downloadFile = (content, filename) => {
    const blob = new Blob([content], { 
      type: filename.endsWith('.csv') ? 'text/csv' : 'application/pdf' 
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const exportData = async (dataType, format) => {
    try {
      const response = await api.get('/reports/export', {
        params: {
          dataType,
          format
        }
      });

      if (format === 'csv') {
        downloadFile(response.data, `${dataType}_data.csv`);
      } else {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { 
          type: 'application/json' 
        });
        downloadFile(blob, `${dataType}_data.json`);
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Export failed');
    }
  };

  const reportTypes = [
    {
      id: 'performance',
      name: 'Performance Report',
      description: 'Detailed performance analysis over time',
      icon: ChartBarIcon,
      color: 'blue'
    },
    {
      id: 'comparative',
      name: 'Comparative Analysis',
      description: 'Compare multiple protocols side by side',
      icon: TableCellsIcon,
      color: 'green'
    },
    {
      id: 'security',
      name: 'Security Analysis',
      description: 'Security assessment of protocols',
      icon: ShieldCheckIcon,
      color: 'red'
    },
    {
      id: 'summary',
      name: 'Summary Report',
      description: 'Overall system performance summary',
      icon: DocumentTextIcon,
      color: 'purple'
    }
  ];

  const dateRanges = [
    { value: '24h', label: 'Last 24 Hours' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' },
    { value: 'all', label: 'All Time' }
  ];

  const exportTypes = [
    { id: 'encryption', name: 'Encryption Tests', icon: CpuChipIcon },
    { id: 'performance', name: 'Performance Results', icon: ChartBarIcon },
    { id: 'network', name: 'Network Simulations', icon: DocumentChartBarIcon },
    { id: 'all', name: 'All Data', icon: DocumentArrowDownIcon }
  ];

  const toggleProtocol = (protocol) => {
    setSelectedProtocols(prev => {
      if (prev.includes(protocol)) {
        return prev.filter(p => p !== protocol);
      } else {
        return [...prev, protocol];
      }
    });
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Report Generator</h2>
            <p className="text-gray-600 mt-1">
              Generate comprehensive reports and export data
            </p>
          </div>
          <DocumentArrowDownIcon className="h-10 w-10 text-blue-500" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Report Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {reportTypes.map((type) => (
                <label
                  key={type.id}
                  className={`flex flex-col items-center p-4 border rounded-lg cursor-pointer transition-all ${
                    watch('reportType') === type.id
                      ? `border-${type.color}-500 bg-${type.color}-50 text-${type.color}-700`
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    value={type.id}
                    {...register('reportType')}
                    className="sr-only"
                  />
                  <type.icon className={`h-8 w-8 mb-2 text-${type.color}-500`} />
                  <span className="font-semibold text-center">{type.name}</span>
                  <span className="text-xs text-gray-500 mt-1 text-center">
                    {type.description}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Report Type Specific Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {watch('reportType') === 'performance' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date Range
                </label>
                <select
                  {...register('dateRange')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {dateRanges.map(range => (
                    <option key={range.value} value={range.value}>
                      {range.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {watch('reportType') === 'comparative' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Protocols (min 2)
                </label>
                <div className="border border-gray-300 rounded-lg p-4 max-h-48 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-2">
                    {availableProtocols.map((protocol) => (
                      <label
                        key={protocol}
                        className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedProtocols.includes(protocol)}
                          onChange={() => toggleProtocol(protocol)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{protocol}</span>
                      </label>
                    ))}
                  </div>
                </div>
                {selectedProtocols.length > 0 && (
                  <div className="mt-2 text-sm text-gray-600">
                    Selected: {selectedProtocols.join(', ')}
                  </div>
                )}
              </div>
            )}

            {watch('reportType') === 'security' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Protocol (Optional)
                </label>
                <select
                  {...register('protocol')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Protocols</option>
                  {availableProtocols.map(protocol => (
                    <option key={protocol} value={protocol}>
                      {protocol}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Format Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Output Format
              </label>
              <div className="flex space-x-4">
                {['json', 'csv', 'pdf'].map((format) => (
                  <label
                    key={format}
                    className={`flex items-center justify-center px-4 py-2 border rounded-lg cursor-pointer transition-colors flex-1 ${
                      watch('format') === format
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      value={format}
                      {...register('format')}
                      className="sr-only"
                    />
                    <span className="font-medium uppercase">{format}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={isGenerating || (watch('reportType') === 'comparative' && selectedProtocols.length < 2)}
              className="flex items-center justify-center w-full px-6 py-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Generating Report...
                </>
              ) : (
                <>
                  <DocumentMagnifyingGlassIcon className="h-5 w-5 mr-2" />
                  Generate Report
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700 font-medium">{error}</span>
            </div>
          </div>
        )}
      </div>

      {/* Export Data Section */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Export Data</h3>
        <p className="text-gray-600 mb-6">Export raw data for external analysis</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {exportTypes.map((type) => (
            <div
              key={type.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center mb-3">
                <type.icon className="h-6 w-6 text-blue-500 mr-2" />
                <span className="font-medium text-gray-900">{type.name}</span>
              </div>
              <div className="space-y-2">
                <button
                  onClick={() => exportData(type.id, 'json')}
                  className="w-full px-3 py-2 bg-gray-100 text-gray-700 rounded text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  Export as JSON
                </button>
                <button
                  onClick={() => exportData(type.id, 'csv')}
                  className="w-full px-3 py-2 bg-blue-100 text-blue-700 rounded text-sm font-medium hover:bg-blue-200 transition-colors"
                >
                  Export as CSV
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Report Preview */}
      {report && watch('format') === 'json' && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-green-50 to-green-100 border-b border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  Generated Report
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {report.metadata?.title || 'Report Preview'}
                </p>
              </div>
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify(report, null, 2)], {
                    type: 'application/json'
                  });
                  downloadFile(blob, `report_${Date.now()}.json`);
                }}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
                Download JSON
              </button>
            </div>
          </div>
          <div className="p-6">
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-gray-900 mb-2">Report Summary</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-sm text-gray-600">Title</div>
                  <div className="font-medium">{report.metadata?.title}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Generated</div>
                  <div className="font-medium">
                    {new Date(report.metadata?.generatedAt).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Type</div>
                  <div className="font-medium">{watch('reportType')}</div>
                </div>
              </div>
            </div>

            {watch('reportType') === 'performance' && report.summary && (
              <div className="space-y-6">
                <h4 className="text-lg font-semibold text-gray-900">Performance Summary</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Protocol
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Avg Time
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Throughput
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Success Rate
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Tests
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {Object.entries(report.summary).map(([protocol, stats]) => (
                        <tr key={protocol} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <CpuChipIcon className="h-5 w-5 text-blue-500 mr-2" />
                              <span className="font-medium text-gray-900">
                                {protocol}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-gray-900">
                              {stats.avgTime?.toFixed(2)} ms
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-gray-900">
                              {(stats.avgThroughput / 1024).toFixed(2)} KB/s
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              stats.successRate >= 90
                                ? 'bg-green-100 text-green-800'
                                : stats.successRate >= 70
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {stats.successRate?.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-gray-900">{stats.testCount}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {watch('reportType') === 'comparative' && (
              <div className="space-y-6">
                <h4 className="text-lg font-semibold text-gray-900">Comparative Analysis</h4>
                {report.winner && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <ChartBarIcon className="h-6 w-6 text-blue-500 mr-3" />
                      <div>
                        <div className="font-medium text-gray-900">Best Performing Protocol</div>
                        <div className="text-lg font-bold text-blue-700">
                          {report.winner.protocol} (Score: {report.winner.score})
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {report.recommendations && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Recommendations</h5>
                    <ul className="space-y-2">
                      {report.recommendations.map((rec, idx) => (
                        <li key={idx} className="flex items-start">
                          <div className="flex-shrink-0 h-5 w-5 text-green-500 mt-0.5">✓</div>
                          <span className="ml-2 text-gray-700">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {watch('reportType') === 'security' && (
              <div className="space-y-6">
                <h4 className="text-lg font-semibold text-gray-900">Security Analysis</h4>
                {report.analysis && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {report.analysis.map((item, idx) => (
                      <div key={idx} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-medium text-gray-900">{item.protocol}</span>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.riskScore >= 70
                              ? 'bg-green-100 text-green-800'
                              : item.riskScore >= 50
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            Score: {item.riskScore}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <div className="mb-2">
                            <span className="font-medium">Year: </span>
                            {item.config?.year}
                          </div>
                          <div>
                            <span className="font-medium">Status: </span>
                            {item.config?.recommended ? 'Recommended' : 'Not Recommended'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {watch('reportType') === 'summary' && (
              <div className="space-y-6">
                <h4 className="text-lg font-semibold text-gray-900">System Summary</h4>
                {report.overview && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm text-gray-600 mb-1">Total Tests</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {report.overview.totalTests}
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm text-gray-600 mb-1">Protocols Tested</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {report.overview.uniqueProtocols}
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm text-gray-600 mb-1">Success Rate</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {report.overview.overallSuccessRate?.toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm text-gray-600 mb-1">Data Collected</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {report.overview.dataCollected}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reports History */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900">Recent Reports</h3>
          <p className="text-sm text-gray-600 mt-1">
            Previously generated reports
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Report
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Generated
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Size
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reportsHistory.slice(0, 10).map((report, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <DocumentTextIcon className="h-5 w-5 text-blue-500 mr-2" />
                      <div>
                        <div className="font-medium text-gray-900">
                          {report.metadata?.title || 'Unnamed Report'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {report.metadata?.protocolsAnalyzed 
                            ? `${report.metadata.protocolsAnalyzed} protocols` 
                            : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize bg-gray-100 text-gray-800">
                      {report.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(report.metadata?.generatedAt || report.timestamp).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(report.metadata?.generatedAt || report.timestamp).toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-900">
                      {formatBytes(JSON.stringify(report).length)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(report, null, 2)], {
                          type: 'application/json'
                        });
                        downloadFile(blob, `report_${index}_${Date.now()}.json`);
                      }}
                      className="text-blue-600 hover:text-blue-900 font-medium text-sm"
                    >
                      Download
                    </button>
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

export default ReportGenerator;