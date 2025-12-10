const os = require('os');
const logger = require('../utils/logger');
const database = require('../config/database');

class PerformanceService {
  constructor() {
    this.metrics = new Map();
  }

  async measureEncryptionPerformance(protocol, iterations = 100, dataSizes = [128, 1024, 8192, 65536]) {
    try {
      logger.info(`Measuring performance for ${protocol} with ${iterations} iterations`);
      
      const results = [];
      const crypto = require('crypto');

      for (const size of dataSizes) {
        const metrics = {
          protocol,
          dataSize: size,
          iterations,
          encryptionTimes: [],
          decryptionTimes: [],
          cpuUsage: [],
          memoryUsage: []
        };

        // Generate test data
        const testData = crypto.randomBytes(size).toString('base64');
        
        // Generate keys
        let key, iv;
        if (protocol.startsWith('AES') || protocol.includes('DES')) {
          const keyLength = protocol.includes('256') ? 32 : protocol.includes('192') ? 24 : 16;
          const ivLength = protocol.includes('GCM') ? 12 : 16;
          key = crypto.randomBytes(keyLength);
          iv = crypto.randomBytes(ivLength);
        } else if (protocol === 'ChaCha20-Poly1305') {
          key = crypto.randomBytes(32);
          iv = crypto.randomBytes(12);
        }

        for (let i = 0; i < iterations; i++) {
          // Record CPU usage before
          const cpuStart = process.cpuUsage();
          
          // Encrypt
          const encryptStart = process.hrtime.bigint();
          const cipher = crypto.createCipheriv(
            protocol.toLowerCase(),
            key,
            iv
          );
          const encrypted = Buffer.concat([
            cipher.update(Buffer.from(testData, 'base64')),
            cipher.final()
          ]);
          const encryptEnd = process.hrtime.bigint();
          
          // Decrypt
          const decryptStart = process.hrtime.bigint();
          const decipher = crypto.createDecipheriv(
            protocol.toLowerCase(),
            key,
            iv
          );
          Buffer.concat([
            decipher.update(encrypted),
            decipher.final()
          ]);
          const decryptEnd = process.hrtime.bigint();
          
          // Record CPU usage after
          const cpuEnd = process.cpuUsage(cpuStart);
          
          // Calculate times
          const encryptTime = Number(encryptEnd - encryptStart) / 1e6;
          const decryptTime = Number(decryptEnd - decryptStart) / 1e6;
          
          // Record memory usage
          const memoryUsage = process.memoryUsage();
          
          metrics.encryptionTimes.push(encryptTime);
          metrics.decryptionTimes.push(decryptTime);
          metrics.cpuUsage.push({
            user: cpuEnd.user / 1000, // Convert to milliseconds
            system: cpuEnd.system / 1000
          });
          metrics.memoryUsage.push({
            rss: memoryUsage.rss,
            heapTotal: memoryUsage.heapTotal,
            heapUsed: memoryUsage.heapUsed
          });
        }

        // Calculate statistics
        const stats = this.calculateStatistics(metrics);
        
        const result = {
          protocol,
          dataSize: size,
          iterations,
          averageEncryptionTime: stats.avgEncrypt,
          averageDecryptionTime: stats.avgDecrypt,
          encryptionThroughput: (size / stats.avgEncrypt) * 1000,
          decryptionThroughput: (size / stats.avgDecrypt) * 1000,
          totalThroughput: (size * 2 / (stats.avgEncrypt + stats.avgDecrypt)) * 1000,
          cpuUsage: stats.avgCpu,
          memoryUsage: stats.avgMemory,
          timestamp: new Date().toISOString()
        };

        results.push(result);
        await database.insert('performance_results.json', result);
      }

      return results;
    } catch (error) {
      logger.error(`Error measuring performance for ${protocol}:`, error);
      throw error;
    }
  }

  calculateStatistics(metrics) {
    const encryptTimes = metrics.encryptionTimes;
    const decryptTimes = metrics.decryptionTimes;
    const cpuUsages = metrics.cpuUsage;
    const memoryUsages = metrics.memoryUsage;

    const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    
    return {
      avgEncrypt: avg(encryptTimes),
      avgDecrypt: avg(decryptTimes),
      minEncrypt: Math.min(...encryptTimes),
      maxEncrypt: Math.max(...encryptTimes),
      minDecrypt: Math.min(...decryptTimes),
      maxDecrypt: Math.max(...decryptTimes),
      avgCpu: {
        user: avg(cpuUsages.map(cpu => cpu.user)),
        system: avg(cpuUsages.map(cpu => cpu.system)),
        total: avg(cpuUsages.map(cpu => cpu.user + cpu.system))
      },
      avgMemory: {
        rss: avg(memoryUsages.map(mem => mem.rss)),
        heapTotal: avg(memoryUsages.map(mem => mem.heapTotal)),
        heapUsed: avg(memoryUsages.map(mem => mem.heapUsed))
      }
    };
  }

