import api from './api';

class EncryptionService {
  // Get all supported protocols
  async getSupportedProtocols() {
    try {
      const response = await api.get('/encryption/protocols');
      return response.data.protocols || [];
    } catch (error) {
      console.error('Error fetching protocols:', error);
      throw error;
    }
  }

  // Test a specific protocol
  async testProtocol(protocol, dataSize = 1024) {
    try {
      const response = await api.post('/encryption/test', {
        protocol,
        dataSize
      });
      return response.data;
    } catch (error) {
      console.error('Error testing protocol:', error);
      throw error;
    }
  }

  // Run comparative analysis
  async runComparativeAnalysis() {
    try {
      const response = await api.post('/encryption/analyze');
      return response.data;
    } catch (error) {
      console.error('Error running comparative analysis:', error);
      throw error;
    }
  }

  // Encrypt data
  async encryptData(protocol, data, key, iv = null) {
    try {
      const response = await api.post('/encryption/encrypt', {
        protocol,
        data,
        key,
        iv
      });
      return response.data;
    } catch (error) {
      console.error('Error encrypting data:', error);
      throw error;
    }
  }

  // Decrypt data
  async decryptData(protocol, encryptedData, key, iv = null, tag = null) {
    try {
      const response = await api.post('/encryption/decrypt', {
        protocol,
        encryptedData,
        key,
        iv,
        tag
      });
      return response.data;
    } catch (error) {
      console.error('Error decrypting data:', error);
      throw error;
    }
  }

  // Generate keys for a protocol
  async generateKeys(protocol, encoding = 'base64') {
    try {
      const response = await api.post('/encryption/generate-keys', {
        protocol,
        encoding
      });
      return response.data;
    } catch (error) {
      console.error('Error generating keys:', error);
      throw error;
    }
  }

  // Get test history
  async getTestHistory(limit = 50) {
    try {
      const response = await api.get('/encryption/history');
      const data = response.data || [];
      return data.slice(0, limit);
    } catch (error) {
      console.error('Error fetching test history:', error);
      throw error;
    }
  }

  // Measure performance
  async measurePerformance(protocol, iterations = 100, dataSizes = [1024, 8192]) {
    try {
      const response = await api.post('/performance/measure', {
        protocol,
        iterations,
        dataSizes
      });
      return response.data;
    } catch (error) {
      console.error('Error measuring performance:', error);
      throw error;
    }
  }

  // Run comprehensive benchmark
  async runBenchmark() {
    try {
      const response = await api.post('/performance/benchmark');
      return response.data;
    } catch (error) {
      console.error('Error running benchmark:', error);
      throw error;
    }
  }

  // Simulate network transmission
  async simulateNetwork(protocol, data, options = {}) {
    try {
      const response = await api.post('/performance/simulate-network', {
        protocol,
        data,
        options
      });
      return response.data;
    } catch (error) {
      console.error('Error simulating network:', error);
      throw error;
    }
  }

  // Get system metrics
  async getSystemMetrics() {
    try {
      const response = await api.get('/performance/system-metrics');
      return response.data;
    } catch (error) {
      console.error('Error fetching system metrics:', error);
      throw error;
    }
  }

