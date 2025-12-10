import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart,
  PieChartIcon,
  RadarIcon,
  BarChart3,
  Cpu,
  TrendingUp,
  Clock,
  Activity,
  HardDrive,
  Download,
  RotateCcw,
  Timer,
  BarChart,
  Circle
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale
} from 'chart.js';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import api from '../services/api';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale
);

const PerformanceChart = ({ protocol, dataSize = 1024, timeRange = '24h' }) => {
  const [chartType, setChartType] = useState('line');
  const [performanceData, setPerformanceData] = useState([]);
  const [comparisonData, setComparisonData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState(timeRange);

  const chartRef = useRef(null);

  useEffect(() => {
    fetchPerformanceData();
  }, [protocol, dataSize, timeFilter]);

  const fetchPerformanceData = async () => {
    try {
      setIsLoading(true);
      
      let response;
      if (protocol) {
        // Fetch specific protocol data
        response = await api.post('/performance/measure', {
          protocol,
          iterations: 50,
          dataSizes: [dataSize]
        });
        setPerformanceData(response.data);
      } else {
        // Fetch comparative data for all protocols
        response = await api.get('/performance/history');
        const data = response.data.slice(-100); // Last 100 results
        
        // Group by protocol
        const grouped = data.reduce((acc, item) => {
          if (!acc[item.protocol]) {
            acc[item.protocol] = [];
          }
          acc[item.protocol].push(item);
          return acc;
        }, {});
        
        setComparisonData(grouped);
      }
    } catch (error) {
      console.error('Error fetching performance data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const prepareLineChartData = () => {
    if (!protocol) return null;

    const data = performanceData[0] || {};
    const labels = ['Encryption', 'Decryption', 'Total'];
    const times = [
      data.averageEncryptionTime || 0,
      data.averageDecryptionTime || 0,
      data.totalTime || 0
    ];

    return {
      labels,
      datasets: [
        {
          label: 'Processing Time (ms)',
          data: times,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.4
        }
      ]
    };
  };

  const prepareBarChartData = () => {
    if (!protocol) return null;

    const data = performanceData[0] || {};
    const labels = ['Throughput', 'CPU Usage', 'Memory Usage'];
    const values = [
      (data.throughput || 0) / 1000, // Convert to KB/s
      (data.cpuUsage?.total || 0),
      (data.memoryUsage?.heapUsed || 0) / 1048576 // Convert to MB
    ];

    return {
      labels,
      datasets: [
        {
          label: 'Performance Metrics',
          data: values,
          backgroundColor: [
            'rgba(34, 197, 94, 0.7)',
            'rgba(249, 115, 22, 0.7)',
            'rgba(139, 92, 246, 0.7)'
          ],
          borderColor: [
            'rgb(34, 197, 94)',
            'rgb(249, 115, 22)',
            'rgb(139, 92, 246)'
          ],
          borderWidth: 1
        }
      ]
    };
  };

  const prepareDoughnutChartData = () => {
    if (!protocol) return null;

    const data = performanceData[0] || {};
    const labels = ['Encryption', 'Decryption', 'Overhead'];
    const totalTime = data.totalTime || 1;
    const encryptionPercent = ((data.encryptionTime || 0) / totalTime) * 100;
    const decryptionPercent = ((data.decryptionTime || 0) / totalTime) * 100;
    const overheadPercent = 100 - encryptionPercent - decryptionPercent;

    return {
      labels,
      datasets: [
        {
          data: [encryptionPercent, decryptionPercent, overheadPercent],
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(156, 163, 175, 0.8)'
          ],
          borderColor: [
            'rgb(59, 130, 246)',
            'rgb(16, 185, 129)',
            'rgb(156, 163, 175)'
          ],
          borderWidth: 1
        }
      ]
    };
  };

  const prepareRadarChartData = () => {
    if (!protocol) return null;

    const data = performanceData[0] || {};
    const labels = ['Speed', 'Security', 'Efficiency', 'Reliability', 'Memory'];
    
    // Calculate scores (0-100)
    const speedScore = Math.min(100, 100 - (data.totalTime / 100));
    const securityScore = 80; // Would come from security analysis
    const efficiencyScore = Math.min(100, (data.throughput || 0) / 10000);
    const reliabilityScore = data.integrityVerified ? 100 : 0;
    const memoryScore = Math.max(0, 100 - ((data.memoryUsage?.heapUsed || 0) / 1048576));

    return {
      labels,
      datasets: [
        {
          label: protocol,
          data: [speedScore, securityScore, efficiencyScore, reliabilityScore, memoryScore],
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: 'rgb(59, 130, 246)',
          pointBackgroundColor: 'rgb(59, 130, 246)',
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: 'rgb(59, 130, 246)'
        }
      ]
    };
  };

  const prepareComparisonChartData = () => {
    if (protocol || !comparisonData) return null;

    const protocols = Object.keys(comparisonData);
    if (protocols.length === 0) return null;

    const avgThroughputs = protocols.map(protocol => {
      const items = comparisonData[protocol];
      const avg = items.reduce((sum, item) => sum + (item.throughput || 0), 0) / items.length;
      return avg / 1024; // Convert to KB/s
    });

    const avgTimes = protocols.map(protocol => {
      const items = comparisonData[protocol];
      const avg = items.reduce((sum, item) => sum + (item.totalTime || 0), 0) / items.length;
      return avg;
    });

    return {
      labels: protocols,
      datasets: [
        {
          type: 'bar',
          label: 'Throughput (KB/s)',
          data: avgThroughputs,
          backgroundColor: 'rgba(16, 185, 129, 0.7)',
          borderColor: 'rgb(16, 185, 129)',
          borderWidth: 1,
          yAxisID: 'y'
        },
        {
          type: 'line',
          label: 'Time (ms)',
          data: avgTimes,
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          fill: true,
          tension: 0.4,
          yAxisID: 'y1'
        }
      ]
    };
  };

  const getChartData = () => {
    if (protocol) {
      switch (chartType) {
        case 'line': return prepareLineChartData();
        case 'bar': return prepareBarChartData();
        case 'doughnut': return prepareDoughnutChartData();
        case 'radar': return prepareRadarChartData();
        default: return prepareLineChartData();
      }
    } else {
      return prepareComparisonChartData();
    }
  };

  const getChartOptions = () => {
    const baseOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
        },
        title: {
          display: true,
          text: protocol 
            ? `${protocol} Performance Analysis` 
            : 'Protocol Comparison',
          font: {
            size: 16
          }
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              if (context.parsed.y !== null) {
                const value = context.parsed.y;
                if (label.includes('Throughput')) {
                  label += value.toFixed(2) + ' KB/s';
                } else if (label.includes('Memory')) {
                  label += value.toFixed(2) + ' MB';
                } else if (label.includes('Time')) {
                  label += value.toFixed(2) + ' ms';
                } else if (context.chart.data.labels[context.dataIndex] === 'CPU Usage') {
                  label += value.toFixed(2) + ' ms';
                } else {
                  label += value.toFixed(2);
                }
              }
              return label;
            }
          }
        }
      },
      scales: protocol ? {} : {
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          title: {
            display: true,
            text: 'Throughput (KB/s)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          title: {
            display: true,
            text: 'Time (ms)'
          },
          grid: {
            drawOnChartArea: false
          }
        }
      },
      interaction: {
        intersect: false,
        mode: 'nearest'
      }
    };

    if (chartType === 'radar') {
      return {
        ...baseOptions,
        scales: {
          r: {
            angleLines: {
              display: true
            },
            suggestedMin: 0,
            suggestedMax: 100,
            ticks: {
              stepSize: 20
            }
          }
        }
      };
    }

    if (chartType === 'doughnut') {
      return {
        ...baseOptions,
        cutout: '60%'
      };
    }

    return baseOptions;
  };

  const chartTypes = [
    { id: 'line', name: 'Line Chart', icon: LineChart },
    { id: 'bar', name: 'Bar Chart', icon: BarChart3 },
    { id: 'doughnut', name: 'Doughnut Chart', icon: PieChartIcon },
    { id: 'radar', name: 'Radar Chart', icon: RadarIcon }
  ];

  const timeFilters = [
    { value: '1h', label: '1 Hour' },
    { value: '24h', label: '24 Hours' },
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: 'all', label: 'All Time' }
  ];

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-8 flex justify-center items-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading performance data...</p>
        </div>
      </div>
    );
  }

  const chartData = getChartData();
  const chartOptions = getChartOptions();

  if (!chartData) {
    return (
      <div className="bg-white rounded-xl shadow-md p-8 flex justify-center items-center h-96">
        <div className="text-center">
          <Cpu className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No performance data available</p>
          <p className="text-gray-500 text-sm mt-2">Run some tests to see performance metrics</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    switch (chartType) {
      case 'line':
        return <Line ref={chartRef} data={chartData} options={chartOptions} />;
      case 'bar':
        return <Bar ref={chartRef} data={chartData} options={chartOptions} />;
      case 'doughnut':
        return <Doughnut ref={chartRef} data={chartData} options={chartOptions} />;
      case 'radar':
        return <Radar ref={chartRef} data={chartData} options={chartOptions} />;
      default:
        return <Line ref={chartRef} data={chartData} options={chartOptions} />;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md">
      
      {/* Chart Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {protocol ? `${protocol} Performance` : 'Protocol Comparison'}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Visual analysis of encryption protocol performance
            </p>
          </div>
          
          <div className="flex space-x-4">
            {/* Time Filter */}
            <div>
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {timeFilters.map(filter => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Chart Type Selector */}
            <div className="flex space-x-2">
              {chartTypes.map(type => (
                <button
                  key={type.id}
                  onClick={() => setChartType(type.id)}
                  className={`flex items-center justify-center w-10 h-10 rounded-lg transition-colors ${
                    chartType === type.id
                      ? 'bg-blue-100 text-blue-700 border border-blue-300'
                      : 'border border-gray-300 hover:bg-gray-100'
                  }`}
                  title={type.name}
                >
                  <type.icon className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chart Container */}
      <div className="p-6">
        <div className="h-96">
          {renderChart()}
        </div>

        {/* Performance Summary */}
        {protocol && performanceData[0] && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <TrendingUp className="h-5 w-5 text-blue-500 mr-2" />
                <span className="text-sm font-medium text-gray-900">Throughput</span>
              </div>
              <div className="mt-2 text-2xl font-bold text-gray-900">
                {((performanceData[0].throughput || 0) / 1024).toFixed(2)} KB/s
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <Timer className="h-5 w-5 text-green-500 mr-2" />
                <span className="text-sm font-medium text-gray-900">Total Time</span>
              </div>
              <div className="mt-2 text-2xl font-bold text-gray-900">
                {(performanceData[0].totalTime || 0).toFixed(2)} ms
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <Cpu className="h-5 w-5 text-purple-500 mr-2" />
                <span className="text-sm font-medium text-gray-900">CPU Usage</span>
              </div>
              <div className="mt-2 text-2xl font-bold text-gray-900">
                {(performanceData[0].cpuUsage?.total || 0).toFixed(2)} ms
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <HardDrive className="h-5 w-5 text-orange-500 mr-2" />
                <span className="text-sm font-medium text-gray-900">Memory</span>
              </div>
              <div className="mt-2 text-2xl font-bold text-gray-900">
                {((performanceData[0].memoryUsage?.heapUsed || 0) / 1048576).toFixed(2)} MB
              </div>
            </div>
          </div>
        )}

        {/* Comparison Summary */}
        {!protocol && comparisonData && (
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Protocol Rankings</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Protocol
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Avg Throughput
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Avg Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tests
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Success Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Object.entries(comparisonData).map(([protocol, items]) => {
                    const avgThroughput = items.reduce((sum, item) => sum + (item.throughput || 0), 0) / items.length;
                    const avgTime = items.reduce((sum, item) => sum + (item.totalTime || 0), 0) / items.length;
                    const successRate = (items.filter(item => item.integrityVerified !== false).length / items.length) * 100;
                    
                    return (
                      <tr key={protocol} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Cpu className="h-5 w-5 text-blue-500 mr-2" />
                            <span className="font-medium text-gray-900">{protocol}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-gray-900">
                            {(avgThroughput / 1024).toFixed(2)} KB/s
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-gray-900">
                            {avgTime.toFixed(2)} ms
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-gray-900">
                            {items.length}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            successRate >= 90
                              ? 'bg-green-100 text-green-800'
                              : successRate >= 70
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {successRate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Chart Controls */}
        <div className="mt-8 flex justify-between items-center">
          <div className="text-sm text-gray-500">
            {protocol 
              ? `Showing performance data for ${protocol}`
              : `Comparing ${Object.keys(comparisonData).length} protocols`
            }
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => chartRef.current?.resetZoom()}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset Zoom
            </button>
            <button
              onClick={() => {
                if (chartRef.current) {
                  const link = document.createElement('a');
                  link.download = `chart-${protocol || 'comparison'}.png`;
                  link.href = chartRef.current.toBase64Image();
                  link.click();
                }
              }}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Chart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerformanceChart;