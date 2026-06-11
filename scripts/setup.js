#!/usr/bin/env node
/**
 * scripts/setup.js
 * Runs after `npm install`. Downloads yt-dlp binary if not found.
 */
const { execSync, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');

const BIN_DIR = path.join(__dirname, '..', 'bin');
const platform = os.platform();
const arch = os.arch();

const YT_DLP_NAME = platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
const YT_DLP_PATH = path.join(BIN_DIR, YT_DLP_NAME);

function getDownloadUrl() {
  if (platform === 'win32') return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';
  if (platform === 'darwin') {
    return arch === 'arm64'
      ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos'
      : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos';
  }
  // Linux
  if (arch === 'arm64' || arch === 'aarch64') {
    return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64';
  }
  return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const follow = (u) => {
      https.get(u, (resp) => {
        if (resp.statusCode === 302 || resp.statusCode === 301) {
          return follow(resp.headers.location);
        }
        if (resp.statusCode !== 200) {
          return reject(new Error(`HTTP ${resp.statusCode}`));
        }
        resp.pipe(file);
        file.on('finish', () => file.close(resolve));
        file.on('error', reject);
      }).on('error', reject);
    };
    follow(url);
  });
}

async function main() {
  // Check if yt-dlp already exists in PATH
  const check = spawnSync('yt-dlp', ['--version'], { stdio: 'pipe' });
  if (check.status === 0) {
    console.log('✓ yt-dlp found in PATH:', check.stdout.toString().trim());
    // Write a marker so server knows to use system yt-dlp
    if (!fs.existsSync(BIN_DIR)) fs.mkdirSync(BIN_DIR, { recursive: true });
    fs.writeFileSync(path.join(BIN_DIR, '.use-system'), 'system');
    return;
  }

  // Download yt-dlp binary
  if (!fs.existsSync(BIN_DIR)) fs.mkdirSync(BIN_DIR, { recursive: true });

  if (fs.existsSync(YT_DLP_PATH)) {
    console.log('✓ yt-dlp binary already downloaded');
    return;
  }

  console.log('⬇  Downloading yt-dlp binary...');
  const url = getDownloadUrl();
  try {
    await downloadFile(url, YT_DLP_PATH);
    if (platform !== 'win32') {
      fs.chmodSync(YT_DLP_PATH, '755');
    }
    console.log('✓ yt-dlp downloaded to', YT_DLP_PATH);
  } catch (err) {
    console.warn('⚠  Could not auto-download yt-dlp:', err.message);
    console.warn('   Please install yt-dlp manually: https://github.com/yt-dlp/yt-dlp#installation');
    console.warn('   OR run: pip install yt-dlp');
  }
}

main().catch(console.error);
