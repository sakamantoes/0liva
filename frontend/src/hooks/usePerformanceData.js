import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const usePerformanceData = (options = {}) => {
  const {
    protocol = null,
    dataSize = 1024,
    timeRange = '24h',
    autoRefresh = false,
    refreshInterval = 30000
  } = options;

  const [data, setData] = useState([]);
  const [comparisonData, setComparisonData] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    averageTime: 0,
    averageThroughput: 0,
    successRate: 0,
    totalTests: 0
  });

  const fetchPerformanceData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (protocol) {
        // Fetch specific protocol data
        const response = await api.post('/performance/measure', {
          protocol,
          iterations: 10,
          dataSizes: [dataSize]
        });
        
        const result = response.data[0] || response.data;
        setData([result]);
        
        // Calculate stats
        setStats({
          averageTime: result.totalTime || 0,
          averageThroughput: result.throughput || 0,
          successRate: result.integrityVerified ? 100 : 0,
          totalTests: 1
        });
      } else {
        // Fetch comparative data
        const [performanceRes, historyRes] = await Promise.all([
          api.get('/performance/history'),
          api.get('/encryption/history')
        ]);
        
        const allData = [
          ...(performanceRes.data || []),
          ...(historyRes.data || [])
        ];
        
        // Filter by time range
        const filteredData = filterByTimeRange(allData, timeRange);
        
        // Group by protocol for comparison
        const grouped = groupByProtocol(filteredData);
        setComparisonData(grouped);
        setData(filteredData.slice(0, 100)); // Limit for performance
        
        // Calculate overall stats
        calculateOverallStats(grouped);
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to fetch performance data');
      console.error('Error fetching performance data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [protocol, dataSize, timeRange]);

  const filterByTimeRange = (data, range) => {
    const now = new Date();
    let cutoff = new Date();
    
    switch (range) {
      case '1h':
        cutoff.setHours(now.getHours() - 1);
        break;
      case '24h':
        cutoff.setHours(now.getHours() - 24);
        break;
      case '7d':
        cutoff.setDate(now.getDate() - 7);
        break;
      case '30d':
        cutoff.setDate(now.getDate() - 30);
        break;
      default:
        return data;
    }
    
    return data.filter(item => new Date(item.timestamp) >= cutoff);
  };

  const groupByProtocol = (data) => {
    return data.reduce((acc, item) => {
      if (!item.protocol) return acc;
      
      if (!acc[item.protocol]) {
        acc[item.protocol] = [];
      }
      
      acc[item.protocol].push(item);
      return acc;
    }, {});
  };

  const calculateOverallStats = (groupedData) => {
    const protocols = Object.keys(groupedData);
    let totalTime = 0;
    let totalThroughput = 0;
    let totalSuccess = 0;
    let totalTests = 0;
    
    protocols.forEach(protocol => {
      const items = groupedData[protocol];
      items.forEach(item => {
        totalTime += item.totalTime || item.transmissionTime || 0;
        totalThroughput += item.throughput || 0;
        if (item.integrityVerified !== false && item.success !== false) {
          totalSuccess++;
        }
        totalTests++;
      });
    });
    
    setStats({
      averageTime: totalTests > 0 ? totalTime / totalTests : 0,
      averageThroughput: totalTests > 0 ? totalThroughput / totalTests : 0,
      successRate: totalTests > 0 ? (totalSuccess / totalTests) * 100 : 0,
      totalTests
    });
  };

  const getProtocolComparison = () => {
    const protocols = Object.keys(comparisonData);
    
    return protocols.map(protocol => {
      const items = comparisonData[protocol];
      const avgTime = items.reduce((sum, item) => sum + (item.totalTime || 0), 0) / items.length;
      const avgThroughput = items.reduce((sum, item) => sum + (item.throughput || 0), 0) / items.length;
      const successCount = items.filter(item => 
        item.integrityVerified !== false && item.success !== false
      ).length;
      
      return {
        protocol,
        averageTime: avgTime,
        averageThroughput: avgThroughput,
        successRate: (successCount / items.length) * 100,
        testCount: items.length
      };
    });
  };

  const getPerformanceTrend = (days = 7) => {
    const now = new Date();
    const trendData = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDay = new Date(date);
      nextDay.setDate(date.getDate() + 1);
      
      const dayData = data.filter(item => {
        const itemDate = new Date(item.timestamp);
        return itemDate >= date && itemDate < nextDay;
      });
      
      const dayThroughput = dayData.reduce((sum, item) => sum + (item.throughput || 0), 0);
      const avgThroughput = dayData.length > 0 ? dayThroughput / dayData.length : 0;
      
      trendData.push({
        date: date.toLocaleDateString(),
        throughput: avgThroughput,
        tests: dayData.length
      });
    }
    
    return trendData;
  };

  const getTopPerformers = (limit = 5) => {
    const comparison = getProtocolComparison();
    
    return comparison
      .sort((a, b) => b.averageThroughput - a.averageThroughput)
      .slice(0, limit)
      .map(item => ({
        protocol: item.protocol,
        throughput: item.averageThroughput,
        time: item.averageTime,
        successRate: item.successRate
      }));
  };

  const getWorstPerformers = (limit = 5) => {
    const comparison = getProtocolComparison();
    
    return comparison
      .sort((a, b) => a.averageThroughput - b.averageThroughput)
      .slice(0, limit)
      .map(item => ({
        protocol: item.protocol,
        throughput: item.averageThroughput,
        time: item.averageTime,
        successRate: item.successRate
      }));
  };

  const refresh = useCallback(() => {
    fetchPerformanceData();
  }, [fetchPerformanceData]);

  // Initial fetch
  useEffect(() => {
    fetchPerformanceData();
  }, [fetchPerformanceData]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      fetchPerformanceData();
    }, refreshInterval);
    
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, fetchPerformanceData]);

  return {
    // Data
    data,
    comparisonData,
    isLoading,
    error,
    stats,
    
    // Methods
    refresh,
    getProtocolComparison,
    getPerformanceTrend,
    getTopPerformers,
    getWorstPerformers,
    
    // Helpers
    hasData: data.length > 0 || Object.keys(comparisonData).length > 0,
    protocols: Object.keys(comparisonData),
    totalProtocols: Object.keys(comparisonData).length
  };
};

export default usePerformanceData;