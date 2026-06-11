'use strict';
require('dotenv').config();

const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const { cleanupLoop } = require('./utils/cleanup');
const apiRouter = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

/* ── Security ── */
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:    ["'self'"],
      // External scripts are not loaded; only our own /js/app.js
      scriptSrc:     ["'self'"],
      // Inline event handlers are explicitly forbidden
      scriptSrcAttr: ["'none'"],
      // Styles may be inline (CSS-in-HTML) + Google Fonts
      styleSrc:      ["'self'", "'unsafe-inline'", 'fonts.googleapis.com', 'fonts.gstatic.com'],
      fontSrc:       ["'self'", 'fonts.gstatic.com', 'fonts.googleapis.com'],
      // Thumbnails come from YouTube CDN
      imgSrc:        ["'self'", 'data:', 'https://img.youtube.com', 'https://i.ytimg.com', 'https://i3.ytimg.com'],
      // SSE + API are same-origin only
      connectSrc:    ["'self'"],
      objectSrc:     ["'none'"],
      baseUri:       ["'self'"],
      formAction:    ["'self'"],
    },
  },
}));

/* ── CORS ── */
app.use(cors({ origin: process.env.NODE_ENV === 'production' ? false : '*' }));

/* ── Compression ── */
app.use(compression());

/* ── Logging ── */
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

/* ── Body parsing ── */
app.use(express.json({ limit: '1mb' }));

/* ── Global rate limiting ── */
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a few minutes.' },
}));

/* ── Static files ── */
app.use(express.static(path.join(__dirname, '..', 'public')));

/* ── API routes ── */
app.use('/api', apiRouter);

/* ── SPA fallback ── */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

/* ── Error handler ── */
app.use((err, req, res, _next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

/* ── Start ── */
app.listen(PORT, () => {
  process.stdout.write(`Aaroine ready → http://localhost:${PORT}\n`);
});

/* ── Cleanup loop ── */
cleanupLoop();
