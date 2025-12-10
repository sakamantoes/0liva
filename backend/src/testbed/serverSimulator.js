const net = require('net');
const tls = require('tls');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class ServerSimulator {
  constructor() {
    this.servers = new Map();
    this.connections = new Map();
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      totalBytesReceived: 0,
      totalBytesSent: 0,
      startTime: new Date().toISOString()
    };
  }

  async startServer(config) {
    const {
      port = 8080,
      protocol = 'TCP',
      encryption = 'AES-256-CBC',
      ssl = false,
      maxConnections = 100,
      timeout = 30000,
      responseDelay = 0
    } = config;

    const serverId = `${protocol.toLowerCase()}-${port}`;

    if (this.servers.has(serverId)) {
      throw new Error(`Server already running on port ${port}`);
    }

    try {
      let server;
      const serverConfig = {
        port,
        host: '0.0.0.0'
      };

      if (ssl) {
        // Generate self-signed certificate for testing
        const certs = await this.generateSelfSignedCert();
        serverConfig.key = certs.key;
        serverConfig.cert = certs.cert;
        server = tls.createServer(serverConfig, this.handleConnection.bind(this, config));
      } else {
        server = net.createServer(this.handleConnection.bind(this, config));
      }

      // Set server timeout
      server.setTimeout(timeout);

      return new Promise((resolve, reject) => {
        server.on('error', reject);

        server.listen(port, () => {
          logger.info(`Server started on port ${port} (${protocol}${ssl ? ' + SSL' : ''})`);
          
          this.servers.set(serverId, {
            server,
            config,
            stats: {
              connections: 0,
              startTime: new Date().toISOString(),
              requestCount: 0
            }
          });

          resolve({
            serverId,
            port,
            protocol,
            encryption,
            ssl,
            status: 'running'
          });
        });
      });

    } catch (error) {
      logger.error(`Failed to start server on port ${port}:`, error);
      throw error;
    }
  }

  async handleConnection(config, socket) {
    const { encryption, responseDelay } = config;
    const connectionId = `${socket.remoteAddress}:${socket.remotePort}`;
    
    this.connections.set(connectionId, {
      socket,
      startTime: new Date().toISOString(),
      bytesReceived: 0,
      bytesSent: 0
    });

    // Update server stats
    const serverId = `${config.protocol.toLowerCase()}-${config.port}`;
    const serverInfo = this.servers.get(serverId);
    if (serverInfo) {
      serverInfo.stats.connections++;
    }

    logger.debug(`New connection: ${connectionId}`);

    socket.on('data', async (data) => {
      try {
        this.metrics.totalRequests++;
        this.metrics.totalBytesReceived += data.length;

        // Parse request
        const request = this.parseRequest(data);
        
        // Apply response delay if specified
        if (responseDelay > 0) {
          await this.delay(responseDelay);
        }

        // Process request based on encryption
        const response = await this.processRequest(request, encryption);

        // Send response
        socket.write(JSON.stringify(response));
        
        this.metrics.totalBytesSent += JSON.stringify(response).length;
        this.metrics.successfulRequests++;

        // Update connection stats
        const connection = this.connections.get(connectionId);
        if (connection) {
          connection.bytesReceived += data.length;
          connection.bytesSent += JSON.stringify(response).length;
        }

      } catch (error) {
        logger.error('Error processing request:', error);
        this.metrics.failedRequests++;

        // Send error response
        socket.write(JSON.stringify({
          error: error.message,
          success: false,
          timestamp: new Date().toISOString()
        }));
      }
    });

    socket.on('error', (error) => {
      logger.error(`Socket error for ${connectionId}:`, error);
    });

    socket.on('close', () => {
      logger.debug(`Connection closed: ${connectionId}`);
      this.connections.delete(connectionId);
      
      if (serverInfo) {
        serverInfo.stats.connections--;
      }
    });

    socket.on('timeout', () => {
      logger.warn(`Connection timeout: ${connectionId}`);
      socket.destroy();
    });
  }

  parseRequest(data) {
    try {
      const request = JSON.parse(data.toString());
      
      // Validate required fields
      if (!request.requestId || !request.timestamp) {
        throw new Error('Invalid request: missing required fields');
      }

      return {
        ...request,
        parsedAt: new Date().toISOString(),
        dataSize: Buffer.from(request.data || '', 'base64').length
      };
    } catch (error) {
      throw new Error(`Failed to parse request: ${error.message}`);
    }
  }

  async processRequest(request, encryption) {
    const startTime = process.hrtime.bigint();
    
    try {
      let decryptedData;
      let encryptionInfo = {};

      if (request.encryption && request.iv) {
        // Decrypt the data
        const key = crypto.randomBytes(32); // In real scenario, this would come from key exchange
        const iv = Buffer.from(request.iv, 'base64');
        
        const decipher = crypto.createDecipheriv(
          request.encryption.toLowerCase(),
          key,
          iv
        );
        
        decryptedData = Buffer.concat([
          decipher.update(Buffer.from(request.data, 'base64')),
          decipher.final()
        ]);

        encryptionInfo = {
          algorithm: request.encryption,
          keySize: 256,
          mode: request.encryption.includes('GCM') ? 'GCM' : 'CBC'
        };
      } else {
        decryptedData = Buffer.from(request.data || '', 'base64');
      }

      // Process the request (echo back for testing)
      const responseData = decryptedData.toString('base64');

      // Re-encrypt if needed
      let encryptedResponse;
      let responseIv;
      
      if (encryption !== 'none') {
        const key = crypto.randomBytes(32);
        responseIv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv(encryption.toLowerCase(), key, responseIv);
        
        encryptedResponse = Buffer.concat([
          cipher.update(decryptedData),
          cipher.final()
        ]);
      }

      const endTime = process.hrtime.bigint();
      const processingTime = Number(endTime - startTime) / 1e6;

      return {
        requestId: request.requestId,
        success: true,
        timestamp: new Date().toISOString(),
        processingTime,
        data: encryptedResponse ? encryptedResponse.toString('base64') : responseData,
        encrypted: encryption !== 'none',
        iv: responseIv ? responseIv.toString('base64') : undefined,
        originalDataSize: decryptedData.length,
        responseDataSize: encryptedResponse ? encryptedResponse.length : responseData.length,
        encryptionInfo: encryption !== 'none' ? encryptionInfo : undefined
      };

    } catch (error) {
      throw new Error(`Request processing failed: ${error.message}`);
    }
  }

  async generateSelfSignedCert() {
    const certPath = path.join(__dirname, '../../certs');
    
    try {
      await fs.mkdir(certPath, { recursive: true });
    } catch (error) {
      // Directory already exists
    }

    // Check if certs already exist
    const keyPath = path.join(certPath, 'server.key');
    const certPathFile = path.join(certPath, 'server.cert');

    try {
      const [key, cert] = await Promise.all([
        fs.readFile(keyPath, 'utf8'),
        fs.readFile(certPathFile, 'utf8')
      ]);
      
      return { key, cert };
    } catch (error) {
      // Generate new certs
      const selfsigned = require('selfsigned');
      const attrs = [{ name: 'commonName', value: 'localhost' }];
      const options = {
        days: 365,
        keySize: 2048,
        algorithm: 'sha256'
      };

      const pems = selfsigned.generate(attrs, options);
      
      await Promise.all([
        fs.writeFile(keyPath, pems.private),
        fs.writeFile(certPathFile, pems.cert)
      ]);

      return { key: pems.private, cert: pems.cert };
    }
  }

  async stopServer(port, protocol = 'TCP') {
    const serverId = `${protocol.toLowerCase()}-${port}`;
    const serverInfo = this.servers.get(serverId);

    if (!serverInfo) {
      throw new Error(`No server found on port ${port}`);
    }

    return new Promise((resolve, reject) => {
      serverInfo.server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        this.servers.delete(serverId);
        logger.info(`Server stopped on port ${port}`);
        
        resolve({
          serverId,
          port,
          status: 'stopped',
          stats: serverInfo.stats
        });
      });

      // Force close after 5 seconds
      setTimeout(() => {
        serverInfo.server.close();
        this.servers.delete(serverId);
        resolve({
          serverId,
          port,
          status: 'force-stopped',
          stats: serverInfo.stats
        });
      }, 5000);
    });
  }

  async stopAllServers() {
    const stopPromises = [];
    
    for (const [serverId, serverInfo] of this.servers) {
      stopPromises.push(this.stopServer(serverInfo.config.port, serverInfo.config.protocol));
    }

    const results = await Promise.allSettled(stopPromises);
    logger.info(`Stopped ${results.length} servers`);
    
    return results.map(r => r.value || r.reason);
  }

  getServerStats(port = null, protocol = 'TCP') {
    if (port) {
      const serverId = `${protocol.toLowerCase()}-${port}`;
      const serverInfo = this.servers.get(serverId);
      
      if (!serverInfo) {
        return { error: 'Server not found' };
      }

      const uptime = new Date().getTime() - new Date(serverInfo.stats.startTime).getTime();
      
      return {
        serverId,
        config: serverInfo.config,
        stats: {
          ...serverInfo.stats,
          uptime,
          activeConnections: serverInfo.stats.connections,
          requestsPerSecond: serverInfo.stats.requestCount / (uptime / 1000)
        },
        connections: Array.from(this.connections.values())
          .filter(conn => {
            const socket = conn.socket;
            return socket.localPort === port;
          })
          .map(conn => ({
            remoteAddress: conn.socket.remoteAddress,
            remotePort: conn.socket.remotePort,
            bytesReceived: conn.bytesReceived,
            bytesSent: conn.bytesSent,
            duration: new Date().getTime() - new Date(conn.startTime).getTime()
          }))
      };
    }

    // Return all servers stats
    const servers = [];
    for (const [serverId, serverInfo] of this.servers) {
      const uptime = new Date().getTime() - new Date(serverInfo.stats.startTime).getTime();
      
      servers.push({
        serverId,
        port: serverInfo.config.port,
        protocol: serverInfo.config.protocol,
        encryption: serverInfo.config.encryption,
        ssl: serverInfo.config.ssl,
        status: 'running',
        stats: {
          ...serverInfo.stats,
          uptime,
          activeConnections: serverInfo.stats.connections,
          requestsPerSecond: serverInfo.stats.requestCount / (uptime / 1000)
        }
      });
    }

    return {
      totalServers: servers.length,
      totalConnections: this.connections.size,
      globalMetrics: this.metrics,
      servers
    };
  }

  simulateTraffic(config) {
    const {
      port,
      protocol = 'TCP',
      requestsPerSecond = 10,
      duration = 30,
      dataSize = 1024
    } = config;

    logger.info(`Simulating traffic: ${requestsPerSecond} req/s for ${duration}s on port ${port}`);

    const interval = 1000 / requestsPerSecond;
    const endTime = Date.now() + duration * 1000;
    let requestCount = 0;

    const trafficStats = {
      startTime: new Date().toISOString(),
      config,
      requests: [],
      summary: null
    };

    const sendRequest = () => {
      if (Date.now() >= endTime) {
        // Calculate summary
        trafficStats.endTime = new Date().toISOString();
        trafficStats.duration = duration;
        trafficStats.summary = {
          totalRequests: requestCount,
          requestsPerSecond: requestCount / duration,
          dataTransferred: requestCount * dataSize
        };

        logger.info(`Traffic simulation completed: ${requestCount} requests sent`);
        return;
      }

      requestCount++;
      const requestId = `sim-${Date.now()}-${requestCount}`;
      
      // Simulate request
      trafficStats.requests.push({
        requestId,
        timestamp: new Date().toISOString(),
        dataSize
      });

      // Schedule next request
      setTimeout(sendRequest, interval);
    };

    // Start sending requests
    sendRequest();

    return trafficStats;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new ServerSimulator();