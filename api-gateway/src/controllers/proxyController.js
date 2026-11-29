const axios = require('axios');

const CORE_SERVICE_URL = process.env.CORE_SERVICE_URL || 'http://localhost:5002';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || 'pathpilot-local-internal-token';

/**
 * Universal Reverse Proxy Handler
 * Forwards HTTP requests to downstream microservices, passing headers, query params, and body.
 */
async function forwardRequest(targetBaseUrl, pathPrefix, req, res, next) {
  try {
    // Strip the gateway route prefix and build downstream URL
    // e.g. /api/v1/core/goals -> targetBaseUrl + /api/v1/core/goals
    // e.g. /api/v1/ai/roadmap/generate -> targetBaseUrl + /ai/v1/roadmap/generate
    let targetPath = req.originalUrl.split('?')[0];
    if (pathPrefix) {
      targetPath = targetPath.replace(pathPrefix.from, pathPrefix.to);
    }

    const targetUrl = `${targetBaseUrl}${targetPath}`;

    // Forward relevant headers + attach authenticated user context
    const headers = { ...req.headers };
    delete headers.host;
    delete headers['content-length'];

    if (req.user) {
      headers['x-user-id'] = req.user.id;
      headers['x-user-email'] = req.user.email;
      headers['x-user-role'] = req.user.role;
    }
    if (targetBaseUrl === CORE_SERVICE_URL) {
      headers['x-internal-service-token'] = INTERNAL_SERVICE_TOKEN;
    }

    const response = await axios({
      method: req.method,
      url: targetUrl,
      params: req.query,
      data: req.body,
      headers,
      timeout: 60000, // 60 seconds (generous for LLM multi-agent generation)
      validateStatus: () => true, // Forward all status codes directly
    });

    // Pass downstream headers
    for (const [key, value] of Object.entries(response.headers)) {
      if (['content-type', 'cache-control'].includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    }

    return res.status(response.status).json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({
        status: 'ERROR',
        error: 'Service Unavailable',
        message: `Downstream service at ${targetBaseUrl} is currently unreachable.`,
      });
    }
    if (err.code === 'ECONNABORTED') {
      return res.status(504).json({
        status: 'ERROR',
        error: 'Gateway Timeout',
        message: `Downstream service at ${targetBaseUrl} timed out after 60 seconds.`,
      });
    }
    next(err);
  }
}

/**
 * Proxy to Roadmap Core Service (Node.js/Prisma/PostgreSQL on port 5002)
 */
async function proxyToCore(req, res, next) {
  await forwardRequest(CORE_SERVICE_URL, null, req, res, next);
}

/**
 * Proxy to AI Orchestrator Service (Python/FastAPI/LangGraph on port 5001)
 * Maps /api/v1/ai/* -> /ai/v1/*
 */
async function proxyToAI(req, res, next) {
  await forwardRequest(
    AI_SERVICE_URL,
    { from: '/api/v1/ai', to: '/ai/v1' },
    req,
    res,
    next
  );
}

module.exports = {
  proxyToCore,
  proxyToAI,
};
