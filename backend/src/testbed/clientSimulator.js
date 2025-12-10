const net = require('net');
const crypto = require('crypto');
const logger = require('../utils/logger');

class ClientSimulator {
  constructor() {
    this.clients = new Map();
    this.testResults = [];
  }

  async simulateClient(serverConfig, testConfig) {
    const {
      host = 'localhost',
      port = 8080,
      protocol = 'TCP',
      encryption = 'AES-256-CBC',
      dataSize = 1024,
      iterations = 10,
      delayBetweenRequests = 100
    } = testConfig;

    const results = {
      host,
      port,
      protocol,
      encryption,
      dataSize,
      iterations,
      successful: 0,
      failed: 0,
      totalTime: 0,
      requests: [],
      timestamp: new Date().toISOString()
    };

    try {
      // Generate test data
      const testData = crypto.randomBytes(dataSize).toString('base64');
      let encryptionKey, iv;

      if (encryption !== 'none') {
        encryptionKey = crypto.randomBytes(32);
        iv = crypto.randomBytes(16);
      }

      for (let i = 0; i < iterations; i++) {
        const requestStart = Date.now();
        const requestId = `${Date.now()}-${i}`;

        try {
          const response = await this.sendRequest({
            host,
            port,
            protocol,
            data: testData,
            encryption,
            key: encryptionKey,
            iv,
            requestId
          });

          const requestTime = Date.now() - requestStart;
          
          results.requests.push({
            requestId,
            success: true,
            time: requestTime,
            dataSize: response.dataSize || dataSize,
            roundTripTime: response.roundTripTime || 0
          });

          results.successful++;
          results.totalTime += requestTime;

        } catch (error) {
          const requestTime = Date.now() - requestStart;
          
          results.requests.push({
            requestId,
            success: false,
            time: requestTime,
            error: error.message
          });

          results.failed++;
          results.totalTime += requestTime;
        }

        // Delay between requests if specified
        if (delayBetweenRequests > 0 && i < iterations - 1) {
          await this.delay(delayBetweenRequests);
        }
      }

      // Calculate statistics
      results.averageTime = results.totalTime / iterations;
      results.successRate = (results.successful / iterations) * 100;
      results.throughput = (dataSize * iterations) / (results.totalTime / 1000);

      this.testResults.push(results);
      logger.info(`Client simulation completed: ${results.successful}/${iterations} successful`);

      return results;

    } catch (error) {
      logger.error('Client simulation failed:', error);
      throw error;
    }
  }

  sendRequest(config) {
    return new Promise((resolve, reject) => {
      const {
        host,
        port,
        protocol,
        data,
        encryption,
        key,
        iv,
        requestId
      } = config;

      const client = new net.Socket();
      let encryptedData = data;
      let startTime;

      // Setup timeout
      client.setTimeout(10000, () => {
        client.destroy();
        reject(new Error('Request timeout'));
      });

      // Encrypt data if specified
      if (encryption !== 'none' && key && iv) {
        const cipher = crypto.createCipheriv(encryption.toLowerCase(), key, iv);
        encryptedData = Buffer.concat([
          cipher.update(Buffer.from(data)),
          cipher.final()
        ]);
      }

      // Prepare request payload
      const payload = {
        requestId,
        timestamp: new Date().toISOString(),
        data: encryptedData.toString('base64'),
        encryption: encryption !== 'none' ? encryption : undefined,
        iv: iv ? iv.toString('base64') : undefined
      };

      client.connect(port, host, () => {
        startTime = process.hrtime.bigint();
        client.write(JSON.stringify(payload));
      });

      client.on('data', (data) => {
        const endTime = process.hrtime.bigint();
        const roundTripTime = Number(endTime - startTime) / 1e6;

        try {
          const response = JSON.parse(data.toString());
          
          // Decrypt if needed
          let decryptedData;
          if (response.encrypted && key) {
            const decipher = crypto.createDecipheriv(
              encryption.toLowerCase(),
              key,
              Buffer.from(response.iv, 'base64')
            );
            decryptedData = Buffer.concat([
              decipher.update(Buffer.from(response.data, 'base64')),
              decipher.final()
            ]);
          }

          resolve({
            ...response,
            roundTripTime,
            dataSize: decryptedData?.length || data.length
          });

        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }

        client.destroy();
      });

      client.on('error', (error) => {
        client.destroy();
        reject(error);
      });

      // Store client reference
      this.clients.set(requestId, client);
    });
  }

