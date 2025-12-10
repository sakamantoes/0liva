const express = require('express');
const router = express.Router();
const database = require('../config/database');

// Test endpoint
router.get('/test', async (req, res) => {
  try {
    // Test database connection
    await database.read('encryption_tests.json');
    
    res.json({
      status: 'success',
      message: 'Backend is working correctly!',
      timestamp: new Date().toISOString(),
      database: 'connected'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});

// Get system info
router.get('/system', (req, res) => {
  res.json({
    nodeVersion: process.version,
    platform: process.platform,
    memory: process.memoryUsage(),
    uptime: process.uptime()
  });
});

module.exports = router;