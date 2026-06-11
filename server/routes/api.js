'use strict';
/**
 * server/routes/api.js
 * API routes:
 *   GET  /api/health           - server health check
 *   POST /api/metadata         - fetch YouTube video info
 *   POST /api/convert          - start async conversion job
 *   GET  /api/progress/:jobId  - SSE stream of job progress
 *   GET  /api/download/:jobId  - serve completed file
 *   DELETE /api/job/:jobId     - cancel / cleanup job
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const sanitize = require('sanitize-filename');

const router = express.Router();
const { getMetadata, download, extractVideoId } = require('../utils/ytdlp');
const { createJob, getJob, updateJob, deleteJob, canStartNew, incrementActive, decrementActive } = require('../utils/jobs');
const { deleteTempFile, ensureTempDir, TEMP_DIR } = require('../utils/cleanup');

const VALID_FORMATS = ['mp3', 'mp4'];
const VALID_AUDIO_QUALITIES = ['320', '192', '128'];
const VALID_VIDEO_QUALITIES = ['1080', '720', '480'];

/* ─── Health ─── */
router.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), ts: Date.now() });
});

/* ─── Metadata ─── */
router.post('/metadata', async (req, res) => {
  const { url } = req.body;
  if (!url || typeof url !== 'string') return res.status(400).json({ error: 'url is required' });

  const id = extractVideoId(url.trim());
  if (!id) return res.status(400).json({ error: 'Invalid YouTube URL' });

  try {
    const meta = await getMetadata(url.trim());
    res.json({ success: true, meta });
  } catch (err) {
    console.error('[Metadata] fetch failed:', err.message);
    res.status(422).json({ error: err.message });
  }
});

/* ─── Start conversion ─── */
router.post('/convert', async (req, res) => {
  const { url, format = 'mp3', quality } = req.body;

  if (!url || typeof url !== 'string') return res.status(400).json({ error: 'url is required' });

  const cleanUrl = url.trim();
  const videoId = extractVideoId(cleanUrl);
  if (!videoId) return res.status(400).json({ error: 'Invalid YouTube URL' });

  const fmt = format.toLowerCase();
  if (!VALID_FORMATS.includes(fmt)) return res.status(400).json({ error: `format must be one of: ${VALID_FORMATS.join(', ')}` });

  // Validate and normalise quality
  const rawQuality = String(quality || '').replace(/[^0-9]/g, '');
  let cleanQuality;
  if (fmt === 'mp3') {
    cleanQuality = VALID_AUDIO_QUALITIES.includes(rawQuality) ? rawQuality : '320';
  } else {
    cleanQuality = VALID_VIDEO_QUALITIES.includes(rawQuality) ? rawQuality : '1080';
  }

  if (!canStartNew()) {
    return res.status(429).json({ error: 'Server is busy. Please try again in a moment.' });
  }

  const jobId = createJob();
  res.json({ success: true, jobId });

  // Run conversion in background
  runConversion(jobId, cleanUrl, fmt, cleanQuality).catch(err => {
    console.error('[Convert] Unhandled:', err.message);
  });
});

/* ─── SSE progress stream ─── */
router.get('/progress/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = getJob(jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  // Send current state immediately
  const current = getJob(jobId);
  if (current) send(current);

  // Poll every 400ms
  const interval = setInterval(() => {
    const j = getJob(jobId);
    if (!j) { clearInterval(interval); res.end(); return; }
    send(j);
    if (j.status === 'ready' || j.status === 'error') {
      clearInterval(interval);
      setTimeout(() => res.end(), 500);
    }
  }, 400);

  req.on('close', () => clearInterval(interval));
});

/* ─── Download completed file ─── */
router.get('/download/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = getJob(jobId);

  if (!job) return res.status(404).json({ error: 'Job not found' });
  if (job.status !== 'ready') return res.status(409).json({ error: `Job is ${job.status}, not ready` });
  if (!job.filePath || !fs.existsSync(job.filePath)) {
    return res.status(410).json({ error: 'File no longer available' });
  }

  const fileName = job.fileName || `aaroine-download.${job.filePath.split('.').pop()}`;
 const safeFileName = sanitize(fileName) || 'video.mp4';

res.setHeader(
  'Content-Disposition',
  `attachment; filename="${safeFileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
);

res.setHeader('Content-Type', job.mimeType || 'application/octet-stream');
  res.setHeader('Content-Type', job.mimeType || 'application/octet-stream');

  const stream = fs.createReadStream(job.filePath);
  stream.pipe(res);
  stream.on('error', (err) => {
    console.error('[Download] Stream error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'File stream error' });
  });

  // Cleanup after download
  res.on('finish', () => {
    setTimeout(() => {
      deleteTempFile(job.filePath);
      deleteJob(jobId);
    }, 2000);
  });
});

/* ─── Cancel/cleanup job ─── */
router.delete('/job/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = getJob(jobId);
  if (job && job.filePath) deleteTempFile(job.filePath);
  deleteJob(jobId);
  res.json({ success: true });
});

/* ─── Background conversion logic ─── */
async function runConversion(jobId, url, fmt, quality) {
  ensureTempDir();
  incrementActive();

  try {
    // Step 1: Fetch metadata
    updateJob(jobId, { status: 'fetching', progress: 5 });
    let meta;
    try {
      meta = await getMetadata(url);
    } catch (err) {
      updateJob(jobId, { status: 'error', error: `Metadata error: ${err.message}` });
      return;
    }
    updateJob(jobId, { meta, progress: 15 });

    // Step 2: Build output path
    const ext = fmt === 'mp3' ? 'mp3' : 'mp4';
    const safeTitle = sanitize(meta.title || 'video').slice(0, 80).trim() || 'video';
    const fileName = `${safeTitle} [${quality}${fmt === 'mp3' ? 'kbps' : 'p'}].${ext}`;
    const filePath = path.join(TEMP_DIR, `${jobId}.${ext}`);

    updateJob(jobId, { status: 'converting', progress: 20 });

    // Step 3: Download + convert
    await download(url, fmt, quality, filePath, (pct) => {
      // Map yt-dlp 0-100 to our 20-98 range
      const mapped = 20 + Math.floor(pct * 0.78);
      updateJob(jobId, { progress: mapped });
    });

    // Step 4: Verify output
    if (!fs.existsSync(filePath)) {
      throw new Error('Conversion finished but output file not found');
    }
    const stat = fs.statSync(filePath);
    if (stat.size < 1024) {
      deleteTempFile(filePath);
      throw new Error('Output file is too small — conversion may have failed');
    }

    const mimeType = fmt === 'mp3' ? 'audio/mpeg' : 'video/mp4';
    updateJob(jobId, {
      status: 'ready',
      progress: 100,
      filePath,
      fileName,
      mimeType,
      fileSize: stat.size,
    });

    // Conversion complete — no verbose logging of titles or file paths

  } catch (err) {
    console.error(`[Convert] ✗ Job ${jobId}:`, err.message);
    updateJob(jobId, { status: 'error', error: err.message });
  } finally {
    decrementActive();
  }
}

module.exports = router;
