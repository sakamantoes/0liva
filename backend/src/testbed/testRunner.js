const clientSimulator = require('./clientSimulator');
const serverSimulator = require('./serverSimulator');
const encryptionService = require('../services/encryptionService');
const performanceService = require('../services/performanceService');
const database = require('../config/database');
const logger = require('../utils/logger');

class TestRunner {
  constructor() {
    this.tests = new Map();
    this.testResults = [];
  }

  async runEncryptionPerformanceTest(testConfig) {
    const testId = `encryption-${Date.now()}`;
    
    const defaultConfig = {
      protocols: ['AES-256-CBC', 'AES-256-GCM', 'ChaCha20-Poly1305'],
      dataSizes: [128, 1024, 8192, 65536],
      iterations: 100,
      saveResults: true,
      ...testConfig
    };

    logger.info(`Starting encryption performance test: ${testId}`);

    const test = {
      id: testId,
      type: 'encryption-performance',
      config: defaultConfig,
      startTime: new Date().toISOString(),
      status: 'running',
      results: []
    };

    this.tests.set(testId, test);

    try {
      for (const protocol of defaultConfig.protocols) {
        logger.info(`Testing protocol: ${protocol}`);
        
        for (const dataSize of defaultConfig.dataSizes) {
          const result = await performanceService.measureEncryptionPerformance(
            protocol,
            defaultConfig.iterations,
            [dataSize]
          );

          test.results.push({
            protocol,
            dataSize,
            result: result[0] || result
          });

          // Add small delay between tests
          await this.delay(100);
        }
      }

      test.status = 'completed';
      test.endTime = new Date().toISOString();
      test.duration = new Date(test.endTime) - new Date(test.startTime);

      // Generate summary
      test.summary = this.generateEncryptionTestSummary(test.results);

      if (defaultConfig.saveResults) {
        await database.insert('encryption_tests.json', {
          testId,
          type: 'performance',
          config: defaultConfig,
          results: test.results,
          summary: test.summary,
          timestamp: test.startTime,
          duration: test.duration
        });
      }

      this.testResults.push(test);
      logger.info(`Encryption performance test completed: ${testId}`);

      return test;

    } catch (error) {
      test.status = 'failed';
      test.error = error.message;
      test.endTime = new Date().toISOString();
      
      logger.error(`Encryption performance test failed: ${error.message}`);
      throw error;
    } finally {
      this.tests.delete(testId);
    }
  }

  async runNetworkEncryptionTest(testConfig) {
    const testId = `network-${Date.now()}`;
    
    const defaultConfig = {
      serverPort: 8080,
      serverProtocol: 'TCP',
      serverEncryption: 'AES-256-GCM',
      clientCount: 5,
      requestsPerClient: 20,
      dataSize: 1024,
      networkConditions: {
        latency: 100,
        packetLoss: 0,
        bandwidth: 1000000
      },
      ...testConfig
    };

    logger.info(`Starting network encryption test: ${testId}`);

    const test = {
      id: testId,
      type: 'network-encryption',
      config: defaultConfig,
      startTime: new Date().toISOString(),
      status: 'running',
      server: null,
      clients: [],
      results: []
    };

    this.tests.set(testId, test);

    try {
      // Start test server
      logger.info(`Starting test server on port ${defaultConfig.serverPort}`);
      test.server = await serverSimulator.startServer({
        port: defaultConfig.serverPort,
        protocol: defaultConfig.serverProtocol,
        encryption: defaultConfig.serverEncryption,
        ssl: defaultConfig.serverProtocol === 'TLS'
      });

      // Apply network conditions
      if (defaultConfig.networkConditions.latency > 0 || 
          defaultConfig.networkConditions.packetLoss > 0) {
        await clientSimulator.simulateNetworkConditions(
          defaultConfig.networkConditions
        );
      }

      // Configure clients
      const clientConfigs = Array.from({ length: defaultConfig.clientCount }, (_, i) => ({
        host: 'localhost',
        port: defaultConfig.serverPort,
        protocol: defaultConfig.serverProtocol,
        encryption: defaultConfig.serverEncryption,
        dataSize: defaultConfig.dataSize,
        iterations: defaultConfig.requestsPerClient,
        delayBetweenRequests: 50
      }));

      // Run clients
      logger.info(`Starting ${defaultConfig.clientCount} concurrent clients`);
      const clientResults = await clientSimulator.simulateConcurrentClients(
        {
          host: 'localhost',
          port: defaultConfig.serverPort
        },
        clientConfigs
      );

      test.clients = clientResults;
      test.results = clientResults;

      // Calculate test statistics
      test.summary = this.calculateNetworkTestSummary(clientResults);
      test.endTime = new Date().toISOString();
      test.duration = new Date(test.endTime) - new Date(test.startTime);

      // Save results
      await database.insert('network_simulations.json', {
        testId,
        type: 'network-encryption',
        config: defaultConfig,
        results: test.results,
        summary: test.summary,
        timestamp: test.startTime,
        duration: test.duration
      });

      this.testResults.push(test);
      logger.info(`Network encryption test completed: ${testId}`);

      return test;

    } catch (error) {
      test.status = 'failed';
      test.error = error.message;
      test.endTime = new Date().toISOString();
      
      logger.error(`Network encryption test failed: ${error.message}`);
      throw error;
    } finally {
      // Cleanup
      if (test.server) {
        await serverSimulator.stopServer(
          defaultConfig.serverPort,
          defaultConfig.serverProtocol
        );
      }
      this.tests.delete(testId);
    }
  }

