class PerformanceResult {
  constructor(data) {
    this.id = data.id || Date.now().toString() + Math.random().toString(36).substr(2, 9);
    this.protocol = data.protocol;
    this.testType = data.testType || 'encryption';
    this.dataSize = data.dataSize || 1024;
    this.iterations = data.iterations || 1;
    
    // Performance metrics
    this.encryptionTime = data.encryptionTime || 0;
    this.decryptionTime = data.decryptionTime || 0;
    this.totalTime = data.totalTime || 0;
    this.throughput = data.throughput || 0;
    
    // Resource usage
    this.cpuUsage = data.cpuUsage || {
      user: 0,
      system: 0,
      total: 0
    };
    
    this.memoryUsage = data.memoryUsage || {
      rss: 0,
      heapTotal: 0,
      heapUsed: 0,
      external: 0
    };
    
    // Network metrics (if applicable)
    this.networkMetrics = data.networkMetrics || {
      latency: 0,
      packetLoss: 0,
      bandwidth: 0,
      transmissionTime: 0
    };
    
    // Accuracy metrics
    this.integrityVerified = data.integrityVerified || false;
    this.errorRate = data.errorRate || 0;
    this.successRate = data.successRate || 100;
    
    // Metadata
    this.timestamp = data.timestamp || new Date().toISOString();
    this.environment = data.environment || {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      memory: process.memoryUsage()
    };
    this.tags = data.tags || [];
    this.notes = data.notes || '';
  }

  calculateThroughput() {
    if (this.totalTime > 0) {
      this.throughput = (this.dataSize / this.totalTime) * 1000; // bytes per second
    }
    return this.throughput;
  }

  calculateSuccessRate(totalOperations, failedOperations) {
    this.successRate = ((totalOperations - failedOperations) / totalOperations) * 100;
    this.errorRate = 100 - this.successRate;
    return this.successRate;
  }

  getPerformanceScore() {
    // Calculate a weighted performance score (0-100)
    let score = 0;
    
    // Throughput contributes 40%
    const maxThroughput = 10000000; // 10 MB/s as maximum
    const throughputScore = Math.min((this.throughput / maxThroughput) * 100, 100);
    score += throughputScore * 0.4;
    
    // Latency contributes 30% (lower is better)
    const maxLatency = 1000; // 1000ms as maximum
    const latencyScore = Math.max(0, 100 - (this.networkMetrics.latency / maxLatency) * 100);
    score += latencyScore * 0.3;
    
    // CPU efficiency contributes 15%
    const cpuEfficiency = Math.max(0, 100 - (this.cpuUsage.total / 1000) * 10);
    score += cpuEfficiency * 0.15;
    
    // Memory efficiency contributes 15%
    const memoryEfficiency = Math.max(0, 100 - (this.memoryUsage.heapUsed / 1048576)); // 1MB = 1 point deduction
    score += memoryEfficiency * 0.15;
    
    return Math.round(Math.min(100, Math.max(0, score)));
  }

  getComparisonData(otherResult) {
    return {
      protocolA: this.protocol,
      protocolB: otherResult.protocol,
      throughputDifference: ((this.throughput - otherResult.throughput) / otherResult.throughput) * 100,
      timeDifference: ((this.totalTime - otherResult.totalTime) / otherResult.totalTime) * 100,
      memoryDifference: ((this.memoryUsage.heapUsed - otherResult.memoryUsage.heapUsed) / otherResult.memoryUsage.heapUsed) * 100,
      performanceScoreA: this.getPerformanceScore(),
      performanceScoreB: otherResult.getPerformanceScore()
    };
  }

  toJSON() {
    return {
      id: this.id,
      protocol: this.protocol,
      testType: this.testType,
      dataSize: this.dataSize,
      iterations: this.iterations,
      encryptionTime: this.encryptionTime,
      decryptionTime: this.decryptionTime,
      totalTime: this.totalTime,
      throughput: this.throughput,
      cpuUsage: this.cpuUsage,
      memoryUsage: this.memoryUsage,
      networkMetrics: this.networkMetrics,
      integrityVerified: this.integrityVerified,
      errorRate: this.errorRate,
      successRate: this.successRate,
      performanceScore: this.getPerformanceScore(),
      timestamp: this.timestamp,
      environment: this.environment,
      tags: this.tags,
      notes: this.notes
    };
  }

  static createFromEncryptionTest(testData) {
    return new PerformanceResult({
      protocol: testData.protocol,
      testType: 'encryption',
      dataSize: testData.dataSize || 1024,
      encryptionTime: testData.encryptionTime || 0,
      decryptionTime: testData.decryptionTime || 0,
      totalTime: testData.totalTime || 0,
      throughput: testData.throughput || 0,
      integrityVerified: testData.integrityVerified || false,
      timestamp: testData.timestamp || new Date().toISOString()
    });
  }

  static createFromNetworkTest(testData) {
    return new PerformanceResult({
      protocol: testData.protocol,
      testType: 'network',
      dataSize: testData.dataSize || 1024,
      networkMetrics: {
        latency: testData.latency || 0,
        packetLoss: testData.packetLoss || 0,
        bandwidth: testData.bandwidth || 0,
        transmissionTime: testData.transmissionTime || 0
      },
      encryptionTime: testData.encryptionTime || 0,
      decryptionTime: testData.decryptionTime || 0,
      success: testData.success || false,
      timestamp: testData.timestamp || new Date().toISOString()
    });
  }
}

module.exports = PerformanceResult;