const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const logger = require('./logger');

class FileHandler {
  constructor(basePath = './data') {
    this.basePath = path.resolve(basePath);
    this.ensureDirectoryExists();
  }

  async ensureDirectoryExists() {
    try {
      await fs.mkdir(this.basePath, { recursive: true });
      logger.info(`Data directory initialized: ${this.basePath}`);
    } catch (error) {
      logger.error(`Failed to create data directory: ${error.message}`);
      throw error;
    }
  }

  async readFile(filename) {
    try {
      const filePath = path.join(this.basePath, filename);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, create it with empty array
        await this.writeFile(filename, []);
        return [];
      }
      logger.error(`Error reading file ${filename}:`, error);
      throw error;
    }
  }

  async writeFile(filename, data) {
    try {
      const filePath = path.join(this.basePath, filename);
      const jsonData = JSON.stringify(data, null, 2);
      await fs.writeFile(filePath, jsonData, 'utf8');
      return true;
    } catch (error) {
      logger.error(`Error writing file ${filename}:`, error);
      throw error;
    }
  }

  async appendToFile(filename, record) {
    try {
      const data = await this.readFile(filename);
      record.id = record.id || this.generateId();
      record.createdAt = record.createdAt || new Date().toISOString();
      record.updatedAt = new Date().toISOString();
      
      data.push(record);
      await this.writeFile(filename, data);
      return record;
    } catch (error) {
      logger.error(`Error appending to file ${filename}:`, error);
      throw error;
    }
  }

  async updateFile(filename, id, updates) {
    try {
      const data = await this.readFile(filename);
      const index = data.findIndex(item => item.id === id);
      
      if (index === -1) {
        throw new Error(`Record with id ${id} not found`);
      }
      
      data[index] = {
        ...data[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      await this.writeFile(filename, data);
      return data[index];
    } catch (error) {
      logger.error(`Error updating file ${filename}:`, error);
      throw error;
    }
  }

  async deleteFromFile(filename, id) {
    try {
      const data = await this.readFile(filename);
      const filteredData = data.filter(item => item.id !== id);
      
      if (filteredData.length === data.length) {
        throw new Error(`Record with id ${id} not found`);
      }
      
      await this.writeFile(filename, filteredData);
      return true;
    } catch (error) {
      logger.error(`Error deleting from file ${filename}:`, error);
      throw error;
    }
  }

  async findInFile(filename, query) {
    try {
      const data = await this.readFile(filename);
      return data.filter(item => {
        return Object.entries(query).every(([key, value]) => {
          if (typeof value === 'object' && value.$gte) {
            return new Date(item[key]) >= new Date(value.$gte);
          }
          if (typeof value === 'object' && value.$lte) {
            return new Date(item[key]) <= new Date(value.$lte);
          }
          if (typeof value === 'object' && value.$regex) {
            const regex = new RegExp(value.$regex, value.$options || 'i');
            return regex.test(item[key]);
          }
          return item[key] === value;
        });
      });
    } catch (error) {
      logger.error(`Error finding in file ${filename}:`, error);
      throw error;
    }
  }

  async findOneInFile(filename, query) {
    try {
      const data = await this.readFile(filename);
      return data.find(item => {
        return Object.entries(query).every(([key, value]) => item[key] === value);
      });
    } catch (error) {
      logger.error(`Error finding one in file ${filename}:`, error);
      throw error;
    }
  }

  async backupFile(filename) {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFilename = `${filename}.backup.${timestamp}`;
      const filePath = path.join(this.basePath, filename);
      const backupPath = path.join(this.basePath, 'backups', backupFilename);
      
      await fs.mkdir(path.dirname(backupPath), { recursive: true });
      await fs.copyFile(filePath, backupPath);
      
      logger.info(`Backup created: ${backupFilename}`);
      return backupPath;
    } catch (error) {
      logger.error(`Error backing up file ${filename}:`, error);
      throw error;
    }
  }

  async restoreBackup(filename, backupTimestamp) {
    try {
      const backupFilename = `${filename}.backup.${backupTimestamp}`;
      const backupPath = path.join(this.basePath, 'backups', backupFilename);
      const filePath = path.join(this.basePath, filename);
      
      await fs.copyFile(backupPath, filePath);
      
      logger.info(`Backup restored: ${backupFilename}`);
      return true;
    } catch (error) {
      logger.error(`Error restoring backup for ${filename}:`, error);
      throw error;
    }
  }

  async getFileStats(filename) {
    try {
      const filePath = path.join(this.basePath, filename);
      const stats = await fs.stat(filePath);
      const data = await this.readFile(filename);
      
      return {
        filename,
        size: stats.size,
        modified: stats.mtime,
        records: Array.isArray(data) ? data.length : 1,
        backupCount: await this.getBackupCount(filename)
      };
    } catch (error) {
      logger.error(`Error getting stats for file ${filename}:`, error);
      throw error;
    }
  }

  async getBackupCount(filename) {
    try {
      const backupDir = path.join(this.basePath, 'backups');
      const files = await fs.readdir(backupDir);
      return files.filter(file => file.startsWith(`${filename}.backup.`)).length;
    } catch (error) {
      return 0;
    }
  }

  async exportToCSV(filename, fields = null) {
    try {
      const data = await this.readFile(filename);
      
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('No data to export');
      }
      
      // Determine fields to export
      const exportFields = fields || Object.keys(data[0]);
      
      // Create CSV header
      let csv = exportFields.join(',') + '\n';
      
      // Add data rows
      data.forEach(item => {
        const row = exportFields.map(field => {
          const value = item[field];
          if (value === null || value === undefined) return '';
          if (typeof value === 'object') return JSON.stringify(value).replace(/"/g, '""');
          return String(value).replace(/"/g, '""');
        });
        csv += row.join(',') + '\n';
      });
      
      return csv;
    } catch (error) {
      logger.error(`Error exporting ${filename} to CSV:`, error);
      throw error;
    }
  }

  async importFromCSV(filename, csvData) {
    try {
      const lines = csvData.trim().split('\n');
      if (lines.length < 2) {
        throw new Error('CSV data must contain at least header and one data row');
      }
      
      const headers = lines[0].split(',').map(h => h.trim());
      const records = [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = this.parseCSVLine(lines[i]);
        const record = {};
        
        headers.forEach((header, index) => {
          if (values[index] !== undefined) {
            try {
              // Try to parse as JSON for object/array values
              record[header] = JSON.parse(values[index]);
            } catch {
              // Keep as string if not valid JSON
              record[header] = values[index];
            }
          }
        });
        
        records.push(record);
      }
      
      await this.writeFile(filename, records);
      return { imported: records.length, filename };
    } catch (error) {
      logger.error(`Error importing CSV to ${filename}:`, error);
      throw error;
    }
  }

  parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];
      
      if (char === '"' && nextChar === '"') {
        current += '"';
        i++; // Skip next quote
      } else if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current);
    return values;
  }

  async encryptFile(filename, key, algorithm = 'aes-256-gcm') {
    try {
      const data = await this.readFile(filename);
      const jsonString = JSON.stringify(data);
      
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv(algorithm, key, iv);
      const encrypted = Buffer.concat([
        cipher.update(jsonString, 'utf8'),
        cipher.final()
      ]);
      const tag = cipher.getAuthTag();
      
      const encryptedData = {
        encrypted: encrypted.toString('base64'),
        iv: iv.toString('base64'),
        tag: tag.toString('base64'),
        algorithm
      };
      
      const encryptedFilename = `${filename}.encrypted`;
      await this.writeFile(encryptedFilename, encryptedData);
      
      logger.info(`File encrypted: ${encryptedFilename}`);
      return encryptedFilename;
    } catch (error) {
      logger.error(`Error encrypting file ${filename}:`, error);
      throw error;
    }
  }

  async decryptFile(encryptedFilename, key) {
    try {
      const encryptedData = await this.readFile(encryptedFilename);
      
      const decipher = crypto.createDecipheriv(
        encryptedData.algorithm,
        key,
        Buffer.from(encryptedData.iv, 'base64')
      );
      decipher.setAuthTag(Buffer.from(encryptedData.tag, 'base64'));
      
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedData.encrypted, 'base64')),
        decipher.final()
      ]);
      
      const data = JSON.parse(decrypted.toString('utf8'));
      
      const originalFilename = encryptedFilename.replace('.encrypted', '');
      await this.writeFile(originalFilename, data);
      
      logger.info(`File decrypted: ${originalFilename}`);
      return originalFilename;
    } catch (error) {
      logger.error(`Error decrypting file ${encryptedFilename}:`, error);
      throw error;
    }
  }

  async cleanupOldBackups(maxBackups = 10) {
    try {
      const backupDir = path.join(this.basePath, 'backups');
      const files = await fs.readdir(backupDir);
      
      const backupFiles = files.filter(file => file.includes('.backup.'));
      if (backupFiles.length <= maxBackups) {
        return { deleted: 0, remaining: backupFiles.length };
      }
      
      // Sort by timestamp (newest first)
      backupFiles.sort((a, b) => {
        const timestampA = a.split('.backup.')[1];
        const timestampB = b.split('.backup.')[1];
        return timestampB.localeCompare(timestampA);
      });
      
      const filesToDelete = backupFiles.slice(maxBackups);
      for (const file of filesToDelete) {
        await fs.unlink(path.join(backupDir, file));
      }
      
      logger.info(`Cleaned up ${filesToDelete.length} old backups`);
      return {
        deleted: filesToDelete.length,
        remaining: maxBackups,
        files: filesToDelete
      };
    } catch (error) {
      logger.error('Error cleaning up old backups:', error);
      throw error;
    }
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  async listFiles() {
    try {
      const files = await fs.readdir(this.basePath);
      const fileStats = [];
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const stats = await this.getFileStats(file);
          fileStats.push(stats);
        }
      }
      
      return fileStats;
    } catch (error) {
      logger.error('Error listing files:', error);
      throw error;
    }
  }

  async deleteFile(filename) {
    try {
      const filePath = path.join(this.basePath, filename);
      await fs.unlink(filePath);
      logger.info(`File deleted: ${filename}`);
      return true;
    } catch (error) {
      logger.error(`Error deleting file ${filename}:`, error);
      throw error;
    }
  }
}

module.exports = new FileHandler();