  async runSecurityTest(testConfig) {
    const testId = `security-${Date.now()}`;
    
    const defaultConfig = {
      protocol: 'AES-256-GCM',
      testTypes: ['integrity', 'confidentiality', 'authentication'],
      iterations: 1000,
      errorInjection: true,
      ...testConfig
    };

    logger.info(`Starting security test for ${defaultConfig.protocol}: ${testId}`);

    const test = {
      id: testId,
      type: 'security',
      config: defaultConfig,
      startTime: new Date().toISOString(),
      status: 'running',
      results: []
    };

    this.tests.set(testId, test);

    try {
      const securityResults = [];

      for (const testType of defaultConfig.testTypes) {
        logger.info(`Running ${testType} test`);
        
        const result = await this.runSecurityTestType(
          defaultConfig.protocol,
          testType,
          defaultConfig.iterations,
          defaultConfig.errorInjection
        );

        securityResults.push({
          testType,
          ...result
        });
      }

      test.results = securityResults;
      test.status = 'completed';
      test.endTime = new Date().toISOString();
      test.duration = new Date(test.endTime) - new Date(test.startTime);

      // Generate security assessment
      test.assessment = this.generateSecurityAssessment(securityResults, defaultConfig.protocol);

      // Save results
      await database.insert('encryption_tests.json', {
        testId,
        type: 'security',
        protocol: defaultConfig.protocol,
        config: defaultConfig,
        results: securityResults,
        assessment: test.assessment,
        timestamp: test.startTime,
        duration: test.duration
      });

      this.testResults.push(test);
      logger.info(`Security test completed: ${testId}`);

      return test;

    } catch (error) {
      test.status = 'failed';
      test.error = error.message;
      test.endTime = new Date().toISOString();
      
      logger.error(`Security test failed: ${error.message}`);
      throw error;
    } finally {
      this.tests.delete(testId);
    }
  }

