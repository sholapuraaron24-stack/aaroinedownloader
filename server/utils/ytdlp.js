'use strict';
/**
 * server/utils/ytdlp.js
 * Wraps yt-dlp binary (or system install) for metadata fetch and download.
 */
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const BIN_DIR = path.join(__dirname, '..', '..', 'bin');
const SYSTEM_MARKER = path.join(BIN_DIR, '.use-system');
const YTDLP_BIN_NAME = os.platform() === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';

/**
 * Resolve the yt-dlp executable path.
 * Priority: 1) system PATH  2) local bin/ download
 */
function getYtDlpBin() {
  // If setup script marked system install
  if (fs.existsSync(SYSTEM_MARKER)) return 'yt-dlp';
  // Check local download
  const local = path.join(BIN_DIR, YTDLP_BIN_NAME);
  if (fs.existsSync(local)) return local;
  // Fallback: hope it's in PATH
  return 'yt-dlp';
}

/**
 * Run yt-dlp with given args and return stdout as string.
 */
function runYtDlp(args, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const bin = getYtDlpBin();
    execFile(bin, args, { timeout, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const msg = stderr || err.message || 'yt-dlp error';
        return reject(new Error(msg.split('\n')[0].slice(0, 300)));
      }
      resolve(stdout);
    });
  });
}

/**
 * Validate and extract YouTube video ID.
 */
function extractVideoId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

/**
 * Fetch video metadata using yt-dlp --dump-json.
 * Only the fields required by the frontend are extracted.
 * The raw yt-dlp response is never logged or forwarded.
 * Returns: { id, title, durationStr, thumbnail }
 */
async function getMetadata(url) {
  const videoId = extractVideoId(url);
  if (!videoId) throw new Error('Invalid YouTube URL');

  const raw = await runYtDlp([
    '--dump-json',
    '--no-playlist',
    '--no-warnings',
    url,
  ], 25000);

  // Parse then immediately discard everything except what the frontend needs.
  let id, title, duration, thumbnail;
  try {
    const info = JSON.parse(raw);
    id        = String(info.id        || videoId);
    title     = String(info.title     || 'Untitled');
    duration  = Number(info.duration  || 0);
    // Prefer the explicit thumbnail field; fall back to YouTube's CDN.
    thumbnail = (typeof info.thumbnail === 'string' && info.thumbnail)
      ? info.thumbnail
      : `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
    // info is now eligible for GC — no reference retained.
  } catch {
    throw new Error('Could not parse video metadata');
  }

  return {
    id,
    title,
    durationStr: formatDuration(duration),
    thumbnail,
  };
}

/**
 * Download and convert using yt-dlp + ffmpeg.
 * @param {string} url - YouTube URL
 * @param {string} format - 'mp3' | 'mp4'
 * @param {string} quality - e.g. '320', '192', '128', '1080', '720', '480'
 * @param {string} outputPath - full output file path
 * @param {Function} onProgress - called with 0-100 percent
 */
function download(url, format, quality, outputPath, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const bin = getYtDlpBin();
    let args;

    if (format === 'mp3') {
      const audioBitrate = quality.replace(/[^0-9]/g, '') + 'k'; // e.g. "320k"
      args = [
        '-x',
        '--audio-format', 'mp3',
        '--audio-quality', audioBitrate,
        '--no-playlist',
        '--no-warnings',
        '--progress',
        '-o', outputPath,
        url,
      ];
    } else {
      // mp4
      const height = quality.replace(/[^0-9]/g, ''); // e.g. "1080"
      args = [
        '-f', `bestvideo[height<=${height}][ext=mp4]+bestaudio[ext=m4a]/best[height<=${height}][ext=mp4]/best[height<=${height}]`,
        '--merge-output-format', 'mp4',
        '--no-playlist',
        '--no-warnings',
        '--progress',
        '-o', outputPath,
        url,
      ];
    }

    const proc = require('child_process').spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let lastPercent = 0;
    let stderr = '';

    const parseProgress = (line) => {
      // yt-dlp progress: "[download]  45.6% of ..."
      const m = line.match(/\[download\]\s+([\d.]+)%/);
      if (m) {
        const pct = Math.floor(parseFloat(m[1]));
        if (pct > lastPercent) { lastPercent = pct; onProgress(pct); }
      }
      // ffmpeg progress
      const fm = line.match(/time=(\d+):(\d+):([\d.]+)/);
      if (fm) {
        const secs = parseInt(fm[1]) * 3600 + parseInt(fm[2]) * 60 + parseFloat(fm[3]);
        onProgress(Math.min(99, Math.floor((secs / 300) * 100)));
      }
    };

    proc.stdout.on('data', d => { d.toString().split('\n').forEach(parseProgress); });
    proc.stderr.on('data', d => { const s = d.toString(); stderr += s; s.split('\n').forEach(parseProgress); });

    proc.on('close', (code) => {
      if (code === 0) { onProgress(100); resolve(); }
      else reject(new Error(stderr.split('\n').filter(Boolean).pop()?.slice(0, 300) || `yt-dlp exited with code ${code}`));
    });
    proc.on('error', (err) => {
      if (err.code === 'ENOENT') {
        reject(new Error('yt-dlp not found. Please install it: https://github.com/yt-dlp/yt-dlp#installation'));
      } else {
        reject(err);
      }
    });
  });
}

function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

module.exports = { getMetadata, download, extractVideoId, getYtDlpBin };
