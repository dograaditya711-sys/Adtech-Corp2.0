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
app.use(cors());
app.use(express.json({ limit: '1mb' }));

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

// Production mein built React frontend aur .well-known/assetlinks.json serve karein
const clientDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { dotfiles: 'allow' }));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/downloads') ||
      req.path.startsWith('/.well-known')
    ) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

// Large video uploads & FFmpeg exports ke liye timeout off
server.requestTimeout = 0;
server.headersTimeout = 0;
server.timeout = 0;