  async runSecurityTestType(protocol, testType, iterations, errorInjection) {
    const results = {
      totalTests: iterations,
      passed: 0,
      failed: 0,
      vulnerabilities: [],
      startTime: new Date().toISOString()
    };

    for (let i = 0; i < iterations; i++) {
      try {
        const testData = crypto.randomBytes(1024).toString('base64');
        const keys = encryptionService.generateKey(protocol);
        
        let passed = false;

        switch (testType) {
          case 'integrity':
            passed = await this.testIntegrity(protocol, testData, keys);
            break;
          case 'confidentiality':
            passed = await this.testConfidentiality(protocol, testData, keys);
            break;
          case 'authentication':
            passed = await this.testAuthentication(protocol, testData, keys);
            break;
        }

        // Error injection test
        if (errorInjection && i % 10 === 0) {
          const errorResult = await this.injectErrors(protocol, testData, keys, testType);
          if (!errorResult.passed) {
            results.vulnerabilities.push({
              iteration: i,
              type: 'error_injection',
              description: errorResult.description
            });
          }
        }

        if (passed) {
          results.passed++;
        } else {
          results.failed++;
        }

      } catch (error) {
        results.failed++;
        results.vulnerabilities.push({
          iteration: i,
          type: 'exception',
          error: error.message
        });
      }
    }

    results.endTime = new Date().toISOString();
    results.successRate = (results.passed / results.totalTests) * 100;

    return results;
  }

  async testIntegrity(protocol, data, keys) {
    const encryptResult = encryptionService.encrypt(protocol, data, keys.key, keys.iv);
    const decryptResult = encryptionService.decrypt(
      protocol,
      encryptResult.encryptedData,
      keys.key,
      keys.iv,
      encryptResult.tag
    );

    return data === decryptResult.decryptedData;
  }

  async testConfidentiality(protocol, data, keys) {
    // Test that same plaintext with different IV produces different ciphertext
    const encryptResult1 = encryptionService.encrypt(protocol, data, keys.key, keys.iv);
    
    const newIv = crypto.randomBytes(keys.iv.length);
    const encryptResult2 = encryptionService.encrypt(protocol, data, keys.key, newIv);

    return encryptResult1.encryptedData !== encryptResult2.encryptedData;
  }

  async testAuthentication(protocol, data, keys) {
    if (!protocol.includes('GCM') && protocol !== 'ChaCha20-Poly1305') {
      // Only authenticated encryption modes support this test
      return true;
    }

    const encryptResult = encryptionService.encrypt(protocol, data, keys.key, keys.iv);
    
    // Tamper with the ciphertext
    const tamperedCiphertext = Buffer.from(encryptResult.encryptedData, 'base64');
    tamperedCiphertext[0] ^= 0x01; // Flip one bit
    
    try {
      encryptionService.decrypt(
        protocol,
        tamperedCiphertext.toString('base64'),
        keys.key,
        keys.iv,
        encryptResult.tag
      );
      return false; // Should have thrown an error
    } catch (error) {
      return true; // Correctly rejected tampered data
    }
  }

  async injectErrors(protocol, data, keys, testType) {
    const errors = [
      {
        type: 'invalid_key',
        action: () => encryptionService.encrypt(protocol, data, 'invalid_key', keys.iv)
      },
      {
        type: 'invalid_iv',
        action: () => encryptionService.encrypt(protocol, data, keys.key, 'invalid_iv')
      },
      {
        type: 'modified_ciphertext',
        action: async () => {
          const encryptResult = encryptionService.encrypt(protocol, data, keys.key, keys.iv);
          const modified = Buffer.from(encryptResult.encryptedData, 'base64');
          modified[Math.floor(Math.random() * modified.length)] ^= 0xFF;
          
          return encryptionService.decrypt(
            protocol,
            modified.toString('base64'),
            keys.key,
            keys.iv,
            encryptResult.tag
          );
        }
      }
    ];

    const error = errors[Math.floor(Math.random() * errors.length)];
    
    try {
      await error.action();
      return {
        passed: false,
        description: `Should have failed on ${error.type} but didn't`
      };
    } catch {
      return {
        passed: true,
        description: `Correctly handled ${error.type}`
      };
    }
  }

