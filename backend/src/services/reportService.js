const database = require('../config/database');
const ProtocolConfig = require('../models/ProtocolConfig');
const logger = require('../utils/logger');

class ReportService {
  constructor() {
    this.reportTemplates = {
      performance: this.generatePerformanceReport.bind(this),
      comparative: this.generateComparativeReport.bind(this),
      security: this.generateSecurityAnalysis.bind(this),
      summary: this.generateSummaryReport.bind(this)
    };
  }

  async generatePerformanceReport(filter = {}, format = 'json') {
    try {
      logger.info(`Generating performance report (format: ${format})`);
      
      // Get performance results from database
      const allResults = await database.read('performance_results.json');
      
      // Apply filters
      let filteredResults = allResults;
      if (filter.timestamp) {
        if (filter.timestamp.$gte) {
          filteredResults = filteredResults.filter(r => 
            new Date(r.timestamp) >= new Date(filter.timestamp.$gte)
          );
        }
        if (filter.timestamp.$lte) {
          filteredResults = filteredResults.filter(r => 
            new Date(r.timestamp) <= new Date(filter.timestamp.$lte)
          );
        }
      }

      // Group by protocol
      const groupedResults = this.groupResultsByProtocol(filteredResults);
      
      // Calculate statistics
      const statistics = this.calculateStatistics(groupedResults);
      
      // Generate recommendations
      const recommendations = this.generateRecommendations(statistics);
      
      const report = {
        metadata: {
          title: 'Encryption Protocol Performance Report',
          generatedAt: new Date().toISOString(),
          period: {
            start: filter.timestamp?.$gte || 'Beginning',
            end: filter.timestamp?.$lte || 'Now'
          },
          totalTests: filteredResults.length,
          protocolsAnalyzed: Object.keys(groupedResults).length
        },
        summary: statistics.summary,
        detailedAnalysis: statistics.detailed,
        recommendations,
        rawData: format === 'json' ? filteredResults.slice(0, 100) : undefined // Limit in JSON
      };

      // Store report
      await database.insert('reports.json', {
        ...report,
        type: 'performance',
        format
      });

      if (format === 'csv') {
        return this.convertToCSV(report);
      }

      if (format === 'pdf') {
        return this.convertToPDF(report);
      }

      return report;
    } catch (error) {
      logger.error('Error generating performance report:', error);
      throw error;
    }
  }

  async generateComparativeReport(protocols, format = 'json') {
    try {
      logger.info(`Generating comparative report for protocols: ${protocols.join(', ')}`);
      
      // Get performance results for specified protocols
      const allResults = await database.read('performance_results.json');
      const protocolResults = protocols.map(protocol => ({
        protocol,
        results: allResults.filter(r => r.protocol === protocol)
      }));

      // Compare protocols
      const comparison = this.compareProtocols(protocolResults);
      
      // Get protocol configurations
      const protocolConfigs = protocols.map(protocol => ({
        protocol,
        config: ProtocolConfig.getConfig(protocol)
      }));

      const report = {
        metadata: {
          title: 'Encryption Protocol Comparative Analysis',
          generatedAt: new Date().toISOString(),
          protocolsCompared: protocols,
          totalDataPoints: protocolResults.reduce((sum, p) => sum + p.results.length, 0)
        },
        protocolConfigurations: protocolConfigs,
        performanceComparison: comparison.performance,
        securityComparison: comparison.security,
        resourceUsageComparison: comparison.resources,
        recommendations: comparison.recommendations,
        winner: comparison.winner,
        scorecard: comparison.scorecard
      };

      // Store report
      await database.insert('reports.json', {
        ...report,
        type: 'comparative',
        format
      });

      if (format === 'csv') {
        return this.convertComparisonToCSV(report);
      }

      return report;
    } catch (error) {
      logger.error('Error generating comparative report:', error);
      throw error;
    }
  }

