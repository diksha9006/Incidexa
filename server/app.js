const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const serviceRoutes = require('./routes/serviceRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const postmortemRoutes = require('./routes/postmortemRoutes');
const statsRoutes = require('./routes/statsRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const securityHeaders = require('./middleware/securityHeaders');

// The Express app is created here and started in server.js.
// Keeping them separate lets the tests use the app without opening a port.
const app = express();

// CLIENT_URL can hold several allowed origins separated by commas.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim());

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));

// Health check. "status" tells you the API is running; "database" tells you whether
// MongoDB is connected right now (readyState 1 = connected).
const DB_STATES = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: DB_STATES[mongoose.connection.readyState] || 'unknown',
    time: new Date().toISOString(),
  });
});

app.use('/api/services', serviceRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/postmortems', postmortemRoutes);
app.use('/api/stats', statsRoutes);

// These two MUST come last
app.use(notFound);
app.use(errorHandler);

module.exports = app;