  async runLoadTest(testConfig) {
    const testId = `load-${Date.now()}`;
    
    const defaultConfig = {
      serverPort: 8081,
      serverProtocol: 'TCP',
      serverEncryption: 'AES-256-GCM',
      concurrentUsers: 50,
      duration: 60,
      rampUpTime: 10,
      requestsPerUser: 100,
      dataSize: 2048,
      ...testConfig
    };

    logger.info(`Starting load test: ${testId}`);

    const test = {
      id: testId,
      type: 'load',
      config: defaultConfig,
      startTime: new Date().toISOString(),
      status: 'running',
      server: null,
      loadResults: null
    };

    this.tests.set(testId, test);

    try {
      // Start server
      test.server = await serverSimulator.startServer({
        port: defaultConfig.serverPort,
        protocol: defaultConfig.serverProtocol,
        encryption: defaultConfig.serverEncryption
      });

      // Run load test
      test.loadResults = await clientSimulator.simulateLoadTest(
        {
          host: 'localhost',
          port: defaultConfig.serverPort,
          protocol: defaultConfig.serverProtocol,
          encryption: defaultConfig.serverEncryption
        },
        {
          concurrentUsers: defaultConfig.concurrentUsers,
          duration: defaultConfig.duration,
          rampUpTime: defaultConfig.rampUpTime,
          requestsPerUser: defaultConfig.requestsPerUser
        }
      );

      test.status = 'completed';
      test.endTime = new Date().toISOString();
      test.duration = new Date(test.endTime) - new Date(test.startTime);

      // Save results
      await database.insert('performance_results.json', {
        testId,
        type: 'load',
        config: defaultConfig,
        results: test.loadResults,
        timestamp: test.startTime,
        duration: test.duration
      });

      this.testResults.push(test);
      logger.info(`Load test completed: ${testId}`);

      return test;

    } catch (error) {
      test.status = 'failed';
      test.error = error.message;
      test.endTime = new Date().toISOString();
      
      logger.error(`Load test failed: ${error.message}`);
      throw error;
    } finally {
      if (test.server) {
        await serverSimulator.stopServer(
          defaultConfig.serverPort,
          defaultConfig.serverProtocol
        );
      }
      this.tests.delete(testId);
    }
  }

  async runComprehensiveTestSuite(suiteConfig) {
    const suiteId = `suite-${Date.now()}`;
    
    const defaultConfig = {
      performanceTests: true,
      networkTests: true,
      securityTests: true,
      loadTests: false,
      saveDetailedResults: true,
      ...suiteConfig
    };

    logger.info(`Starting comprehensive test suite: ${suiteId}`);

    const suite = {
      id: suiteId,
      type: 'comprehensive',
      config: defaultConfig,
      startTime: new Date().toISOString(),
      status: 'running',
      tests: [],
      summary: null
    };

    this.tests.set(suiteId, suite);

    try {
      const testResults = [];

      // Run performance tests
      if (defaultConfig.performanceTests) {
        logger.info('Running performance tests');
        const performanceTest = await this.runEncryptionPerformanceTest({
          protocols: ['AES-256-CBC', 'AES-256-GCM', 'ChaCha20-Poly1305'],
          dataSizes: [1024, 8192, 65536],
          iterations: 50,
          saveResults: defaultConfig.saveDetailedResults
        });
        testResults.push(performanceTest);
      }

      // Run network tests
      if (defaultConfig.networkTests) {
        logger.info('Running network tests');
        const networkTest = await this.runNetworkEncryptionTest({
          serverPort: 8082,
          clientCount: 10,
          requestsPerClient: 50,
          saveResults: defaultConfig.saveDetailedResults
        });
        testResults.push(networkTest);
      }

      // Run security tests
      if (defaultConfig.securityTests) {
        logger.info('Running security tests');
        const securityTest = await this.runSecurityTest({
          protocol: 'AES-256-GCM',
          testTypes: ['integrity', 'confidentiality', 'authentication'],
          iterations: 100,
          saveResults: defaultConfig.saveDetailedResults
        });
        testResults.push(securityTest);
      }

      // Run load tests
      if (defaultConfig.loadTests) {
        logger.info('Running load tests');
        const loadTest = await this.runLoadTest({
          serverPort: 8083,
          concurrentUsers: 100,
          duration: 120,
          saveResults: defaultConfig.saveDetailedResults
        });
        testResults.push(loadTest);
      }

      suite.tests = testResults;
      suite.status = 'completed';
      suite.endTime = new Date().toISOString();
      suite.duration = new Date(suite.endTime) - new Date(suite.startTime);

      // Generate suite summary
      suite.summary = this.generateSuiteSummary(testResults);

      // Save suite results
      await database.insert('reports.json', {
        testSuiteId: suiteId,
        type: 'comprehensive',
        config: defaultConfig,
        tests: testResults.map(t => ({
          id: t.id,
          type: t.type,
          status: t.status,
          duration: t.duration,
          summary: t.summary
        })),
        summary: suite.summary,
        timestamp: suite.startTime,
        duration: suite.duration
      });

      this.testResults.push(suite);
      logger.info(`Test suite completed: ${suiteId}`);

      return suite;

    } catch (error) {
      suite.status = 'failed';
      suite.error = error.message;
      suite.endTime = new Date().toISOString();
      
      logger.error(`Test suite failed: ${error.message}`);
      throw error;
    } finally {
      this.tests.delete(suiteId);
    }
  }

