const net = require('net');
const crypto = require('crypto');
const logger = require('../utils/logger');
const database = require('../config/database');

class NetworkSimulator {
  constructor() {
    this.servers = new Map();
    this.clients = new Map();
  }

  async simulateNetworkTransmission(protocol, data, options = {}) {
    const {
      latency = 100,
      packetLoss = 0,
      bandwidth = 1000000,
      encryption = true
    } = options;

    const startTime = Date.now();
    let transmittedData = data;
    let encryptionTime = 0;
    let decryptionTime = 0;

    try {
      // Simulate encryption if enabled
      if (encryption) {
        const key = crypto.randomBytes(32);
        const iv = crypto.randomBytes(16);
        
        const encryptStart = Date.now();
        const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
        transmittedData = Buffer.concat([
          cipher.update(Buffer.from(data)),
          cipher.final()
        ]);
        encryptionTime = Date.now() - encryptStart;

        // Simulate network transmission with latency
        await this.simulateLatency(latency);
        
        // Simulate packet loss
        if (Math.random() * 100 < packetLoss) {
          throw new Error('Packet lost during transmission');
        }

        // Simulate bandwidth constraints
        await this.simulateBandwidth(transmittedData.length, bandwidth);

        const decryptStart = Date.now();
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        const decryptedData = Buffer.concat([
          decipher.update(transmittedData),
          decipher.final()
        ]);
        decryptionTime = Date.now() - decryptStart;

        transmittedData = decryptedData.toString();
      }

      const totalTime = Date.now() - startTime;
      const throughput = (data.length / totalTime) * 1000;

      const result = {
        protocol,
        dataSize: data.length,
        latency,
        packetLoss,
        bandwidth,
        encryptionEnabled: encryption,
        transmissionTime: totalTime,
        encryptionTime,
        decryptionTime,
        throughput,
        success: true,
        timestamp: new Date().toISOString()
      };

      await database.insert('network_simulations.json', result);
      return result;

    } catch (error) {
      logger.error('Network simulation error:', error);
      const result = {
        protocol,
        dataSize: data.length,
        latency,
        packetLoss,
        bandwidth,
        encryptionEnabled: encryption,
        transmissionTime: Date.now() - startTime,
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };

      await database.insert('network_simulations.json', result);
      throw error;
    }
  }

  simulateLatency(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  simulateBandwidth(dataSize, bandwidth) {
    const transmissionTime = (dataSize * 8) / bandwidth; // Convert to seconds
    return new Promise(resolve => setTimeout(resolve, transmissionTime * 1000));
  }

  startTestServer(port, protocol = 'TCP') {
    return new Promise((resolve, reject) => {
      const server = net.createServer((socket) => {
        socket.on('data', (data) => {
          // Echo back received data
          socket.write(data);
        });

        socket.on('error', (error) => {
          logger.error('Server socket error:', error);
        });
      });

      server.listen(port, () => {
        logger.info(`Test server started on port ${port} using ${protocol}`);
        this.servers.set(port, server);
        resolve(server);
      });

      server.on('error', reject);
    });
  }

  stopTestServer(port) {
    const server = this.servers.get(port);
    if (server) {
      server.close();
      this.servers.delete(port);
      logger.info(`Test server on port ${port} stopped`);
    }
  }

  async measureRoundTripTime(host, port, dataSize = 1024) {
    return new Promise((resolve, reject) => {
      const client = new net.Socket();
      const testData = crypto.randomBytes(dataSize);
      let startTime;

      client.connect(port, host, () => {
        startTime = process.hrtime.bigint();
        client.write(testData);
      });

      client.on('data', () => {
        const endTime = process.hrtime.bigint();
        const rtt = Number(endTime - startTime) / 1e6; // Convert to milliseconds
        client.destroy();
        resolve(rtt);
      });

      client.on('error', reject);
      client.setTimeout(5000, () => {
        client.destroy();
        reject(new Error('Connection timeout'));
      });
    });
  }
}

module.exports = new NetworkSimulator();