  async generateSecurityAnalysis(protocol = null) {
    try {
      logger.info(`Generating security analysis${protocol ? ` for ${protocol}` : ''}`);
      
      let protocolsToAnalyze;
      if (protocol) {
        protocolsToAnalyze = [protocol];
      } else {
        protocolsToAnalyze = Object.keys(ProtocolConfig.getAllConfigs());
      }

      const analysis = protocolsToAnalyze.map(protocol => {
        const config = ProtocolConfig.getConfig(protocol);
        if (!config) return null;

        return {
          protocol,
          ...config,
          securityAssessment: this.assessSecurity(config),
          knownVulnerabilities: this.getKnownVulnerabilities(protocol),
          bestPractices: this.getBestPractices(protocol),
          compliance: this.checkCompliance(protocol),
          riskScore: this.calculateRiskScore(config)
        };
      }).filter(Boolean);

      const report = {
        metadata: {
          title: protocol ? `Security Analysis - ${protocol}` : 'Complete Security Analysis',
          generatedAt: new Date().toISOString(),
          protocolsAnalyzed: protocolsToAnalyze.length
        },
        securityStandards: {
          nist: 'NIST SP 800-57',
          fips: 'FIPS 140-2/3',
          iso: 'ISO/IEC 19790',
          pci: 'PCI DSS'
        },
        analysis,
        overallAssessment: this.generateOverallAssessment(analysis),
        recommendations: this.generateSecurityRecommendations(analysis)
      };

      // Store report
      await database.insert('reports.json', {
        ...report,
        type: 'security',
        format: 'json'
      });

      return report;
    } catch (error) {
      logger.error('Error generating security analysis:', error);
      throw error;
    }
  }

  async generateSummaryReport() {
    try {
      logger.info('Generating summary report');
      
      // Get all data
      const [encryptionTests, performanceResults, networkSimulations] = await Promise.all([
        database.read('encryption_tests.json'),
        database.read('performance_results.json'),
        database.read('network_simulations.json')
      ]);

      // Calculate statistics
      const stats = {
        totalTests: encryptionTests.length + performanceResults.length + networkSimulations.length,
        protocolsTested: [...new Set([
          ...encryptionTests.map(t => t.protocol),
          ...performanceResults.map(r => r.protocol)
        ])],
        timeRange: {
          start: this.getEarliestTimestamp([encryptionTests, performanceResults, networkSimulations]),
          end: this.getLatestTimestamp([encryptionTests, performanceResults, networkSimulations])
        },
        successRate: this.calculateOverallSuccessRate([encryptionTests, performanceResults, networkSimulations])
      };

      // Top performers
      const topPerformers = this.identifyTopPerformers(performanceResults);

      const report = {
        metadata: {
          title: 'Encryption Evaluation System - Summary Report',
          generatedAt: new Date().toISOString(),
          reportPeriod: stats.timeRange
        },
        overview: {
          totalTests: stats.totalTests,
          uniqueProtocols: stats.protocolsTested.length,
          overallSuccessRate: stats.successRate,
          dataCollected: `${this.calculateTotalDataSize([encryptionTests, performanceResults, networkSimulations])} MB`
        },
        topPerformers,
        recentActivity: {
          last24Hours: this.getRecentActivity([encryptionTests, performanceResults, networkSimulations], 24),
          lastWeek: this.getRecentActivity([encryptionTests, performanceResults, networkSimulations], 168)
        },
        systemHealth: await this.assessSystemHealth(),
        keyInsights: this.extractKeyInsights([encryptionTests, performanceResults, networkSimulations]),
        nextSteps: this.suggestNextSteps([encryptionTests, performanceResults, networkSimulations])
      };

      // Store report
      await database.insert('reports.json', {
        ...report,
        type: 'summary',
        format: 'json'
      });

      return report;
    } catch (error) {
      logger.error('Error generating summary report:', error);
      throw error;
    }
  }