  generateEncryptionTestSummary(results) {
    const summary = {
      totalTests: results.length,
      protocols: {},
      overallPerformance: {
        bestProtocol: null,
        worstProtocol: null,
        averageThroughput: 0,
        averageTime: 0
      }
    };

    const protocolStats = {};

    results.forEach(item => {
      const { protocol, dataSize, result } = item;
      
      if (!protocolStats[protocol]) {
        protocolStats[protocol] = {
          tests: 0,
          totalThroughput: 0,
          totalTime: 0,
          dataSizes: new Set()
        };
      }

      const stats = protocolStats[protocol];
      stats.tests++;
      stats.totalThroughput += result.throughput || 0;
      stats.totalTime += result.totalTime || 0;
      stats.dataSizes.add(dataSize);
    });

    // Calculate protocol averages
    Object.entries(protocolStats).forEach(([protocol, stats]) => {
      summary.protocols[protocol] = {
        testCount: stats.tests,
        averageThroughput: stats.totalThroughput / stats.tests,
        averageTime: stats.totalTime / stats.tests,
        dataSizesTested: Array.from(stats.dataSizes)
      };
    });

    // Find best and worst protocols
    const protocols = Object.entries(summary.protocols);
    if (protocols.length > 0) {
      const sortedByThroughput = protocols.sort((a, b) => 
        b[1].averageThroughput - a[1].averageThroughput
      );
      
      summary.overallPerformance.bestProtocol = sortedByThroughput[0][0];
      summary.overallPerformance.worstProtocol = sortedByThroughput[sortedByThroughput.length - 1][0];
      
      const totalThroughput = protocols.reduce((sum, [_, stats]) => sum + stats.averageThroughput, 0);
      const totalTime = protocols.reduce((sum, [_, stats]) => sum + stats.averageTime, 0);
      
      summary.overallPerformance.averageThroughput = totalThroughput / protocols.length;
      summary.overallPerformance.averageTime = totalTime / protocols.length;
    }

    return summary;
  }

  calculateNetworkTestSummary(clientResults) {
    const summary = {
      totalClients: clientResults.length,
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      totalThroughput: 0,
      errorRate: 0
    };

    clientResults.forEach(result => {
      if (result && !result.error) {
        summary.totalRequests += result.iterations || 0;
        summary.successfulRequests += result.successful || 0;
        summary.failedRequests += result.failed || 0;
        summary.averageResponseTime += result.averageTime || 0;
        summary.totalThroughput += result.throughput || 0;
      }
    });

    if (summary.totalClients > 0) {
      summary.averageResponseTime /= summary.totalClients;
      summary.totalThroughput /= summary.totalClients;
      summary.errorRate = (summary.failedRequests / summary.totalRequests) * 100;
    }

    return summary;
  }

