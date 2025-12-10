const express = require('express');
const router = express.Router();
const performanceController = require('../controllers/performanceController');

// Measure performance of specific protocol
router.post('/measure', performanceController.measurePerformance);

// Run comprehensive benchmark
router.post('/benchmark', performanceController.runBenchmark);

// Simulate network transmission
router.post('/simulate-network', performanceController.simulateNetwork);

// Get system metrics
router.get('/system-metrics', performanceController.getSystemMetrics);

// Get performance history
router.get('/history', performanceController.getPerformanceHistory);

// Start test server
router.post('/start-server', performanceController.startTestServer);

// Stop test server
router.post('/stop-server', performanceController.stopTestServer);

module.exports = router;