  async exportData(dataType, format = 'json') {
    try {
      logger.info(`Exporting ${dataType} data in ${format} format`);
      
      let data;
      switch (dataType) {
        case 'encryption':
          data = await database.read('encryption_tests.json');
          break;
        case 'performance':
          data = await database.read('performance_results.json');
          break;
        case 'network':
          data = await database.read('network_simulations.json');
          break;
        case 'all':
          const [encryption, performance, network] = await Promise.all([
            database.read('encryption_tests.json'),
            database.read('performance_results.json'),
            database.read('network_simulations.json')
          ]);
          data = { encryption, performance, network };
          break;
        default:
          throw new Error(`Unknown data type: ${dataType}`);
      }

      if (format === 'csv') {
        return this.convertDataToCSV(data, dataType);
      }

      return {
        metadata: {
          exportedAt: new Date().toISOString(),
          dataType,
          format,
          recordCount: Array.isArray(data) ? data.length : 'multiple'
        },
        data
      };
    } catch (error) {
      logger.error('Error exporting data:', error);
      throw error;
    }
  }

  // Helper methods
  groupResultsByProtocol(results) {
    const grouped = {};
    results.forEach(result => {
      if (!grouped[result.protocol]) {
        grouped[result.protocol] = [];
      }
      grouped[result.protocol].push(result);
    });
    return grouped;
  }

  calculateStatistics(groupedResults) {
    const summary = {};
    const detailed = {};

    Object.entries(groupedResults).forEach(([protocol, results]) => {
      const times = results.map(r => r.totalTime || 0).filter(t => t > 0);
      const throughputs = results.map(r => r.throughput || 0).filter(t => t > 0);

      const stats = {
        testCount: results.length,
        avgTime: times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0,
        minTime: times.length ? Math.min(...times) : 0,
        maxTime: times.length ? Math.max(...times) : 0,
        avgThroughput: throughputs.length ? throughputs.reduce((a, b) => a + b, 0) / throughputs.length : 0,
        successRate: (results.filter(r => r.integrityVerified !== false).length / results.length) * 100
      };

      summary[protocol] = stats;
      detailed[protocol] = results;
    });

    return { summary, detailed };
  }

  compareProtocols(protocolResults) {
    const comparison = {
      performance: {},
      security: {},
      resources: {},
      scorecard: {}
    };

    protocolResults.forEach(({ protocol, results }) => {
      if (results.length === 0) return;

      const config = ProtocolConfig.getConfig(protocol);
      const performanceMetrics = this.calculateAverageMetrics(results);

      comparison.performance[protocol] = performanceMetrics;
      comparison.security[protocol] = {
        score: ProtocolConfig.calculateSecurityScore(config),
        vulnerabilities: config.vulnerabilities || [],
        year: config.year
      };
      comparison.resources[protocol] = this.calculateResourceUsage(results);
      comparison.scorecard[protocol] = this.calculateOverallScore(performanceMetrics, config);
    });

    // Determine winner
    const scores = Object.entries(comparison.scorecard).map(([protocol, score]) => ({
      protocol,
      score
    }));
    scores.sort((a, b) => b.score - a.score);
    
    comparison.winner = scores[0];
    comparison.recommendations = scores.map(s => s.protocol);

    return comparison;
  }

  calculateAverageMetrics(results) {
    const metrics = {
      encryptionTime: 0,
      decryptionTime: 0,
      totalTime: 0,
      throughput: 0,
      successRate: 0
    };

    results.forEach(result => {
      metrics.encryptionTime += result.encryptionTime || 0;
      metrics.decryptionTime += result.decryptionTime || 0;
      metrics.totalTime += result.totalTime || 0;
      metrics.throughput += result.throughput || 0;
      metrics.successRate += result.integrityVerified ? 1 : 0;
    });

    const count = results.length;
    Object.keys(metrics).forEach(key => {
      if (key === 'successRate') {
        metrics[key] = (metrics[key] / count) * 100;
      } else {
        metrics[key] = metrics[key] / count;
      }
    });

    return metrics;
  }

