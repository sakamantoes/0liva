class EncryptionTest {
  constructor(data) {
    this.id = data.id || Date.now().toString() + Math.random().toString(36).substr(2, 9);
    this.protocol = data.protocol;
    this.testName = data.testName || `Test ${new Date().toLocaleString()}`;
    this.testType = data.testType || 'performance'; // performance, security, functional
    
    // Test parameters
    this.dataSize = data.dataSize || 1024;
    this.iterations = data.iterations || 1;
    this.testData = data.testData || null;
    
    // Keys and IV
    this.keys = data.keys || {};
    this.iv = data.iv || null;
    this.tag = data.tag || null;
    
    // Results
    this.encryptionResult = data.encryptionResult || {
      encryptedData: null,
      encryptionTime: 0,
      success: false
    };
    
    this.decryptionResult = data.decryptionResult || {
      decryptedData: null,
      decryptionTime: 0,
      success: false
    };
    
    // Performance metrics
    this.performanceMetrics = data.performanceMetrics || {
      encryptionTime: 0,
      decryptionTime: 0,
      totalTime: 0,
      throughput: 0,
      cpuUsage: { user: 0, system: 0, total: 0 },
      memoryUsage: { rss: 0, heapTotal: 0, heapUsed: 0 }
    };
    
    // Security metrics
    this.securityMetrics = data.securityMetrics || {
      integrityVerified: false,
      errorRate: 0,
      vulnerabilityScan: { passed: false, issues: [] }
    };
    
    // Network metrics (if applicable)
    this.networkMetrics = data.networkMetrics || {
      latency: 0,
      packetLoss: 0,
      bandwidth: 0,
      transmissionTime: 0
    };
    
    // Test status
    this.status = data.status || 'pending'; // pending, running, completed, failed
    this.error = data.error || null;
    this.retryCount = data.retryCount || 0;
    
    // Metadata
    this.timestamp = data.timestamp || new Date().toISOString();
    this.completedAt = data.completedAt || null;
    this.duration = data.duration || 0;
    this.environment = data.environment || {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch
    };
    this.tags = data.tags || [];
    this.notes = data.notes || '';
  }

  startTest() {
    this.status = 'running';
    this.timestamp = new Date().toISOString();
  }

  completeTest(results) {
    this.status = 'completed';
    this.completedAt = new Date().toISOString();
    
    if (results) {
      // Update with results
      if (results.encryptionResult) {
        this.encryptionResult = results.encryptionResult;
      }
      if (results.decryptionResult) {
        this.decryptionResult = results.decryptionResult;
      }
      if (results.performanceMetrics) {
        this.performanceMetrics = results.performanceMetrics;
      }
      if (results.securityMetrics) {
        this.securityMetrics = results.securityMetrics;
      }
      if (results.networkMetrics) {
        this.networkMetrics = results.networkMetrics;
      }
    }
    
    // Calculate duration
    const start = new Date(this.timestamp);
    const end = new Date(this.completedAt);
    this.duration = end - start;
    
    // Calculate throughput
    if (this.performanceMetrics.totalTime > 0) {
      this.performanceMetrics.throughput = 
        (this.dataSize / this.performanceMetrics.totalTime) * 1000;
    }
    
    // Verify integrity
    if (this.encryptionResult.success && this.decryptionResult.success) {
      this.securityMetrics.integrityVerified = 
        this.testData === this.decryptionResult.decryptedData;
    }
  }

  failTest(error) {
    this.status = 'failed';
    this.error = error.message || error.toString();
    this.completedAt = new Date().toISOString();
    
    // Calculate duration
    const start = new Date(this.timestamp);
    const end = new Date(this.completedAt);
    this.duration = end - start;
  }

  retryTest() {
    this.retryCount++;
    this.status = 'pending';
    this.error = null;
  }

  getTestSummary() {
    return {
      id: this.id,
      protocol: this.protocol,
      testName: this.testName,
      testType: this.testType,
      status: this.status,
      dataSize: this.dataSize,
      performance: {
        totalTime: this.performanceMetrics.totalTime,
        throughput: this.performanceMetrics.throughput,
        encryptionTime: this.performanceMetrics.encryptionTime,
        decryptionTime: this.performanceMetrics.decryptionTime
      },
      security: {
        integrityVerified: this.securityMetrics.integrityVerified,
        errorRate: this.securityMetrics.errorRate
      },
      timestamp: this.timestamp,
      duration: this.duration,
      success: this.status === 'completed' && this.securityMetrics.integrityVerified
    };
  }

  getDetailedResults() {
    return {
      testConfig: {
        protocol: this.protocol,
        testType: this.testType,
        dataSize: this.dataSize,
        iterations: this.iterations,
        environment: this.environment
      },
      encryption: {
        success: this.encryptionResult.success,
        time: this.encryptionResult.encryptionTime,
        dataSize: this.encryptionResult.encryptedData?.length || 0
      },
      decryption: {
        success: this.decryptionResult.success,
        time: this.decryptionResult.decryptionTime,
        matchesOriginal: this.securityMetrics.integrityVerified
      },
      performance: this.performanceMetrics,
      security: this.securityMetrics,
      network: this.networkMetrics,
      status: {
        overall: this.status,
        error: this.error,
        retryCount: this.retryCount,
        duration: this.duration
      }
    };
  }

  toJSON() {
    return {
      id: this.id,
      protocol: this.protocol,
      testName: this.testName,
      testType: this.testType,
      dataSize: this.dataSize,
      iterations: this.iterations,
      testData: this.testData,
      keys: this.keys,
      iv: this.iv,
      tag: this.tag,
      encryptionResult: this.encryptionResult,
      decryptionResult: this.decryptionResult,
      performanceMetrics: this.performanceMetrics,
      securityMetrics: this.securityMetrics,
      networkMetrics: this.networkMetrics,
      status: this.status,
      error: this.error,
      retryCount: this.retryCount,
      timestamp: this.timestamp,
      completedAt: this.completedAt,
      duration: this.duration,
      environment: this.environment,
      tags: this.tags,
      notes: this.notes
    };
  }

  static createPerformanceTest(protocol, dataSize = 1024, iterations = 1) {
    return new EncryptionTest({
      protocol,
      testType: 'performance',
      dataSize,
      iterations,
      testName: `Performance Test - ${protocol} - ${dataSize} bytes`
    });
  }

  static createSecurityTest(protocol, dataSize = 1024) {
    return new EncryptionTest({
      protocol,
      testType: 'security',
      dataSize,
      testName: `Security Test - ${protocol}`
    });
  }

  static createFunctionalTest(protocol, testData) {
    return new EncryptionTest({
      protocol,
      testType: 'functional',
      testData,
      dataSize: testData?.length || 0,
      testName: `Functional Test - ${protocol}`
    });
  }
}

module.exports = EncryptionTest;