  generateSecurityAssessment(results, protocol) {
    const assessment = {
      protocol,
      overallScore: 0,
      testResults: {},
      vulnerabilities: [],
      recommendations: []
    };

    let totalScore = 0;
    let testCount = 0;

    results.forEach(result => {
      const { testType, successRate, vulnerabilities } = result;
      
      assessment.testResults[testType] = {
        successRate,
        vulnerabilities: vulnerabilities.length
      };

      totalScore += successRate;
      testCount++;

      if (vulnerabilities.length > 0) {
        assessment.vulnerabilities.push(...vulnerabilities.map(v => ({
          testType,
          ...v
        })));
      }
    });

    if (testCount > 0) {
      assessment.overallScore = totalScore / testCount;
    }

    // Generate recommendations based on scores
    if (assessment.overallScore < 80) {
      assessment.recommendations.push({
        priority: 'high',
        message: `Security score for ${protocol} is below acceptable threshold`,
        action: 'Consider using a different protocol or reviewing implementation'
      });
    }

    if (assessment.vulnerabilities.length > 0) {
      assessment.recommendations.push({
        priority: 'high',
        message: `${assessment.vulnerabilities.length} vulnerabilities detected`,
        action: 'Address identified vulnerabilities before production use'
      });
    }

    return assessment;
  }

  generateSuiteSummary(tests) {
    const summary = {
      totalTests: tests.length,
      completedTests: tests.filter(t => t.status === 'completed').length,
      failedTests: tests.filter(t => t.status === 'failed').length,
      totalDuration: 0,
      testTypes: {},
      overallStatus: 'passed'
    };

    const typeCounts = {};
    tests.forEach(test => {
      summary.totalDuration += test.duration || 0;
      
      if (!typeCounts[test.type]) {
        typeCounts[test.type] = 0;
      }
      typeCounts[test.type]++;

      if (test.status === 'failed') {
        summary.overallStatus = 'failed';
      }
    });

    summary.testTypes = typeCounts;

    return summary;
  }

  getTestStatus(testId) {
    const test = this.tests.get(testId) || 
      this.testResults.find(t => t.id === testId);
    
    if (!test) {
      return { error: 'Test not found' };
    }

    return {
      id: test.id,
      type: test.type,
      status: test.status,
      startTime: test.startTime,
      endTime: test.endTime,
      duration: test.duration,
      progress: this.calculateTestProgress(test)
    };
  }

  getAllTests() {
    const activeTests = Array.from(this.tests.values()).map(test => ({
      id: test.id,
      type: test.type,
      status: test.status,
      startTime: test.startTime,
      progress: this.calculateTestProgress(test)
    }));

    const completedTests = this.testResults.slice(-20).map(test => ({
      id: test.id,
      type: test.type,
      status: test.status,
      startTime: test.startTime,
      endTime: test.endTime,
      duration: test.duration
    }));

    return {
      active: activeTests,
      recent: completedTests,
      totalCompleted: this.testResults.length
    };
  }

  calculateTestProgress(test) {
    if (test.status === 'completed' || test.status === 'failed') {
      return 100;
    }

    if (test.type === 'encryption-performance' && test.results) {
      const totalTests = test.config.protocols.length * test.config.dataSizes.length;
      const completedTests = test.results.length;
      return Math.round((completedTests / totalTests) * 100);
    }

    if (test.type === 'network-encryption' && test.clients) {
      const totalClients = test.config.clientCount;
      const completedClients = test.clients.length;
      return Math.round((completedClients / totalClients) * 100);
    }

    return 0;
  }

  stopTest(testId) {
    const test = this.tests.get(testId);
    
    if (!test) {
      throw new Error(`Test ${testId} not found or already completed`);
    }

    test.status = 'stopped';
    test.endTime = new Date().toISOString();
    test.duration = new Date(test.endTime) - new Date(test.startTime);

    this.tests.delete(testId);
    this.testResults.push(test);

    logger.info(`Test stopped: ${testId}`);
    
    return test;
  }

  clearTestResults() {
    const count = this.testResults.length;
    this.testResults = [];
    logger.info(`Cleared ${count} test results`);
    
    return { cleared: count };
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new TestRunner();