  calculateResourceUsage(results) {
    const resources = {
      cpu: { user: 0, system: 0, total: 0 },
      memory: { heapUsed: 0, rss: 0 },
      count: 0
    };

    results.forEach(result => {
      if (result.cpuUsage) {
        resources.cpu.user += result.cpuUsage.user || 0;
        resources.cpu.system += result.cpuUsage.system || 0;
        resources.cpu.total += (result.cpuUsage.user || 0) + (result.cpuUsage.system || 0);
      }
      if (result.memoryUsage) {
        resources.memory.heapUsed += result.memoryUsage.heapUsed || 0;
        resources.memory.rss += result.memoryUsage.rss || 0;
      }
      resources.count++;
    });

    if (resources.count > 0) {
      resources.cpu.user /= resources.count;
      resources.cpu.system /= resources.count;
      resources.cpu.total /= resources.count;
      resources.memory.heapUsed /= resources.count;
      resources.memory.rss /= resources.count;
    }

    return resources;
  }

  calculateOverallScore(performanceMetrics, config) {
    let score = 0;
    
    // Performance contributes 60%
    const performanceScore = Math.min(100, (performanceMetrics.throughput / 1000000) * 60);
    score += performanceScore;
    
    // Security contributes 30%
    const securityScore = ProtocolConfig.calculateSecurityScore(config) * 0.3;
    score += securityScore;
    
    // Resource efficiency contributes 10%
    const resourceScore = 100 - (performanceMetrics.totalTime / 100) * 0.1;
    score += Math.max(0, resourceScore);
    
    return Math.round(score);
  }

  assessSecurity(config) {
    const assessment = {
      level: 'unknown',
      score: ProtocolConfig.calculateSecurityScore(config),
      strengths: [],
      weaknesses: []
    };

    if (config.secure && config.recommended) {
      assessment.level = 'excellent';
      assessment.strengths.push('Modern, recommended protocol');
    } else if (config.secure && !config.recommended) {
      assessment.level = 'good';
      assessment.strengths.push('Secure implementation');
    } else if (!config.secure && config.recommended) {
      assessment.level = 'fair';
      assessment.weaknesses.push('Security concerns despite recommendations');
    } else {
      assessment.level = 'poor';
      assessment.weaknesses.push('Not secure or recommended');
    }

    if (config.year >= 2010) {
      assessment.strengths.push('Modern standard');
    } else if (config.year < 2000) {
      assessment.weaknesses.push('Aged protocol');
    }

    if (config.vulnerabilities && config.vulnerabilities.length > 0) {
      assessment.weaknesses.push(...config.vulnerabilities.map(v => `Known vulnerability: ${v}`));
    }

    return assessment;
  }

  getKnownVulnerabilities(protocol) {
    const vulnerabilities = {
      'DES-CBC': [
        'Brute-force attacks feasible with modern hardware',
        'Weak key schedule',
        '56-bit key size insufficient'
      ],
      '3DES-CBC': [
        'Meet-in-the-middle attacks',
        'Slow performance',
        'Being phased out by NIST'
      ],
      'RSA-PKCS1': [
        'Padding oracle attacks',
        'Not recommended for new systems'
      ],
      'AES-CBC': [
        'Padding oracle attacks if implemented incorrectly',
        'Requires proper IV management'
      ],
      'AES-GCM': [
        'Nonce reuse catastrophic',
        'IV must be unique for each encryption'
      ],
      'ChaCha20-Poly1305': [
        'Nonce reuse catastrophic',
        'Relatively new compared to AES'
      ]
    };

    return vulnerabilities[protocol] || ['No major known vulnerabilities'];
  }

  getBestPractices(protocol) {
    const practices = {
      'AES-CBC': [
        'Use random IV for each encryption',
        'Implement proper padding scheme',
        'Use authenticated encryption if possible'
      ],
      'AES-GCM': [
        'Never reuse nonce/IV',
        'Use 12-byte IV for best performance',
        'Verify authentication tag before decryption'
      ],
      'RSA-OAEP': [
        'Use key size of at least 2048 bits',
        'Implement proper padding',
        'Use for key exchange only, not bulk data'
      ],
      'ChaCha20-Poly1305': [
        'Never reuse nonce',
        'Use 12-byte nonce',
        'Verify Poly1305 tag before decryption'
      ],
      'all': [
        'Use cryptographically secure random number generators',
        'Implement proper key management',
        'Regularly update cryptographic libraries',
        'Follow principle of least privilege',
        'Implement defense in depth'
      ]
    };

    return [...(practices[protocol] || []), ...practices.all];
  }

