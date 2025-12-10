const express = require('express');
const router = express.Router();
const encryptionController = require('../controllers/encryptionController');

// Get supported protocols
router.get('/protocols', encryptionController.getSupportedProtocols);

// Test specific protocol
router.post('/test', encryptionController.testProtocol);

// Run comparative analysis of all protocols
router.post('/analyze', encryptionController.runComparativeAnalysis);

// Encrypt data
router.post('/encrypt', encryptionController.encryptData);

// Decrypt data
router.post('/decrypt', encryptionController.decryptData);

// Generate keys for protocol
router.post('/generate-keys', encryptionController.generateKeys);

// Get test history
router.get('/history', encryptionController.getTestHistory);

module.exports = router;