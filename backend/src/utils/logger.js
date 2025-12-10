const winston = require('winston');
const path = require('path');
const fs = require('fs').promises;

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '../../logs');
    this.initializeLogDirectory();
    this.logger = this.createLogger();
  }

  async initializeLogDirectory() {
    try {
      await fs.mkdir(this.logDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create log directory:', error);
    }
  }

  createLogger() {
    const format = winston.format.combine(
      winston.format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss.SSS'
      }),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      winston.format.json()
    );

    const consoleFormat = winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({
        format: 'HH:mm:ss'
      }),
      winston.format.printf(info => {
        const { timestamp, level, message, ...meta } = info;
        
        let metaString = '';
        if (Object.keys(meta).length > 0) {
          metaString = ' ' + JSON.stringify(meta, null, 2);
        }
        
        return `[${timestamp}] ${level}: ${message}${metaString}`;
      })
    );

    const transports = [
      // Console transport
      new winston.transports.Console({
        format: consoleFormat,
        level: process.env.LOG_LEVEL || 'info'
      }),
      
      // File transport for all logs
      new winston.transports.File({
        filename: path.join(this.logDir, 'combined.log'),
        format: format,
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        tailable: true
      }),
      
      // Error file transport
      new winston.transports.File({
        filename: path.join(this.logDir, 'error.log'),
        format: format,
        level: 'error',
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        tailable: true
      }),
      
      // Debug file transport
      new winston.transports.File({
        filename: path.join(this.logDir, 'debug.log'),
        format: format,
        level: 'debug',
        maxsize: 10485760, // 10MB
        maxFiles: 3,
        tailable: true
      })
    ];

    return winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: format,
      transports: transports,
      exceptionHandlers: [
        new winston.transports.File({
          filename: path.join(this.logDir, 'exceptions.log'),
          format: format
        })
      ],
      rejectionHandlers: [
        new winston.transports.File({
          filename: path.join(this.logDir, 'rejections.log'),
          format: format
        })
      ],
      exitOnError: false
    });
  }

  // Log methods
  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  http(message, meta = {}) {
    this.logger.http(message, meta);
  }

  verbose(message, meta = {}) {
    this.logger.verbose(message, meta);
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  silly(message, meta = {}) {
    this.logger.silly(message, meta);
  }

  // Specialized logging methods
  logRequest(req, res, responseTime) {
    const { method, originalUrl, ip, headers } = req;
    const { statusCode } = res;
    
    this.info('HTTP Request', {
      method,
      url: originalUrl,
      ip,
      userAgent: headers['user-agent'],
      statusCode,
      responseTime: `${responseTime}ms`,
      timestamp: new Date().toISOString()
    });
  }

  logError(error, context = {}) {
    this.error('Application Error', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      ...context
    });
  }

  logSecurityEvent(event, details = {}) {
    this.warn('Security Event', {
      event,
      ...details,
      timestamp: new Date().toISOString()
    });
  }

  logPerformance(operation, duration, meta = {}) {
    this.debug('Performance Metric', {
      operation,
      duration: `${duration}ms`,
      ...meta,
      timestamp: new Date().toISOString()
    });
  }

  logDatabaseOperation(operation, collection, duration, meta = {}) {
    this.debug('Database Operation', {
      operation,
      collection,
      duration: `${duration}ms`,
      ...meta,
      timestamp: new Date().toISOString()
    });
  }

  logEncryptionTest(protocol, result, meta = {}) {
    this.info('Encryption Test', {
      protocol,
      success: result.integrityVerified,
      encryptionTime: result.encryptionTime,
      decryptionTime: result.decryptionTime,
      throughput: result.throughput,
      ...meta,
      timestamp: new Date().toISOString()
    });
  }

  logNetworkTest(protocol, result, meta = {}) {
    this.info('Network Test', {
      protocol,
      success: result.success,
      transmissionTime: result.transmissionTime,
      latency: result.latency,
      packetLoss: result.packetLoss,
      ...meta,
      timestamp: new Date().toISOString()
    });
  }

  // Utility methods
  async getLogStats() {
    try {
      const files = await fs.readdir(this.logDir);
      const stats = {};
      
      for (const file of files) {
        if (file.endsWith('.log')) {
          const filePath = path.join(this.logDir, file);
          const fileStats = await fs.stat(filePath);
          stats[file] = {
            size: fileStats.size,
            modified: fileStats.mtime,
            sizeMB: (fileStats.size / 1048576).toFixed(2)
          };
        }
      }
      
      return stats;
    } catch (error) {
      this.error('Error getting log stats:', { error: error.message });
      return {};
    }
  }

  async rotateLogs() {
    try {
      const files = await fs.readdir(this.logDir);
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      for (const file of files) {
        if (file.endsWith('.log')) {
          const filePath = path.join(this.logDir, file);
          const stats = await fs.stat(filePath);
          
          if (stats.mtime < oneWeekAgo) {
            const newFileName = `${file}.${now.toISOString().split('T')[0]}`;
            const newFilePath = path.join(this.logDir, 'archive', newFileName);
            
            await fs.mkdir(path.dirname(newFilePath), { recursive: true });
            await fs.rename(filePath, newFilePath);
            
            this.info('Log file rotated', {
              original: file,
              archived: newFileName
            });
          }
        }
      }
    } catch (error) {
      this.error('Error rotating logs:', { error: error.message });
    }
  }

  getLogger() {
    return this.logger;
  }

  // Create a child logger with additional context
  child(additionalContext = {}) {
    const childLogger = this.logger.child(additionalContext);
    
    return {
      error: (message, meta = {}) => childLogger.error(message, meta),
      warn: (message, meta = {}) => childLogger.warn(message, meta),
      info: (message, meta = {}) => childLogger.info(message, meta),
      http: (message, meta = {}) => childLogger.http(message, meta),
      verbose: (message, meta = {}) => childLogger.verbose(message, meta),
      debug: (message, meta = {}) => childLogger.debug(message, meta),
      silly: (message, meta = {}) => childLogger.silly(message, meta)
    };
  }
}

module.exports = new Logger();