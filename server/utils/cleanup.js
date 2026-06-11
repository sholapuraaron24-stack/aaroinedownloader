'use strict';
const fs = require('fs');
const path = require('path');

const TEMP_DIR = path.join(__dirname, '..', '..', 'tmp');
const MAX_AGE_MS = (parseInt(process.env.CLEANUP_INTERVAL) || 300) * 1000;

function ensureTempDir() {
  if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
}

/**
 * Delete temp files older than MAX_AGE_MS.
 */
function cleanupTempFiles() {
  ensureTempDir();
  try {
    const files = fs.readdirSync(TEMP_DIR);
    const now = Date.now();
    let removed = 0;
    for (const file of files) {
      if (file === '.gitkeep') continue;
      const fp = path.join(TEMP_DIR, file);
      try {
        const stat = fs.statSync(fp);
        if (now - stat.mtimeMs > MAX_AGE_MS) {
          fs.unlinkSync(fp);
          removed++;
        }
      } catch { /* already deleted */ }
    }
    // Silent cleanup — no log spam for routine file deletion
  } catch (err) {
    console.error('[Cleanup] Error:', err.message);
  }
}

/**
 * Delete a specific temp file immediately.
 */
function deleteTempFile(filePath) {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch { /* ignore */ }
}

/**
 * Start background cleanup loop.
 */
function cleanupLoop() {
  ensureTempDir();
  cleanupTempFiles(); // run immediately
  setInterval(cleanupTempFiles, MAX_AGE_MS);
}

module.exports = { cleanupLoop, cleanupTempFiles, deleteTempFile, ensureTempDir, TEMP_DIR };
