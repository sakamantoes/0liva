const encryptionService = require('../services/encryptionService');
const database = require('../config/database');

class EncryptionController {
  async getSupportedProtocols(req, res) {
    try {
      const protocols = encryptionService.getSupportedProtocols();
      res.json({ protocols });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async testProtocol(req, res) {
    try {
      const { protocol, dataSize } = req.body;
      
      if (!protocol) {
        return res.status(400).json({ error: 'Protocol is required' });
      }

      const result = await encryptionService.testProtocol(protocol, dataSize || 1024);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async runComparativeAnalysis(req, res) {
    try {
      const results = await encryptionService.runComparativeAnalysis();
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async encryptData(req, res) {
    try {
      const { protocol, data, key, iv } = req.body;
      
      if (!protocol || !data || !key) {
        return res.status(400).json({ 
          error: 'Protocol, data, and key are required' 
        });
      }

      const result = encryptionService.encrypt(protocol, data, key, iv);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async decryptData(req, res) {
    try {
      const { protocol, encryptedData, key, iv, tag } = req.body;
      
      if (!protocol || !encryptedData || !key) {
        return res.status(400).json({ 
          error: 'Protocol, encryptedData, and key are required' 
        });
      }

      const result = encryptionService.decrypt(protocol, encryptedData, key, iv, tag);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTestHistory(req, res) {
    try {
      const tests = await database.read('encryption_tests.json');
      res.json(tests);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async generateKeys(req, res) {
    try {
      const { protocol, encoding } = req.body;
      
      if (!protocol) {
        return res.status(400).json({ error: 'Protocol is required' });
      }

      const keys = encryptionService.generateKey(protocol, encoding || 'base64');
      res.json(keys);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new EncryptionController();