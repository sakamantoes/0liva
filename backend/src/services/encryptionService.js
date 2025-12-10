const crypto = require('crypto');
const logger = require('../utils/logger');
const database = require('../config/database');

class EncryptionService {
  constructor() {
    this.supportedProtocols = {
      'AES-128-CBC': { keyLength: 16, ivLength: 16 },
      'AES-256-CBC': { keyLength: 32, ivLength: 16 },
      'AES-128-GCM': { keyLength: 16, ivLength: 12 },
      'AES-256-GCM': { keyLength: 32, ivLength: 12 },
      'DES-CBC': { keyLength: 8, ivLength: 8 }
    };
  }

  generateKey(protocol) {
    try {
      const config = this.supportedProtocols[protocol];
      if (!config) {
        throw new Error(`Unsupported protocol: ${protocol}`);
      }

      const key = crypto.randomBytes(config.keyLength);
      const iv = crypto.randomBytes(config.ivLength);
      
      return {
        key: key.toString('base64'),
        iv: iv.toString('base64')
      };
    } catch (error) {
      logger.error(`Error generating key for ${protocol}:`, error);
      throw error;
    }
  }

  encrypt(protocol, data, key, iv) {
    const startTime = Date.now();
    
    try {
      let encrypted;
      let tag = null;

      if (protocol.includes('GCM')) {
        const cipher = crypto.createCipheriv(
          protocol.toLowerCase(),
          Buffer.from(key, 'base64'),
          Buffer.from(iv, 'base64')
        );
        encrypted = Buffer.concat([
          cipher.update(data, 'utf8'),
          cipher.final()
        ]);
        tag = cipher.getAuthTag();
      } else {
        const cipher = crypto.createCipheriv(
          protocol.toLowerCase(),
          Buffer.from(key, 'base64'),
          Buffer.from(iv, 'base64')
        );
        encrypted = Buffer.concat([
          cipher.update(data, 'utf8'),
          cipher.final()
        ]);
      }

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      return {
        encryptedData: encrypted.toString('base64'),
        tag: tag ? tag.toString('base64') : null,
        processingTime
      };
    } catch (error) {
      logger.error(`Error encrypting with ${protocol}:`, error);
      throw error;
    }
  }

  decrypt(protocol, encryptedData, key, iv, tag = null) {
    const startTime = Date.now();
    
    try {
      let decrypted;

      if (protocol.includes('GCM')) {
        const decipher = crypto.createDecipheriv(
          protocol.toLowerCase(),
          Buffer.from(key, 'base64'),
          Buffer.from(iv, 'base64')
        );
        if (tag) {
          decipher.setAuthTag(Buffer.from(tag, 'base64'));
        }
        decrypted = Buffer.concat([
          decipher.update(Buffer.from(encryptedData, 'base64')),
          decipher.final()
        ]);
      } else {
        const decipher = crypto.createDecipheriv(
          protocol.toLowerCase(),
          Buffer.from(key, 'base64'),
          Buffer.from(iv, 'base64')
        );
        decrypted = Buffer.concat([
          decipher.update(Buffer.from(encryptedData, 'base64')),
          decipher.final()
        ]);
      }

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      return {
        decryptedData: decrypted.toString('utf8'),
        processingTime
      };
    } catch (error) {
      logger.error(`Error decrypting with ${protocol}:`, error);
      throw error;
    }
  }

  async testProtocol(protocol, dataSize = 1024) {
    try {
      logger.info(`Testing protocol: ${protocol}`);
      
      // Generate test data
      const testData = crypto.randomBytes(dataSize).toString('base64');
      
      // Generate keys
      const keys = this.generateKey(protocol);
      
      // Measure encryption
      const encryptResult = this.encrypt(
        protocol,
        testData,
        keys.key,
        keys.iv
      );
      
      // Measure decryption
      const decryptResult = this.decrypt(
        protocol,
        encryptResult.encryptedData,
        keys.key,
        keys.iv,
        encryptResult.tag
      );
      
      // Verify data integrity
      const integrityVerified = testData === decryptResult.decryptedData;
      
      // Calculate performance metrics
      const totalTime = encryptResult.processingTime + decryptResult.processingTime;
      const throughput = (dataSize / totalTime) * 1000; // Bytes per second
      
      const result = {
        protocol,
        dataSize,
        encryptionTime: encryptResult.processingTime,
        decryptionTime: decryptResult.processingTime,
        totalTime,
        throughput,
        integrityVerified,
        timestamp: new Date().toISOString()
      };
      
      // Store result in database
      await database.insert('encryption_tests.json', result);
      
      return result;
    } catch (error) {
      logger.error(`Error testing protocol ${protocol}:`, error);
      throw error;
    }
  }

  async runComparativeAnalysis() {
    try {
      const results = [];
      const protocols = Object.keys(this.supportedProtocols);
      
      for (const protocol of protocols) {
        try {
          const result = await this.testProtocol(protocol, 1024);
          results.push(result);
        } catch (error) {
          logger.error(`Failed to test ${protocol}:`, error);
          results.push({
            protocol,
            error: error.message,
            timestamp: new Date().toISOString()
          });
        }
      }
      
      return results;
    } catch (error) {
      logger.error('Error running comparative analysis:', error);
      throw error;
    }
  }

  getSupportedProtocols() {
    return Object.keys(this.supportedProtocols);
  }
}

module.exports = new EncryptionService();