const Joi = require('joi');

const validationSchemas = {
  // Encryption validation
  testProtocol: Joi.object({
    protocol: Joi.string()
      .valid(
        'AES-128-CBC',
        'AES-192-CBC',
        'AES-256-CBC',
        'AES-128-GCM',
        'AES-256-GCM',
        'DES-CBC',
        '3DES-CBC',
        'RSA-OAEP',
        'RSA-PKCS1',
        'ChaCha20-Poly1305'
      )
      .required(),
    dataSize: Joi.number()
      .integer()
      .min(1)
      .max(10485760) // 10MB max
      .default(1024),
    customData: Joi.string()
      .max(10485760) // 10MB max
  }),

  encryptData: Joi.object({
    protocol: Joi.string()
      .valid(
        'AES-128-CBC',
        'AES-192-CBC',
        'AES-256-CBC',
        'AES-128-GCM',
        'AES-256-GCM',
        'DES-CBC',
        '3DES-CBC',
        'RSA-OAEP',
        'RSA-PKCS1',
        'ChaCha20-Poly1305'
      )
      .required(),
    data: Joi.string().required(),
    key: Joi.string().required(),
    iv: Joi.string().when('protocol', {
      is: Joi.string().regex(/^(AES|DES|ChaCha20)/),
      then: Joi.string().required(),
      otherwise: Joi.optional()
    }),
    encoding: Joi.string()
      .valid('base64', 'hex', 'utf8')
      .default('base64')
  }),

  decryptData: Joi.object({
    protocol: Joi.string()
      .valid(
        'AES-128-CBC',
        'AES-192-CBC',
        'AES-256-CBC',
        'AES-128-GCM',
        'AES-256-GCM',
        'DES-CBC',
        '3DES-CBC',
        'RSA-OAEP',
        'RSA-PKCS1',
        'ChaCha20-Poly1305'
      )
      .required(),
    encryptedData: Joi.string().required(),
    key: Joi.string().required(),
    iv: Joi.string().when('protocol', {
      is: Joi.string().regex(/^(AES|DES|ChaCha20)/),
      then: Joi.string().required(),
      otherwise: Joi.optional()
    }),
    tag: Joi.string(),
    encoding: Joi.string()
      .valid('base64', 'hex', 'utf8')
      .default('base64')
  }),

  // Performance validation
  measurePerformance: Joi.object({
    protocol: Joi.string()
      .valid(
        'AES-128-CBC',
        'AES-192-CBC',
        'AES-256-CBC',
        'AES-128-GCM',
        'AES-256-GCM',
        'DES-CBC',
        '3DES-CBC',
        'ChaCha20-Poly1305'
      )
      .required(),
    iterations: Joi.number()
      .integer()
      .min(1)
      .max(10000)
      .default(100),
    dataSizes: Joi.array()
      .items(Joi.number().integer().min(1).max(10485760))
      .min(1)
      .max(10)
      .default([128, 1024, 8192, 65536])
  }),

  simulateNetwork: Joi.object({
    protocol: Joi.string()
      .valid(
        'TCP',
        'UDP',
        'TLS',
        'AES-128-CBC',
        'AES-256-CBC',
        'AES-256-GCM'
      )
      .required(),
    data: Joi.string().required(),
    options: Joi.object({
      latency: Joi.number()
        .min(0)
        .max(10000)
        .default(100),
      packetLoss: Joi.number()
        .min(0)
        .max(100)
        .default(0),
      bandwidth: Joi.number()
        .min(1000)
        .max(1000000000)
        .default(1000000),
      encryption: Joi.boolean().default(true)
    }).default({})
  }),

  startTestServer: Joi.object({
    port: Joi.number()
      .integer()
      .min(1024)
      .max(65535)
      .required(),
    protocol: Joi.string()
      .valid('TCP', 'UDP', 'TLS')
      .default('TCP')
  }),

  measureLatency: Joi.object({
    host: Joi.string()
      .hostname()
      .required(),
    port: Joi.number()
      .integer()
      .min(1)
      .max(65535)
      .required(),
    dataSize: Joi.number()
      .integer()
      .min(1)
      .max(65536)
      .default(1024)
  }),

  // Report validation
  generateComparativeReport: Joi.object({
    protocols: Joi.array()
      .items(Joi.string().valid(
        'AES-128-CBC',
        'AES-192-CBC',
        'AES-256-CBC',
        'AES-128-GCM',
        'AES-256-GCM',
        'DES-CBC',
        '3DES-CBC',
        'ChaCha20-Poly1305'
      ))
      .min(2)
      .max(10)
      .required(),
    format: Joi.string()
      .valid('json', 'csv', 'pdf')
      .default('json')
  }),

  // Date range validation
  dateRange: Joi.object({
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')),
    format: Joi.string()
      .valid('json', 'csv', 'pdf')
      .default('json')
  })
};

// Helper function to validate request
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body || req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const validationError = new Error('Validation failed');
      validationError.statusCode = 400;
      validationError.details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));
      return next(validationError);
    }

    // Update request with validated data
    if (req.body) req.body = value;
    if (req.query) req.query = value;
    
    next();
  };
};

// Validate parameters
const validateParams = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const validationError = new Error('Invalid parameters');
      validationError.statusCode = 400;
      validationError.details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      return next(validationError);
    }

    req.params = value;
    next();
  };
};

module.exports = {
  validationSchemas,
  validate,
  validateParams
};