  async getSystemMetrics() {
    try {
      const cpus = os.cpus();
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const loadAvg = os.loadavg();

      const metrics = {
        timestamp: new Date().toISOString(),
        platform: os.platform(),
        arch: os.arch(),
        cpus: {
          count: cpus.length,
          model: cpus[0].model,
          speed: cpus[0].speed
        },
        memory: {
          total: totalMem,
          free: freeMem,
          used: totalMem - freeMem,
          usagePercentage: ((totalMem - freeMem) / totalMem) * 100
        },
        loadAverage: {
          '1min': loadAvg[0],
          '5min': loadAvg[1],
          '15min': loadAvg[2]
        },
        uptime: os.uptime(),
        networkInterfaces: os.networkInterfaces()
      };

      return metrics;
    } catch (error) {
      logger.error('Error getting system metrics:', error);
      throw error;
    }
  }

  async runComprehensiveBenchmark() {
    try {
      const protocols = [
        'AES-128-CBC',
        'AES-256-CBC',
        'AES-128-GCM',
        'AES-256-GCM',
        'DES-CBC',
        '3DES-CBC',
        'ChaCha20-Poly1305'
      ];

      const benchmarkResults = {
        timestamp: new Date().toISOString(),
        systemMetrics: await this.getSystemMetrics(),
        protocolResults: []
      };

      for (const protocol of protocols) {
        try {
          const results = await this.measureEncryptionPerformance(protocol, 50, [1024, 8192, 65536]);
          benchmarkResults.protocolResults.push({
            protocol,
            results
          });
        } catch (error) {
          logger.error(`Benchmark failed for ${protocol}:`, error);
          benchmarkResults.protocolResults.push({
            protocol,
            error: error.message
          });
        }
      }

      // Calculate comparative metrics
      benchmarkResults.comparativeAnalysis = this.generateComparativeAnalysis(benchmarkResults.protocolResults);

      // Store benchmark
      await database.insert('performance_results.json', benchmarkResults);

      return benchmarkResults;
    } catch (error) {
      logger.error('Error running comprehensive benchmark:', error);
      throw error;
    }
  }

  generateComparativeAnalysis(results) {
    const analysis = {
      fastestProtocol: null,
      slowestProtocol: null,
      mostEfficientProtocol: null,
      highestThroughput: null,
      lowestMemoryUsage: null,
      recommendations: []
    };

    let minTime = Infinity;
    let maxTime = 0;
    let maxThroughput = 0;
    let minMemory = Infinity;

    for (const result of results) {
      if (result.error) continue;

      const protocolResults = result.results;
      const avgTime = protocolResults.reduce((sum, r) => sum + r.averageEncryptionTime + r.averageDecryptionTime, 0) / protocolResults.length;
      const avgThroughput = protocolResults.reduce((sum, r) => sum + r.totalThroughput, 0) / protocolResults.length;
      const avgMemory = protocolResults.reduce((sum, r) => sum + r.memoryUsage.heapUsed, 0) / protocolResults.length;

      if (avgTime < minTime) {
        minTime = avgTime;
        analysis.fastestProtocol = result.protocol;
      }

      if (avgTime > maxTime) {
        maxTime = avgTime;
        analysis.slowestProtocol = result.protocol;
      }

      if (avgThroughput > maxThroughput) {
        maxThroughput = avgThroughput;
        analysis.highestThroughput = result.protocol;
      }

      if (avgMemory < minMemory) {
        minMemory = avgMemory;
        analysis.lowestMemoryUsage = result.protocol;
      }
    }

    // Generate recommendations
    if (analysis.fastestProtocol) {
      analysis.recommendations.push(`For maximum speed, use ${analysis.fastestProtocol}`);
    }
    if (analysis.highestThroughput) {
      analysis.recommendations.push(`For high-throughput applications, use ${analysis.highestThroughput}`);
    }
    if (analysis.lowestMemoryUsage) {
      analysis.recommendations.push(`For memory-constrained environments, use ${analysis.lowestMemoryUsage}`);
    }

    return analysis;
  }
}

module.exports = new PerformanceService();