const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const postmortemRoutes = require('./routes/postmortemRoutes');
const statsRoutes = require('./routes/statsRoutes');

const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const securityHeaders = require('./middleware/securityHeaders');
const verifyBrowserRequest = require('./middleware/verifyBrowserRequest');

// Keep application creation separate from server startup.
const app = express();

// Do not trust forwarded IP headers until the
// production proxy configuration has been verified.
app.set('trust proxy', false);

// Allow only explicitly configured frontend origins.
const allowedOrigins = (
  process.env.CLIENT_URL ||
  'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');

// Apply security headers to all responses.
app.use(securityHeaders);

// Restrict cross-origin requests to trusted origins.
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// Preserve the existing request body size limit.
app.use(express.json({ limit: '100kb' }));

// Verify browser requests before authentication
// and protected application routes.
app.use('/api', verifyBrowserRequest);

// Public health check.
const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');

  res.json({
    success: true,
    status: 'ok',
    database:
      DB_STATES[mongoose.connection.readyState] ||
      'unknown',
    time: new Date().toISOString(),
  });
});

// Authentication routes.
app.use('/api/auth', authRoutes);

// Protected application routes.
// Authentication and role permissions are
// enforced inside the respective routers.
app.use('/api/services', serviceRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/postmortems', postmortemRoutes);
app.use('/api/stats', statsRoutes);

// These middleware functions must remain last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
