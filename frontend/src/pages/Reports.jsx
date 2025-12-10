import React, { useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import ReportGenerator from '../components/ReportGenerator';
import ResultsTable from '../components/ResultsTable';
import {
  DocumentTextIcon,
  ChartBarIcon,
  TableCellsIcon,
  ShieldCheckIcon,
  DocumentArrowDownIcon,
  DocumentMagnifyingGlassIcon,
  ArrowTrendingUpIcon,
  CalendarIcon,
  CheckCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

const Reports = () => {
  const { 
    systemMetrics, 
    generateReport,
    exportData,
    addNotification 
  } = useAppContext();
  
  const [activeReport, setActiveReport] = useState('generator');
  const [recentReports, setRecentReports] = useState([]);
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    // Load recent reports
    const loadRecentReports = () => {
      const mockReports = [
        {
          id: 1,
          name: 'Weekly Performance Summary',
          type: 'performance',
          date: '2024-01-15',
          size: '2.4 MB',
          protocols: 5
        },
        {
          id: 2,
          name: 'Security Analysis - AES Protocols',
          type: 'security',
          date: '2024-01-14',
          size: '1.8 MB',
          protocols: 3
        },
        {
          id: 3,
          name: 'Network Performance Comparison',
          type: 'comparative',
          date: '2024-01-13',
          size: '3.1 MB',
          protocols: 4
        },
        {
          id: 4,
          name: 'Monthly System Report',
          type: 'summary',
          date: '2024-01-10',
          size: '4.2 MB',
          protocols: 7
        }
      ];
      setRecentReports(mockReports);
    };

    loadRecentReports();
  }, []);

  const reportTypes = [
    {
      id: 'generator',
      name: 'Report Generator',
      description: 'Create custom reports',
      icon: DocumentTextIcon,
      color: 'blue'
    },
    {
      id: 'performance',
      name: 'Performance Reports',
      description: 'View performance analysis',
      icon: ChartBarIcon,
      color: 'green'
    },
    {
      id: 'security',
      name: 'Security Reports',
      description: 'Security assessments',
      icon: ShieldCheckIcon,
      color: 'red'
    },
    {
      id: 'data',
      name: 'Data Export',
      description: 'Export raw test data',
      icon: DocumentArrowDownIcon,
      color: 'purple'
    }
  ];

  const handleQuickReport = async (type) => {
    try {
      addNotification({
        type: 'info',
        title: 'Generating Report',
        message: `Creating ${type} report...`
      });

      const report = await generateReport(type, {
        dateRange: '7d',
        format: 'json'
      });

      addNotification({
        type: 'success',
        title: 'Report Generated',
        message: `${type} report created successfully`
      });

      // Add to recent reports
      setRecentReports(prev => [{
        id: Date.now(),
        name: `Quick ${type} Report`,
        type,
        date: new Date().toISOString().split('T')[0],
        size: 'Processing...',
        protocols: report.metadata?.protocolsAnalyzed || 0
      }, ...prev.slice(0, 3)]);

    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Report Failed',
        message: error.message || 'Failed to generate report'
      });
    }
  };

  const handleExport = async (dataType) => {
    try {
      setExportLoading(true);
      await exportData(dataType, 'csv');
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExportLoading(false);
    }
  };

  const quickReports = [
    {
      type: 'performance',
      title: 'Weekly Performance',
      description: 'Last 7 days performance data',
      icon: ChartBarIcon,
      action: () => handleQuickReport('performance')
    },
    {
      type: 'summary',
      title: 'System Summary',
      description: 'Overall system statistics',
      icon: DocumentTextIcon,
      action: () => handleQuickReport('summary')
    },
    {
      type: 'export',
      title: 'Export All Data',
      description: 'Download complete dataset',
      icon: DocumentArrowDownIcon,
      action: () => handleExport('all')
    }
  ];

  const renderReportContent = () => {
    switch (activeReport) {
      case 'generator':
        return <ReportGenerator />;
      case 'performance':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Performance Test Results
              </h3>
              <ResultsTable type="performance" />
            </div>
          </div>
        );
      case 'security':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Security Analysis
              </h3>
              <div className="text-gray-600">
                <p>Security reports analyze protocol vulnerabilities, compliance, and best practices.</p>
                <p className="mt-2">Use the Report Generator to create detailed security assessments.</p>
              </div>
            </div>
          </div>
        );
      case 'data':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Data Export Options
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {['encryption', 'performance', 'network'].map((type) => (
                  <div
                    key={type}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center mb-4">
                      <DocumentArrowDownIcon className="h-8 w-8 text-blue-500 mr-3" />
                      <div>
                        <h4 className="font-semibold text-gray-900 capitalize">
                          {type} Data
                        </h4>
                        <p className="text-sm text-gray-600">Export all {type} test results</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleExport(type)}
                      disabled={exportLoading}
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {exportLoading ? 'Exporting...' : 'Export as CSV'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      default:
        return <ReportGenerator />;
    }
  };

  // Get the current report type's icon
  const currentReportType = reportTypes.find(t => t.id === activeReport);
  const ReportIcon = currentReportType ? currentReportType.icon : DocumentTextIcon;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
            <p className="text-gray-600 mt-2">
              Generate reports, analyze data, and export results
            </p>
          </div>
          <DocumentTextIcon className="h-12 w-12 text-blue-500" />
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {quickReports.map((report, index) => {
              const QuickReportIcon = report.icon;
              return (
                <button
                  key={index}
                  onClick={report.action}
                  className="flex flex-col items-center p-6 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all group"
                >
                  <QuickReportIcon className="h-10 w-10 text-blue-500 mb-3 group-hover:scale-110 transition-transform" />
                  <span className="font-semibold text-lg text-gray-900 group-hover:text-blue-700">
                    {report.title}
                  </span>
                  <span className="text-sm text-gray-600 mt-2 text-center">
                    {report.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Report Type Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Report Types
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {reportTypes.map((type) => {
              const TypeIcon = type.icon;
              const colorClass = `text-${type.color}-500`;
              const borderColorClass = `border-${type.color}-500`;
              const bgColorClass = `bg-${type.color}-50`;
              const textColorClass = `text-${type.color}-700`;

              return (
                <button
                  key={type.id}
                  onClick={() => setActiveReport(type.id)}
                  className={`flex flex-col items-center p-6 border-2 rounded-xl transition-all ${
                    activeReport === type.id
                      ? `${borderColorClass} ${bgColorClass} ${textColorClass}`
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <TypeIcon className={`h-10 w-10 mb-3 ${colorClass}`} />
                  <span className="font-semibold text-lg">{type.name}</span>
                  <span className="text-sm text-gray-600 mt-2 text-center">
                    {type.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Report Content */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center mb-6">
          <ReportIcon className="h-8 w-8 text-blue-500 mr-3" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {currentReportType?.name || 'Reports'}
            </h2>
            <p className="text-gray-600 mt-1">
              {currentReportType?.description || ''}
            </p>
          </div>
        </div>

        {renderReportContent()}
      </div>

      {/* Recent Reports */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                Recent Reports
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Previously generated reports and exports
              </p>
            </div>
            <DocumentMagnifyingGlassIcon className="h-6 w-6 text-gray-400" />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Report Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Size
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Protocols
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentReports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <DocumentTextIcon className="h-5 w-5 text-blue-500 mr-2" />
                      <div>
                        <div className="font-medium text-gray-900">
                          {report.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {report.type.charAt(0).toUpperCase() + report.type.slice(1)} Report
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                      report.type === 'performance'
                        ? 'bg-green-100 text-green-800'
                        : report.type === 'security'
                        ? 'bg-red-100 text-red-800'
                        : report.type === 'comparative'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {report.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <CalendarIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-gray-900">{report.date}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-900">{report.size}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-900">{report.protocols}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button className="text-blue-600 hover:text-blue-900 mr-4">
                      View
                    </button>
                    <button className="text-green-600 hover:text-green-900">
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-4">
            <ChartBarIcon className="h-8 w-8 text-blue-500 mr-3" />
            <div>
              <div className="text-sm font-medium text-gray-600">Total Tests</div>
              <div className="text-2xl font-bold text-gray-900">
                {systemMetrics.totalTests?.toLocaleString() || 0}
              </div>
            </div>
          </div>
          <div className="text-sm text-gray-600">
            Across all protocols and test types
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-4">
            <ArrowTrendingUpIcon className="h-8 w-8 text-green-500 mr-3" />
            <div>
              <div className="text-sm font-medium text-gray-600">Reports Generated</div>
              <div className="text-2xl font-bold text-gray-900">
                {recentReports.length * 24}
              </div>
            </div>
          </div>
          <div className="text-sm text-gray-600">
            Reports created in the last 30 days
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-4">
            <TableCellsIcon className="h-8 w-8 text-purple-500 mr-3" />
            <div>
              <div className="text-sm font-medium text-gray-600">Data Exported</div>
              <div className="text-2xl font-bold text-gray-900">
                156.8 MB
              </div>
            </div>
          </div>
          <div className="text-sm text-gray-600">
            Total data exported in various formats
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;