  checkCompliance(protocol) {
    const compliance = {
      'AES-128-GCM': ['NIST', 'FIPS 140-2', 'PCI DSS', 'HIPAA'],
      'AES-256-GCM': ['NIST', 'FIPS 140-2/3', 'PCI DSS', 'HIPAA', 'GDPR'],
      'AES-256-CBC': ['NIST', 'FIPS 140-2', 'PCI DSS'],
      'ChaCha20-Poly1305': ['IETF', 'TLS 1.3'],
      'RSA-OAEP': ['NIST', 'FIPS 140-2', 'PKCS#1']
    };

    return compliance[protocol] || ['Check specific compliance requirements'];
  }

  calculateRiskScore(config) {
    let score = 100;
    
    // Deduct for age
    if (config.year < 2000) score -= 40;
    else if (config.year < 2010) score -= 20;
    
    // Deduct for vulnerabilities
    if (config.vulnerabilities && config.vulnerabilities.length > 0) {
      score -= config.vulnerabilities.length * 15;
    }
    
    // Deduct for not recommended
    if (!config.recommended) score -= 30;
    
    // Add for modern features
    if (config.mode === 'GCM') score += 10;
    if (config.keyLength >= 256) score += 10;
    
    return Math.max(0, Math.min(100, score));
  }

  generateOverallAssessment(analysis) {
    const scores = analysis.map(a => a.riskScore);
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    
    let overallLevel;
    if (avgScore >= 80) overallLevel = 'Excellent';
    else if (avgScore >= 60) overallLevel = 'Good';
    else if (avgScore >= 40) overallLevel = 'Fair';
    else overallLevel = 'Poor';
    
    return {
      averageRiskScore: avgScore,
      overallSecurityLevel: overallLevel,
      strongestProtocol: analysis.reduce((a, b) => a.riskScore > b.riskScore ? a : b).protocol,
      weakestProtocol: analysis.reduce((a, b) => a.riskScore < b.riskScore ? a : b).protocol
    };
  }

  generateSecurityRecommendations(analysis) {
    const recommendations = [];
    
    // Identify insecure protocols
    const insecure = analysis.filter(a => a.riskScore < 50);
    if (insecure.length > 0) {
      recommendations.push({
        priority: 'high',
        message: `Consider replacing insecure protocols: ${insecure.map(a => a.protocol).join(', ')}`,
        action: 'Upgrade to modern protocols like AES-GCM or ChaCha20-Poly1305'
      });
    }
    
    // Check for outdated protocols
    const outdated = analysis.filter(a => a.config.year < 2000);
    if (outdated.length > 0) {
      recommendations.push({
        priority: 'high',
        message: `Phase out legacy protocols: ${outdated.map(a => a.protocol).join(', ')}`,
        action: 'Implement migration plan to modern standards'
      });
    }
    
    // General recommendations
    recommendations.push({
      priority: 'medium',
      message: 'Implement proper key management and rotation policies',
      action: 'Use a key management system and establish rotation schedules'
    });
    
    recommendations.push({
      priority: 'low',
      message: 'Regular security audits and updates',
      action: 'Schedule quarterly security reviews and keep libraries updated'
    });
    
    return recommendations;
  }

  generateRecommendations(statistics) {
    const recommendations = [];
    
    // Find fastest protocol
    const fastest = Object.entries(statistics.summary).reduce((a, b) => 
      a[1].avgTime < b[1].avgTime ? a : b
    );
    
    // Find most reliable protocol
    const mostReliable = Object.entries(statistics.summary).reduce((a, b) => 
      a[1].successRate > b[1].successRate ? a : b
    );
    
    recommendations.push({
      category: 'Performance',
      recommendation: `For maximum speed, use ${fastest[0]} (avg: ${fastest[1].avgTime.toFixed(2)}ms)`,
      priority: 'high'
    });
    
    recommendations.push({
      category: 'Reliability',
      recommendation: `For highest reliability, use ${mostReliable[0]} (${mostReliable[1].successRate.toFixed(1)}% success rate)`,
      priority: 'medium'
    });
    
    // Check for protocols with poor performance
    const poorPerformers = Object.entries(statistics.summary)
      .filter(([_, stats]) => stats.successRate < 80)
      .map(([protocol, _]) => protocol);
    
    if (poorPerformers.length > 0) {
      recommendations.push({
        category: 'Warning',
        recommendation: `Protocols with low success rates: ${poorPerformers.join(', ')}`,
        priority: 'high',
        action: 'Investigate implementation issues or consider alternatives'
      });
    }
    
    return recommendations;
  }