  // Generate performance report
  async generatePerformanceReport(startDate, endDate, format = 'json') {
    try {
      const response = await api.get('/reports/performance', {
        params: {
          startDate,
          endDate,
          format
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error generating performance report:', error);
      throw error;
    }
  }

  // Generate comparative report
  async generateComparativeReport(protocols, format = 'json') {
    try {
      const response = await api.post('/reports/comparative', {
        protocols,
        format
      });
      return response.data;
    } catch (error) {
      console.error('Error generating comparative report:', error);
      throw error;
    }
  }

  // Generate security analysis
  async generateSecurityAnalysis(protocol = null) {
    try {
      const response = await api.get('/reports/security-analysis', {
        params: { protocol }
      });
      return response.data;
    } catch (error) {
      console.error('Error generating security analysis:', error);
      throw error;
    }
  }

  // Generate summary report
  async generateSummaryReport() {
    try {
      const response = await api.get('/reports/summary');
      return response.data;
    } catch (error) {
      console.error('Error generating summary report:', error);
      throw error;
    }
  }

  // Export data
  async exportData(dataType, format = 'json') {
    try {
      const response = await api.get('/reports/export', {
        params: { dataType, format }
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }

  // Helper method to generate test data
  generateTestData(size) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < size; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Format bytes to human readable format
  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  // Format bits to human readable format
  formatBits(bits, decimals = 2) {
    if (bits === 0) return '0 bps';
    
    const k = 1000;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps'];
    
    const i = Math.floor(Math.log(bits) / Math.log(k));
    
    return parseFloat((bits / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  // Calculate encryption efficiency score
  calculateEfficiencyScore(encryptionTime, dataSize) {
    if (encryptionTime <= 0) return 0;
    
    // Higher score for faster encryption with larger data
    const throughput = (dataSize / encryptionTime) * 1000; // Bytes per second
    const score = Math.min(100, (throughput / 10000) * 100); // Normalize to 0-100
    
    return Math.round(score);
  }

  // Calculate security score based on protocol
  calculateSecurityScore(protocol) {
    const scores = {
      'AES-256-GCM': 95,
      'AES-128-GCM': 90,
      'ChaCha20-Poly1305': 92,
      'AES-256-CBC': 85,
      'AES-128-CBC': 80,
      'AES-192-CBC': 82,
      'RSA-OAEP': 88,
      'RSA-PKCS1': 70,
      '3DES-CBC': 40,
      'DES-CBC': 20
    };
    
    return scores[protocol] || 50;
  }

  // Validate encryption parameters
  validateEncryptionParams(protocol, data, key) {
    const errors = [];
    
    if (!protocol) {
      errors.push('Protocol is required');
    }
    
    if (!data) {
      errors.push('Data is required');
    }
    
    if (!key) {
      errors.push('Key is required');
    }
    
    if (protocol && protocol.includes('GCM') && data && data.length > 65536) {
      errors.push('GCM mode has data size limitations');
    }
    
    return errors;
  }

  // Get protocol recommendations based on requirements
  getProtocolRecommendations(requirements = {}) {
    const { 
      security = 'high', 
      performance = 'balanced', 
      compatibility = 'modern' 
    } = requirements;
    
    let recommendations = [];
    
    if (security === 'highest' && performance === 'high') {
      recommendations = ['AES-256-GCM', 'ChaCha20-Poly1305'];
    } else if (security === 'high' && compatibility === 'legacy') {
      recommendations = ['AES-256-CBC', 'AES-192-CBC'];
    } else if (performance === 'highest') {
      recommendations = ['ChaCha20-Poly1305', 'AES-128-GCM'];
    } else if (compatibility === 'universal') {
      recommendations = ['AES-256-CBC', 'AES-128-CBC'];
    } else {
      recommendations = ['AES-256-GCM', 'AES-128-GCM', 'ChaCha20-Poly1305'];
    }
    
    return recommendations;
  }

  // Create performance comparison chart data
  createComparisonChartData(results) {
    const labels = results.map(r => r.protocol);
    const encryptionTimes = results.map(r => r.encryptionTime || 0);
    const decryptionTimes = results.map(r => r.decryptionTime || 0);
    const throughputs = results.map(r => r.throughput || 0);
    
    return {
      labels,
      datasets: [
        {
          label: 'Encryption Time (ms)',
          data: encryptionTimes,
          backgroundColor: 'rgba(59, 130, 246, 0.5)',
          borderColor: 'rgb(59, 130, 246)',
          borderWidth: 1
        },
        {
          label: 'Decryption Time (ms)',
          data: decryptionTimes,
          backgroundColor: 'rgba(16, 185, 129, 0.5)',
          borderColor: 'rgb(16, 185, 129)',
          borderWidth: 1
        },
        {
          label: 'Throughput (KB/s)',
          data: throughputs.map(t => t / 1024),
          backgroundColor: 'rgba(245, 158, 11, 0.5)',
          borderColor: 'rgb(245, 158, 11)',
          borderWidth: 1,
          yAxisID: 'y1'
        }
      ]
    };
  }
}

export default new EncryptionService();