import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowUpIcon,
  ArrowDownIcon,
  FunnelIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  DocumentArrowDownIcon,
  ChartBarIcon,
  CpuChipIcon,
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

const ResultsTable = ({ 
  type = 'all', // 'encryption', 'performance', 'network', 'all'
  limit = 50,
  filters = {}
}) => {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Sorting state
  const [sortConfig, setSortConfig] = useState({
    key: 'timestamp',
    direction: 'desc'
  });
  
  // Filtering state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({
    protocol: '',
    status: '',
    dateRange: ''
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const uniqueProtocols = useMemo(() => {
    return [...new Set(data.map(item => item.protocol))].sort();
  }, [data]);

  const uniqueStatuses = useMemo(() => {
    const statuses = data.map(item => {
      if (item.integrityVerified !== undefined) {
        return item.integrityVerified ? 'success' : 'failed';
      }
      if (item.success !== undefined) {
        return item.success ? 'success' : 'failed';
      }
      return 'unknown';
    });
    return [...new Set(statuses)].filter(Boolean);
  }, [data]);

  useEffect(() => {
    fetchData();
  }, [type]);

  useEffect(() => {
    filterAndSortData();
  }, [data, sortConfig, activeFilters, searchTerm]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      let endpoints = [];
      switch (type) {
        case 'encryption':
          endpoints.push('/encryption/history');
          break;
        case 'performance':
          endpoints.push('/performance/history');
          break;
        case 'network':
          endpoints.push('/performance/history'); // Network results are in performance
          break;
        case 'all':
          endpoints.push('/encryption/history', '/performance/history');
          break;
      }

      const responses = await Promise.all(
        endpoints.map(endpoint => api.get(endpoint))
      );

      let allData = responses.flatMap(response => response.data || []);
      
      // Filter by type if needed
      if (type === 'network') {
        allData = allData.filter(item => item.networkMetrics || item.testType === 'network');
      }

      // Apply initial filters
      if (filters.protocol) {
        allData = allData.filter(item => item.protocol === filters.protocol);
      }
      if (filters.startDate) {
        allData = allData.filter(item => 
          new Date(item.timestamp) >= new Date(filters.startDate)
        );
      }
      if (filters.endDate) {
        allData = allData.filter(item => 
          new Date(item.timestamp) <= new Date(filters.endDate)
        );
      }

      // Limit results
      if (limit > 0) {
        allData = allData.slice(0, limit);
      }

      setData(allData);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to load data');
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortData = () => {
    let result = [...data];

    // Apply search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(item => 
        item.protocol?.toLowerCase().includes(term) ||
        item.testType?.toLowerCase().includes(term) ||
        (item.testName && item.testName.toLowerCase().includes(term))
      );
    }

    // Apply active filters
    if (activeFilters.protocol) {
      result = result.filter(item => item.protocol === activeFilters.protocol);
    }
    if (activeFilters.status) {
      result = result.filter(item => {
        if (activeFilters.status === 'success') {
          return item.integrityVerified !== false && item.success !== false;
        }
        if (activeFilters.status === 'failed') {
          return item.integrityVerified === false || item.success === false;
        }
        return true;
      });
    }
    if (activeFilters.dateRange) {
      const now = new Date();
      const cutoff = new Date();
      
      switch (activeFilters.dateRange) {
        case 'today':
          cutoff.setHours(0, 0, 0, 0);
          break;
        case 'week':
          cutoff.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoff.setMonth(now.getMonth() - 1);
          break;
      }
      
      result = result.filter(item => new Date(item.timestamp) >= cutoff);
    }

    // Apply sorting
    result.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (aValue === bValue) return 0;
      
      const comparison = aValue < bValue ? -1 : 1;
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });

    setFilteredData(result);
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const handleFilterChange = (key, value) => {
    setActiveFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const clearFilters = () => {
    setSearchTerm('');
    setActiveFilters({
      protocol: '',
      status: '',
      dateRange: ''
    });
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    const headers = ['Protocol', 'Type', 'Data Size', 'Time (ms)', 'Throughput', 'Status', 'Timestamp'];
    const csvRows = [
      headers.join(','),
      ...filteredData.map(item => [
        item.protocol || '',
        item.testType || 'encryption',
        item.dataSize || 0,
        item.totalTime?.toFixed(2) || 0,
        item.throughput?.toFixed(2) || 0,
        getStatus(item),
        new Date(item.timestamp).toISOString()
      ].join(','))
    ];

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `results_${type}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const getStatus = (item) => {
    if (item.integrityVerified !== undefined) {
      return item.integrityVerified ? 'Success' : 'Failed';
    }
    if (item.success !== undefined) {
      return item.success ? 'Success' : 'Failed';
    }
    return 'Unknown';
  };

  const getStatusColor = (item) => {
    const status = getStatus(item);
    switch (status) {
      case 'Success':
        return 'text-green-700 bg-green-100';
      case 'Failed':
        return 'text-red-700 bg-red-100';
      default:
        return 'text-gray-700 bg-gray-100';
    }
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'encryption':
        return CpuChipIcon;
      case 'performance':
        return ChartBarIcon;
      case 'network':
        return ServerIcon;
      default:
        return ChartBarIcon;
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredData.slice(startIndex, endIndex);

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-8 flex justify-center items-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-md p-8">
        <div className="text-center">
          <XCircleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Data</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md">
      {/* Table Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {type.charAt(0).toUpperCase() + type.slice(1)} Results
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Showing {filteredData.length} of {data.length} results
            </p>
          </div>
          
          <div className="flex space-x-4">
            {/* Export Button */}
            <button
              onClick={exportToCSV}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
              Export CSV
            </button>
            
            {/* Refresh Button */}
            <button
              onClick={fetchData}
              className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ArrowDownIcon className="h-4 w-4 mr-2" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search Input */}
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search results..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Protocol Filter */}
          <select
            value={activeFilters.protocol}
            onChange={(e) => handleFilterChange('protocol', e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Protocols</option>
            {uniqueProtocols.map(protocol => (
              <option key={protocol} value={protocol}>{protocol}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={activeFilters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Status</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>

          {/* Date Range Filter */}
          <select
            value={activeFilters.dateRange}
            onChange={(e) => handleFilterChange('dateRange', e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Time</option>
            <option value="today">Today</option>
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
          </select>
        </div>

        {/* Active Filters Display */}
        {(searchTerm || Object.values(activeFilters).some(v => v)) && (
          <div className="mt-4 flex items-center space-x-2">
            <FunnelIcon className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-600">Active filters:</span>
            {searchTerm && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                Search: {searchTerm}
                <button
                  onClick={() => setSearchTerm('')}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}
            {activeFilters.protocol && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                Protocol: {activeFilters.protocol}
                <button
                  onClick={() => handleFilterChange('protocol', '')}
                  className="ml-1 text-green-600 hover:text-green-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}
            {activeFilters.status && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                Status: {activeFilters.status}
                <button
                  onClick={() => handleFilterChange('status', '')}
                  className="ml-1 text-purple-600 hover:text-purple-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}
            <button
              onClick={clearFilters}
              className="text-sm text-red-600 hover:text-red-800"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('protocol')}
              >
                <div className="flex items-center">
                  Protocol
                  {sortConfig.key === 'protocol' && (
                    sortConfig.direction === 'asc' ? 
                      <ArrowUpIcon className="h-4 w-4 ml-1" /> : 
                      <ArrowDownIcon className="h-4 w-4 ml-1" />
                  )}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('dataSize')}
              >
                <div className="flex items-center">
                  Data Size
                  {sortConfig.key === 'dataSize' && (
                    sortConfig.direction === 'asc' ? 
                      <ArrowUpIcon className="h-4 w-4 ml-1" /> : 
                      <ArrowDownIcon className="h-4 w-4 ml-1" />
                  )}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('totalTime')}
              >
                <div className="flex items-center">
                  Time
                  {sortConfig.key === 'totalTime' && (
                    sortConfig.direction === 'asc' ? 
                      <ArrowUpIcon className="h-4 w-4 ml-1" /> : 
                      <ArrowDownIcon className="h-4 w-4 ml-1" />
                  )}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('throughput')}
              >
                <div className="flex items-center">
                  Throughput
                  {sortConfig.key === 'throughput' && (
                    sortConfig.direction === 'asc' ? 
                      <ArrowUpIcon className="h-4 w-4 ml-1" /> : 
                      <ArrowDownIcon className="h-4 w-4 ml-1" />
                  )}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('timestamp')}
              >
                <div className="flex items-center">
                  Timestamp
                  {sortConfig.key === 'timestamp' && (
                    sortConfig.direction === 'asc' ? 
                      <ArrowUpIcon className="h-4 w-4 ml-1" /> : 
                      <ArrowDownIcon className="h-4 w-4 ml-1" />
                  )}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {currentItems.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-6 py-12 text-center">
                  <div className="text-gray-500">
                    <ChartBarIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium">No results found</p>
                    <p className="text-sm mt-2">
                      {Object.values(activeFilters).some(v => v) || searchTerm
                        ? 'Try adjusting your filters'
                        : 'Run some tests to see results here'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              currentItems.map((item, index) => {
                const Icon = getIconForType(item.testType || 'encryption');
                const status = getStatus(item);
                const StatusIcon = status === 'Success' ? CheckCircleIcon : XCircleIcon;
                
                return (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Icon className="h-5 w-5 text-blue-500 mr-2" />
                        <div>
                          <div className="font-medium text-gray-900">
                            {item.protocol}
                          </div>
                          {item.testName && (
                            <div className="text-sm text-gray-500 truncate max-w-xs">
                              {item.testName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 capitalize">
                        {item.testType || 'encryption'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-gray-900">
                        {formatBytes(item.dataSize || 0)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-gray-900">
                        {item.totalTime?.toFixed(2) || item.transmissionTime?.toFixed(2) || 'N/A'} ms
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <ChartBarIcon className="h-4 w-4 text-green-500 mr-1" />
                        <span className="text-gray-900">
                          {item.throughput 
                            ? `${(item.throughput / 1024).toFixed(2)} KB/s`
                            : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item)}`}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatTime(item.timestamp)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(item.timestamp).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => {
                          // View details action
                          console.log('View details:', item);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-700">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredData.length)} of {filteredData.length} results
              </span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="px-2 py-1 border border-gray-300 rounded text-sm"
              >
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              
              <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-1 rounded text-sm ${
                        currentPage === pageNum
                          ? 'bg-blue-600 text-white'
                          : 'border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsTable;