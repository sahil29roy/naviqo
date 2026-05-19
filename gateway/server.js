const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 8000;

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8001';
const DELIVERY_SERVICE_URL = process.env.DELIVERY_SERVICE_URL || 'http://localhost:8002';

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'API Gateway', timestamp: new Date() });
});

// Proxy helper function
const proxyRequest = (targetUrl) => async (req, res) => {
  const url = `${targetUrl}${req.originalUrl}`;
  try {
    const response = await axios({
      method: req.method,
      url,
      data: req.body,
      headers: {
        ...req.headers,
        host: new URL(targetUrl).host, // overwrite host header to match target
      },
      params: req.query,
      validateStatus: () => true // Allow all status codes to be forwarded
    });
    
    // Set headers from microservice response
    Object.entries(response.headers).forEach(([key, value]) => {
      res.setHeader(key, value);
    });

    res.status(response.status).send(response.data);
  } catch (error) {
    console.error(`Proxy error for path ${req.originalUrl}:`, error.message);
    res.status(502).json({
      error: 'Bad Gateway',
      message: `Failed to connect to microservice: ${error.message}`
    });
  }
};

// Route mapping
app.all('/api/auth*', proxyRequest(AUTH_SERVICE_URL));
app.all('/api/deliveries*', proxyRequest(DELIVERY_SERVICE_URL));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: 'Route not mapped in API Gateway' });
});

app.listen(PORT, () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`🔑 Auth Service Target: ${AUTH_SERVICE_URL}`);
  console.log(`📦 Delivery Service Target: ${DELIVERY_SERVICE_URL}`);
});