  getEarliestTimestamp(dataArrays) {
    const allTimestamps = dataArrays.flat().map(item => new Date(item.timestamp));
    return new Date(Math.min(...allTimestamps)).toISOString();
  }

  getLatestTimestamp(dataArrays) {
    const allTimestamps = dataArrays.flat().map(item => new Date(item.timestamp));
    return new Date(Math.max(...allTimestamps)).toISOString();
  }

  calculateOverallSuccessRate(dataArrays) {
    const allResults = dataArrays.flat();
    const successful = allResults.filter(result => 
      result.integrityVerified !== false && 
      result.success !== false &&
      !result.error
    ).length;
    
    return allResults.length > 0 ? (successful / allResults.length) * 100 : 0;
  }

  calculateTotalDataSize(dataArrays) {
    const totalBytes = dataArrays.flat().reduce((sum, item) => {
      return sum + (JSON.stringify(item).length || 0);
    }, 0);
    
    return (totalBytes / 1048576).toFixed(2); // Convert to MB
  }

  identifyTopPerformers(performanceResults) {
    const protocolStats = {};
    
    performanceResults.forEach(result => {
      if (!protocolStats[result.protocol]) {
        protocolStats[result.protocol] = {
          count: 0,
          totalThroughput: 0,
          totalTime: 0,
          successCount: 0
        };
      }
      
      const stats = protocolStats[result.protocol];
      stats.count++;
      stats.totalThroughput += result.throughput || 0;
      stats.totalTime += result.totalTime || 0;
      if (result.integrityVerified !== false) stats.successCount++;
    });
    
    const performers = Object.entries(protocolStats).map(([protocol, stats]) => ({
      protocol,
      averageThroughput: stats.totalThroughput / stats.count,
      averageTime: stats.totalTime / stats.count,
      successRate: (stats.successCount / stats.count) * 100,
      testCount: stats.count
    }));
    
    return performers
      .sort((a, b) => b.averageThroughput - a.averageThroughput)
      .slice(0, 5);
  }

  getRecentActivity(dataArrays, hours) {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    const recentData = dataArrays.flat().filter(item => 
      new Date(item.timestamp) >= cutoff
    );
    
    return {
      total: recentData.length,
      byType: {
        encryption: recentData.filter(d => d.testType === 'encryption' || d.encryptionTime).length,
        performance: recentData.filter(d => d.performanceMetrics).length,
        network: recentData.filter(d => d.networkMetrics).length
      },
      protocols: [...new Set(recentData.map(d => d.protocol))]
    };
  }

  async assessSystemHealth() {
    const [tests, results, simulations] = await Promise.all([
      database.read('encryption_tests.json'),
      database.read('performance_results.json'),
      database.read('network_simulations.json')
    ]);
    
    const totalTests = tests.length + results.length + simulations.length;
    const recentTests = this.getRecentActivity([tests, results, simulations], 24).total;
    
    let health = 'excellent';
    if (recentTests < 10) health = 'good';
    if (recentTests < 5) health = 'fair';
    if (recentTests === 0) health = 'poor';
    
    return {
      status: health,
      metrics: {
        totalTests,
        recentActivity: recentTests,
        successRate: this.calculateOverallSuccessRate([tests, results, simulations]),
        dataIntegrity: await this.checkDataIntegrity()
      }
    };
  }

