'use strict';
/**
 * server/utils/jobs.js
 * In-memory job registry for tracking conversion progress.
 * Each job: { id, status, progress, meta, filePath, error, createdAt }
 */
const { v4: uuidv4 } = require('uuid');

const jobs = new Map();
const MAX_CONCURRENT = parseInt(process.env.MAX_CONCURRENT) || 3;

let activeCount = 0;

function createJob() {
  const id = uuidv4();
  jobs.set(id, {
    id,
    status: 'queued',   // queued | fetching | converting | ready | error
    progress: 0,
    meta: null,
    filePath: null,
    fileName: null,
    mimeType: null,
    error: null,
    createdAt: Date.now(),
  });
  return id;
}

function getJob(id) {
  return jobs.get(id) || null;
}

function updateJob(id, patch) {
  const job = jobs.get(id);
  if (job) jobs.set(id, { ...job, ...patch });
}

function deleteJob(id) {
  jobs.delete(id);
}

function canStartNew() {
  return activeCount < MAX_CONCURRENT;
}

function incrementActive() { activeCount++; }
function decrementActive() { activeCount = Math.max(0, activeCount - 1); }

// Prune completed/errored jobs older than 10 minutes
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, job] of jobs) {
    if (job.createdAt < cutoff && (job.status === 'ready' || job.status === 'error')) {
      jobs.delete(id);
    }
  }
}, 5 * 60 * 1000);

module.exports = { createJob, getJob, updateJob, deleteJob, canStartNew, incrementActive, decrementActive };
