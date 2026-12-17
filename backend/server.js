require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('./database');

const authRoutes = require('./routes/auth');
const pdfRoutes = require('./routes/pdf');
const toolRoutes = require('./routes/tools');
const editorRoutes = require('./routes/editor');
const mediaRoutes = require('./routes/media');
const downloaderRoutes = require('./routes/downloader');

const app = express();
const FRONTEND_URL = (process.env.FRONTEND_URL || 'https://adtech-corp2-0.vercel.app').replace(/\/+$/, '');

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Prevent Google from indexing backend API or download routes on Render
app.use(['/api', '/downloads'], (req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

const downloadsDir = path.join(__dirname, 'downloads');
fs.mkdirSync(downloadsDir, { recursive: true });
app.use('/downloads', express.static(downloadsDir));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/pdf', pdfRoutes);
app.use('/api/tools', toolRoutes);
app.use('/api/editor', editorRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/downloader', downloaderRoutes);

// Keep /.well-known/assetlinks.json accessible if present
const wellKnownDir = path.join(__dirname, '..', 'frontend', 'dist', '.well-known');
if (fs.existsSync(wellKnownDir)) {
  app.use('/.well-known', express.static(wellKnownDir, { dotfiles: 'allow' }));
}

// Permanently redirect all Render web page visits to Vercel
app.get('*', (req, res) => {
  if (
    req.path.startsWith('/api') ||
    req.path.startsWith('/downloads') ||
    req.path.startsWith('/.well-known')
  ) {
    return res.status(404).json({ error: 'Not found' });
  }
  return res.redirect(301, `${FRONTEND_URL}${req.originalUrl}`);
});

app.use((err, req, res, next) => {
  res.status(err.status || 400).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

// Large video uploads & FFmpeg exports ke liye timeout off
server.requestTimeout = 0;
server.headersTimeout = 0;
server.timeout = 0;