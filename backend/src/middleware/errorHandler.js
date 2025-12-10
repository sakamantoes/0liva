const logger = require('../utils/logger');

class ErrorHandler {
  static handleError(error, req, res, next) {
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';
    const stack = process.env.NODE_ENV === 'development' ? error.stack : undefined;

    // Log error
    logger.error({
      message: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });

    // Handle specific error types
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details || error.message
      });
    }

    if (error.name === 'UnauthorizedError') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }

    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'File Too Large',
        message: 'The file size exceeds the maximum allowed limit'
      });
    }

    // Database errors
    if (error.code === 'ENOENT') {
      return res.status(500).json({
        error: 'Database Error',
        message: 'Database file not found'
      });
    }

    if (error.name === 'SyntaxError' && error.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'Invalid JSON',
        message: 'The request body contains invalid JSON'
      });
    }

    // Default error response
    const response = {
      error: message,
      timestamp: new Date().toISOString(),
      path: req.path
    };

    // Include stack trace in development
    if (stack) {
      response.stack = stack;
    }

    res.status(statusCode).json(response);
  }

  static notFound(req, res, next) {
    const error = new Error(`Route not found: ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
  }

  static asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  static validateRequest(schema) {
    return (req, res, next) => {
      try {
        const { error, value } = schema.validate(req.body, {
          abortEarly: false,
          stripUnknown: true
        });

        if (error) {
          const validationError = new Error('Validation failed');
          validationError.statusCode = 400;
          validationError.details = error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message
          }));
          throw validationError;
        }

        req.body = value;
        next();
      } catch (error) {
        next(error);
      }
    };
  }
}

module.exports = ErrorHandler;