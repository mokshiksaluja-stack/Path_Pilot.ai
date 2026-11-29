/**
 * Centralized Error Handling Middleware for API Gateway
 */
function errorHandler(err, req, res, next) {
  const statusCode = err.status || err.statusCode || 500;
  
  // Format meaningful error message
  const errorResponse = {
    status: 'ERROR',
    statusCode,
    message: err.message || 'Internal Gateway Error',
  };

  // If error originated from downstream microservice (e.g. axios proxy)
  if (err.response) {
    errorResponse.downstreamStatus = err.response.status;
    errorResponse.downstreamData = err.response.data;
  }

  // Include stack trace only in development
  if (process.env.NODE_ENV !== 'production') {
    errorResponse.stack = err.stack;
  }

  console.error(`💥 [API Gateway Error] ${req.method} ${req.originalUrl}:`, err.message);

  res.status(statusCode).json(errorResponse);
}

module.exports = errorHandler;