  async checkDataIntegrity() {
    try {
      const files = [
        'encryption_tests.json',
        'performance_results.json',
        'network_simulations.json',
        'reports.json'
      ];
      
      const results = {};
      for (const file of files) {
        try {
          const data = await database.read(file);
          results[file] = {
            valid: Array.isArray(data),
            count: Array.isArray(data) ? data.length : 0,
            latest: Array.isArray(data) && data.length > 0 
              ? new Date(data[data.length - 1].timestamp)
              : null
          };
        } catch (error) {
          results[file] = { valid: false, error: error.message };
        }
      }
      
      return results;
    } catch (error) {
      return { error: error.message };
    }
  }

  extractKeyInsights(dataArrays) {
    const insights = [];
    const allData = dataArrays.flat();
    
    // Find best performing protocol
    const throughputByProtocol = {};
    allData.forEach(item => {
      if (item.throughput) {
        if (!throughputByProtocol[item.protocol]) {
          throughputByProtocol[item.protocol] = [];
        }
        throughputByProtocol[item.protocol].push(item.throughput);
      }
    });
    
    const avgThroughput = Object.entries(throughputByProtocol).map(([protocol, throughputs]) => ({
      protocol,
      average: throughputs.reduce((a, b) => a + b, 0) / throughputs.length
    }));
    
    const bestPerformer = avgThroughput.sort((a, b) => b.average - a.average)[0];
    if (bestPerformer) {
      insights.push({
        title: 'Performance Leader',
        description: `${bestPerformer.protocol} shows the highest average throughput at ${(bestPerformer.average / 1024).toFixed(2)} KB/s`,
        impact: 'high'
      });
    }
    
    // Check for consistency issues
    const successRates = {};
    allData.forEach(item => {
      if (!successRates[item.protocol]) {
        successRates[item.protocol] = { total: 0, success: 0 };
      }
      successRates[item.protocol].total++;
      if (item.integrityVerified !== false) successRates[item.protocol].success++;
    });
    
    const inconsistent = Object.entries(successRates)
      .filter(([_, rates]) => rates.total > 10 && (rates.success / rates.total) < 0.8)
      .map(([protocol, _]) => protocol);
    
    if (inconsistent.length > 0) {
      insights.push({
        title: 'Consistency Issues',
        description: `Protocols ${inconsistent.join(', ')} show success rates below 80%`,
        impact: 'medium',
        recommendation: 'Investigate implementation or environmental factors'
      });
    }
    
    // Identify trends
    const recentData = allData.filter(item => 
      new Date(item.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );
    
    if (recentData.length > 10) {
      insights.push({
        title: 'Active Testing',
        description: `System has been actively tested with ${recentData.length} tests in the last 7 days`,
        impact: 'low',
        recommendation: 'Continue regular testing to maintain data quality'
      });
    }
    
    return insights;
  }

  suggestNextSteps(dataArrays) {
    const steps = [];
    const allData = dataArrays.flat();
    
    // Check for protocol coverage
    const testedProtocols = [...new Set(allData.map(d => d.protocol))];
    const allProtocols = Object.keys(ProtocolConfig.getAllConfigs());
    const untested = allProtocols.filter(p => !testedProtocols.includes(p));
    
    if (untested.length > 0) {
      steps.push({
        action: 'Test untested protocols',
        protocols: untested,
        priority: 'medium'
      });
    }
    
    // Check for data variety
    const dataSizes = [...new Set(allData.map(d => d.dataSize))];
    if (dataSizes.length < 3) {
      steps.push({
        action: 'Test with varied data sizes',
        suggestion: 'Include tests with 1KB, 1MB, and 10MB data sizes',
        priority: 'low'
      });
    }
    
    // Check for network condition variety
    const networkTests = allData.filter(d => d.networkMetrics);
    if (networkTests.length < 5) {
      steps.push({
        action: 'Increase network simulation tests',
        suggestion: 'Test under various latency, packet loss, and bandwidth conditions',
        priority: 'medium'
      });
    }
    
    // Check for comprehensive security testing
    const securityTests = allData.filter(d => d.securityMetrics || d.testType === 'security');
    if (securityTests.length < 3) {
      steps.push({
        action: 'Conduct security-focused tests',
        suggestion: 'Test edge cases, error conditions, and vulnerability scenarios',
        priority: 'high'
      });
    }
    
    return steps;
  }

  convertToCSV(report) {
    const rows = [];
    
    // Add metadata
    rows.push('Encryption Protocol Performance Report');
    rows.push(`Generated: ${report.metadata.generatedAt}`);
    rows.push('');
    
    // Add summary header
    rows.push('Protocol Summary');
    rows.push('Protocol,Test Count,Avg Time (ms),Min Time (ms),Max Time (ms),Avg Throughput (B/s),Success Rate (%)');
    
    // Add summary data
    Object.entries(report.summary).forEach(([protocol, stats]) => {
      rows.push([
        protocol,
        stats.testCount,
        stats.avgTime.toFixed(2),
        stats.minTime.toFixed(2),
        stats.maxTime.toFixed(2),
        stats.avgThroughput.toFixed(2),
        stats.successRate.toFixed(2)
      ].join(','));
    });
    
    rows.push('');
    rows.push('Recommendations');
    report.recommendations.forEach(rec => {
      rows.push(`${rec.category}: ${rec.recommendation} (Priority: ${rec.priority})`);
    });
    
    return rows.join('\n');
  }

  convertComparisonToCSV(report) {
    const rows = [];
    
    // Add metadata
    rows.push('Encryption Protocol Comparative Analysis');
    rows.push(`Generated: ${report.metadata.generatedAt}`);
    rows.push(`Protocols Compared: ${report.metadata.protocolsCompared.join(', ')}`);
    rows.push('');
    
    // Performance comparison
    rows.push('Performance Comparison');
    rows.push('Protocol,Avg Encryption Time (ms),Avg Decryption Time (ms),Avg Total Time (ms),Avg Throughput (B/s),Success Rate (%)');
    
    Object.entries(report.performanceComparison).forEach(([protocol, metrics]) => {
      rows.push([
        protocol,
        metrics.encryptionTime.toFixed(2),
        metrics.decryptionTime.toFixed(2),
        metrics.totalTime.toFixed(2),
        metrics.throughput.toFixed(2),
        metrics.successRate.toFixed(2)
      ].join(','));
    });
    
    rows.push('');
    rows.push('Winner');
    rows.push(`Protocol: ${report.winner.protocol}`);
    rows.push(`Score: ${report.winner.score}`);
    
    return rows.join('\n');
  }

  convertDataToCSV(data, dataType) {
    const rows = [];
    
    if (Array.isArray(data) && data.length > 0) {
      // Get headers from first object
      const headers = Object.keys(data[0]);
      rows.push(headers.join(','));
      
      // Add data rows
      data.forEach(item => {
        const row = headers.map(header => {
          const value = item[header];
          if (value === null || value === undefined) return '';
          if (typeof value === 'object') return JSON.stringify(value).replace(/"/g, '""');
          return String(value).replace(/"/g, '""');
        });
        rows.push(row.join(','));
      });
    } else if (typeof data === 'object') {
      // Handle nested objects (for 'all' data type)
      Object.entries(data).forEach(([key, value]) => {
        rows.push(`${key.toUpperCase()} DATA`);
        if (Array.isArray(value) && value.length > 0) {
          const headers = Object.keys(value[0]);
          rows.push(headers.join(','));
          value.forEach(item => {
            const row = headers.map(header => {
              const val = item[header];
              if (val === null || val === undefined) return '';
              if (typeof val === 'object') return JSON.stringify(val).replace(/"/g, '""');
              return String(val).replace(/"/g, '""');
            });
            rows.push(row.join(','));
          });
        }
        rows.push('');
      });
    }
    
    return rows.join('\n');
  }

  convertToPDF(report) {
    // This would typically use a PDF generation library like pdfkit
    // For now, return a placeholder with instructions
    return JSON.stringify({
      message: 'PDF generation would require pdfkit or similar library',
      reportTitle: report.metadata.title,
      generationTime: report.metadata.generatedAt,
      note: 'Implement PDF generation using a library like pdfkit in production'
    });
  }
}

module.exports = new ReportService();