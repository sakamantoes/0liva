const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { validate, validationSchemas } = require('../middleware/validation');

// Generate performance report
router.get('/performance', 
  validate(validationSchemas.dateRange),
  reportController.generatePerformanceReport
);

// Generate comparative report
router.post('/comparative',
  validate(validationSchemas.generateComparativeReport),
  reportController.generateComparativeReport
);

// Generate security analysis
router.get('/security-analysis', reportController.generateSecurityAnalysis);

// Generate summary report
router.get('/summary', reportController.generateSummaryReport);

// Export data
router.get('/export', reportController.exportData);

// Get report history
router.get('/history', reportController.getReportHistory);

// Get specific report
router.get('/:id', reportController.getReportById);

// Delete report
router.delete('/:id', reportController.deleteReport);

module.exports = router;