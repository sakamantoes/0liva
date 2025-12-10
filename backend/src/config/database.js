const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class JSONDatabase {
  constructor() {
    this.basePath = path.join(process.cwd(), 'data');
    this.init();
  }

  async init() {
    try {
      await fs.mkdir(this.basePath, { recursive: true });
      
      // Initialize database files if they don't exist
      const files = [
        'encryption_tests.json',
        'performance_results.json',
        'protocol_configs.json',
        'network_simulations.json',
        'reports.json'
      ];

      for (const file of files) {
        const filePath = path.join(this.basePath, file);
        try {
          await fs.access(filePath);
        } catch {
          await fs.writeFile(filePath, JSON.stringify([], null, 2));
        }
      }
      
      console.log(`JSON database initialized successfully at: ${this.basePath}`);
      logger.info(`JSON database initialized at: ${this.basePath}`);
    } catch (error) {
      console.error('Failed to initialize database:', error);
      logger.error('Failed to initialize database:', error);
      throw error;
    }
  }

  async read(fileName) {
    try {
      const filePath = path.join(this.basePath, fileName);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      logger.error(`Error reading ${fileName}:`, error);
      throw error;
    }
  }

  async write(fileName, data) {
    try {
      const filePath = path.join(this.basePath, fileName);
      await fs.writeFile(filePath, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      logger.error(`Error writing ${fileName}:`, error);
      throw error;
    }
  }

  async insert(fileName, record) {
    const data = await this.read(fileName);
    record.id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    record.createdAt = record.createdAt || new Date().toISOString();
    data.push(record);
    await this.write(fileName, data);
    return record;
  }

  async update(fileName, id, updates) {
    const data = await this.read(fileName);
    const index = data.findIndex(item => item.id === id);
    if (index === -1) return null;
    
    data[index] = { 
      ...data[index], 
      ...updates, 
      updatedAt: new Date().toISOString() 
    };
    await this.write(fileName, data);
    return data[index];
  }

  async delete(fileName, id) {
    const data = await this.read(fileName);
    const filteredData = data.filter(item => item.id !== id);
    await this.write(fileName, filteredData);
    return true;
  }

  async find(fileName, query = {}) {
    const data = await this.read(fileName);
    return data.filter(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }

  async findOne(fileName, query) {
    const data = await this.read(fileName);
    return data.find(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }
}

module.exports = new JSONDatabase();