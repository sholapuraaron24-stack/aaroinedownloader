# Aaroine — Premium YouTube Converter

Full-stack YouTube to MP3/MP4 converter built with Node.js, Express, yt-dlp, and ffmpeg.

## Prerequisites

- **Node.js 18+**
- **yt-dlp** — auto-downloaded by `npm install`, or install manually:
  ```bash
  # macOS / Linux via pip
  pip install yt-dlp
  # or Homebrew
  brew install yt-dlp
  # Windows
  winget install yt-dlp
  ```
- **ffmpeg** — bundled via `@ffmpeg-installer/ffmpeg` (no system install needed)

## Quick Start

```bash
# 1. Install dependencies (also downloads yt-dlp binary)
npm install

# 2. Copy env file
cp .env.example .env

# 3. Start development server
npm run dev

# 4. Open in browser
open http://localhost:3000
```

## Production

```bash
npm start
```

Or with PM2:
```bash
npm install -g pm2
pm2 start server/index.js --name aaroine
pm2 save
```

## Folder Structure

```
aaroine-app/
├── server/
│   ├── index.js            # Express entry point
│   ├── routes/
│   │   └── api.js          # All API endpoints
│   └── utils/
│       ├── ytdlp.js        # yt-dlp wrapper
│       ├── jobs.js         # In-memory job queue
│       └── cleanup.js      # Temp file janitor
├── public/
│   ├── index.html          # Frontend
│   ├── css/style.css       # Dark glass styles
│   └── js/app.js           # Frontend logic + API calls
├── scripts/
│   └── setup.js            # Downloads yt-dlp binary
├── tmp/                    # Temporary converted files (auto-cleaned)
├── bin/                    # yt-dlp binary (auto-downloaded)
├── .env.example
├── .gitignore
└── package.json
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| POST | `/api/metadata` | Fetch video title, thumbnail, duration |
| POST | `/api/convert` | Start async conversion job |
| GET | `/api/progress/:jobId` | SSE stream of job progress (0–100%) |
| GET | `/api/download/:jobId` | Download completed file |
| DELETE | `/api/job/:jobId` | Cancel job and cleanup |

### POST /api/convert

Request:
```json
{
  "url": "https://youtube.com/watch?v=VIDEO_ID",
  "format": "mp3",
  "quality": "320"
}
```

Response:
```json
{ "success": true, "jobId": "uuid" }
```

### GET /api/progress/:jobId (SSE)

Emits JSON events:
```json
{
  "id": "uuid",
  "status": "converting",
  "progress": 65,
  "meta": { "title": "...", "thumbnail": "...", "durationStr": "3:42" },
  "filePath": null,
  "error": null
}
```

Status values: `queued → fetching → converting → ready | error`

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `MAX_CONCURRENT` | `3` | Max simultaneous conversions |
| `RATE_LIMIT_MAX` | `20` | Max requests per IP per 15 min |
| `CLEANUP_INTERVAL` | `300` | Seconds before temp files are deleted |

## Deployment (VPS / Cloud)

1. **Ensure ffmpeg is installed** on the system (or rely on bundled)
2. **Ensure yt-dlp is installed** system-wide for best reliability:
   ```bash
   sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
   sudo chmod +x /usr/local/bin/yt-dlp
   ```
3. Set `NODE_ENV=production` in `.env`
4. Run behind nginx with SSL for HTTPS

## Notes

- Converted files are stored in `tmp/` and auto-deleted within 5 minutes
- Rate limiting: 20 conversions per IP per 15 minutes
- Max concurrent jobs: 3 (configurable)
- Only public YouTube videos are supported (no age-restricted, private, or DRM content)
