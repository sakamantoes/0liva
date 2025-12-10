const performanceService = require('../services/performanceService');
const networkSimulator = require('../services/networkSimulator');
const database = require('../config/database');

class PerformanceController {
  async measurePerformance(req, res) {
    try {
      const { protocol, iterations, dataSizes } = req.body;
      
      if (!protocol) {
        return res.status(400).json({ error: 'Protocol is required' });
      }

      const results = await performanceService.measureEncryptionPerformance(
        protocol,
        iterations || 100,
        dataSizes || [128, 1024, 8192, 65536]
      );
      
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async runBenchmark(req, res) {
    try {
      const results = await performanceService.runComprehensiveBenchmark();
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async simulateNetwork(req, res) {
    try {
      const { protocol, data, options } = req.body;
      
      if (!protocol || !data) {
        return res.status(400).json({ 
          error: 'Protocol and data are required' 
        });
      }

      const result = await networkSimulator.simulateNetworkTransmission(
        protocol,
        data,
        options || {}
      );
      
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getSystemMetrics(req, res) {
    try {
      const metrics = await performanceService.getSystemMetrics();
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getPerformanceHistory(req, res) {
    try {
      const results = await database.find('performance_results.json');
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async startTestServer(req, res) {
    try {
      const { port, protocol } = req.body;
      
      if (!port) {
        return res.status(400).json({ error: 'Port is required' });
      }

      if (port < 1024 || port > 65535) {
        return res.status(400).json({ error: 'Port must be between 1024 and 65535' });
      }

      const server = await networkSimulator.startTestServer(port, protocol || 'TCP');
      res.json({ 
        message: `Test server started on port ${port}`,
        protocol,
        status: 'running'
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async stopTestServer(req, res) {
    try {
      const { port } = req.body;
      
      if (!port) {
        return res.status(400).json({ error: 'Port is required' });
      }

      networkSimulator.stopTestServer(port);
      res.json({ 
        message: `Test server on port ${port} stopped`,
        status: 'stopped'
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getActiveServers(req, res) {
    try {
      const servers = Array.from(networkSimulator.servers.keys()).map(port => ({
        port,
        status: 'active'
      }));
      res.json({ servers });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async measureLatency(req, res) {
    try {
      const { host, port, dataSize } = req.body;
      
      if (!host || !port) {
        return res.status(400).json({ error: 'Host and port are required' });
      }

      const rtt = await networkSimulator.measureRoundTripTime(
        host,
        parseInt(port),
        dataSize || 1024
      );
      
      res.json({ 
        host,
        port,
        roundTripTime: rtt,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new PerformanceController();