  async simulateConcurrentClients(serverConfig, clientConfigs) {
    const results = [];
    const promises = [];

    for (const clientConfig of clientConfigs) {
      promises.push(
        this.simulateClient(serverConfig, clientConfig)
          .then(result => results.push(result))
          .catch(error => {
            logger.error('Concurrent client simulation failed:', error);
            results.push({
              ...clientConfig,
              error: error.message,
              timestamp: new Date().toISOString()
            });
          })
      );
    }

    await Promise.all(promises);
    return results;
  }

  async simulateLoadTest(serverConfig, loadConfig) {
    const {
      concurrentUsers = 10,
      duration = 60, // seconds
      rampUpTime = 10, // seconds
      requestsPerUser = 100
    } = loadConfig;

    const loadResults = {
      startTime: new Date().toISOString(),
      serverConfig,
      loadConfig,
      userResults: [],
      summary: null
    };

    logger.info(`Starting load test: ${concurrentUsers} users for ${duration} seconds`);

    // Ramp up users gradually
    const rampUpStep = rampUpTime / 10;
    const usersPerStep = Math.ceil(concurrentUsers / 10);

    for (let step = 0; step < 10; step++) {
      const usersInThisStep = Math.min(
        usersPerStep * (step + 1),
        concurrentUsers
      );

      logger.info(`Ramping up to ${usersInThisStep} concurrent users`);
      
      const userPromises = [];
      for (let i = 0; i < usersInThisStep; i++) {
        userPromises.push(
          this.simulateClient(serverConfig, {
            ...serverConfig,
            iterations: requestsPerUser,
            delayBetweenRequests: 0
          })
        );
      }

      const stepResults = await Promise.allSettled(userPromises);
      loadResults.userResults.push(...stepResults.map(r => r.value || r.reason));

      if (step < 9) {
        await this.delay(rampUpStep * 1000);
      }
    }

    // Calculate load test summary
    loadResults.summary = this.calculateLoadTestSummary(loadResults.userResults);
    loadResults.endTime = new Date().toISOString();
    loadResults.duration = duration;

    logger.info(`Load test completed: ${loadResults.summary.totalRequests} total requests`);
    return loadResults;
  }

  calculateLoadTestSummary(userResults) {
    const validResults = userResults.filter(r => r && !r.error);
    
    const summary = {
      totalUsers: userResults.length,
      successfulUsers: validResults.length,
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      throughput: 0,
      errorRate: 0
    };

    if (validResults.length === 0) return summary;

    validResults.forEach(result => {
      summary.totalRequests += result.iterations || 0;
      summary.successfulRequests += result.successful || 0;
      summary.failedRequests += result.failed || 0;
      summary.averageResponseTime += result.averageTime || 0;
      summary.throughput += result.throughput || 0;
    });

    summary.averageResponseTime /= validResults.length;
    summary.errorRate = (summary.failedRequests / summary.totalRequests) * 100;
    summary.throughput /= validResults.length;

    return summary;
  }

  async simulateNetworkConditions(config) {
    const {
      latency = 100,
      packetLoss = 0,
      bandwidth = 1000000,
      duration = 30
    } = config;

    logger.info(`Simulating network: ${latency}ms latency, ${packetLoss}% packet loss`);

    const conditions = {
      latency,
      packetLoss,
      bandwidth,
      startTime: new Date().toISOString(),
      packetsSent: 0,
      packetsReceived: 0,
      packetsLost: 0,
      dataTransferred: 0
    };

    const endTime = Date.now() + duration * 1000;

    while (Date.now() < endTime) {
      conditions.packetsSent++;
      conditions.dataTransferred += 1024; // 1KB per packet

      // Simulate packet loss
      if (Math.random() * 100 < packetLoss) {
        conditions.packetsLost++;
        await this.delay(latency);
        continue;
      }

      // Simulate latency
      if (latency > 0) {
        await this.delay(latency);
      }

      // Simulate bandwidth constraints
      if (bandwidth > 0) {
        const transmissionTime = (1024 * 8) / bandwidth;
        await this.delay(transmissionTime * 1000);
      }

      conditions.packetsReceived++;
    }

    conditions.endTime = new Date().toISOString();
    conditions.duration = duration;
    conditions.packetLossRate = (conditions.packetsLost / conditions.packetsSent) * 100;
    conditions.averageThroughput = (conditions.dataTransferred / duration) * 8; // bits per second

    return conditions;
  }

  getClientStats() {
    return {
      activeClients: this.clients.size,
      totalTests: this.testResults.length,
      lastTest: this.testResults[this.testResults.length - 1] || null
    };
  }

  clearResults() {
    this.testResults = [];
    logger.info('Client simulation results cleared');
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new ClientSimulator();