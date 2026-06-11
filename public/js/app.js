/* ═══════════════════════════════════════════
   Aaroine — Frontend App (CSP-compliant)
   Zero inline event handlers.
   All wiring done via addEventListener.
   ═══════════════════════════════════════════ */
'use strict';

/* ────────────────────────────────────────────
   DOM REFERENCES — resolved once at boot
   ──────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

const dom = {
  navBrand:   $('navBrand'),
  navCta:     $('navCta'),
  urlInp:     $('urlInp'),
  chipWrap:   $('chipWrap'),
  qualRow:    $('qualRow'),
  convBtn:    $('convBtn'),
  resDlBtn:   $('resDlBtn'),
  errBanner:  $('errBanner'),
  progWrap:   $('progWrap'),
  progFill:   $('progFill'),
  progLabel:  $('progLabel'),
  progPct:    $('progPct'),
  resultWrap: $('resultWrap'),
  resThumb:   $('resThumb'),
  resTitle:   $('resTitle'),
  resMeta:    $('resMeta'),
  histWrap:   $('histWrap'),
  histList:   $('histList'),
  toastZone:  $('toastZone'),
  ctaBtn:     $('ctaBtn'),
  blobAnchor: $('blobAnchor'),
  stars:      $('stars'),
  ptcls:      $('ptcls'),
  ambOrbs:    $('ambOrbs'),
};

/* ────────────────────────────────────────────
   ATMOSPHERE — stars, particles, ambient orbs
   ──────────────────────────────────────────── */
function buildAtmosphere() {
  // Stars
  for (let i = 0; i < 150; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    s.style.left = Math.random() * 100 + '%';
    s.style.top  = Math.random() * 100 + '%';
    const sz = Math.random() > 0.88 ? 3 : Math.random() > 0.5 ? 2 : 1;
    s.style.width = s.style.height = sz + 'px';
    s.style.setProperty('--d',  (Math.random() * 4 + 2) + 's');
    s.style.setProperty('--dl', (Math.random() * 6)     + 's');
    s.style.setProperty('--pk', (Math.random() * 0.65 + 0.25).toFixed(2));
    dom.stars.appendChild(s);
  }

  // Multi-directional particles
  const dirs = ['ptcl-up', 'ptcl-down', 'ptcl-left', 'ptcl-right'];
  for (let i = 0; i < 90; i++) {
    const p   = document.createElement('div');
    const dir = dirs[Math.floor(Math.random() * 4)];
    p.className = 'ptcl ' + dir;
    if (dir === 'ptcl-up' || dir === 'ptcl-down') {
      p.style.left = Math.random() * 100 + '%';
      p.style.top  = dir === 'ptcl-up' ? '100%' : '0%';
      p.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
    } else {
      p.style.top  = Math.random() * 100 + '%';
      p.style.left = dir === 'ptcl-right' ? '0%' : '100%';
      p.style.setProperty('--dy', (Math.random() * 80 - 40) + 'px');
    }
    const sz = Math.random() * 2.5 + 0.8;
    p.style.width = p.style.height = sz + 'px';
    p.style.animationDuration = (Math.random() * 20 + 14) + 's';
    p.style.animationDelay   = (Math.random() * 28) + 's';
    p.style.opacity = (Math.random() * 0.3 + 0.08).toFixed(2);
    dom.ptcls.appendChild(p);
  }

  // Ambient orbs
  const orbColors = [
    'rgba(200,100,30,.045)', 'rgba(40,20,140,.045)',
    'rgba(30,100,200,.035)', 'rgba(160,80,20,.03)',
    'rgba(80,30,180,.04)',   'rgba(30,80,200,.03)',
  ];
  for (let i = 0; i < 7; i++) {
    const o  = document.createElement('div');
    o.className = 'amb-orb';
    const sz = Math.random() * 320 + 200;
    o.style.width = o.style.height = sz + 'px';
    o.style.left   = (Math.random() * 80 + 10) + '%';
    o.style.top    = (Math.random() * 80 + 10) + '%';
    o.style.background = `radial-gradient(circle,${orbColors[i % orbColors.length]},transparent 60%)`;
    o.style.filter = `blur(${Math.random() * 45 + 30}px)`;
    o.style.setProperty('--d',  (Math.random() * 22 + 14) + 's');
    o.style.setProperty('--dl', (Math.random() * 12) + 's');
    o.style.setProperty('--ax', (Math.random() * 70 - 35) + 'px');
    o.style.setProperty('--ay', (Math.random() * 70 - 35) + 'px');
    o.style.setProperty('--bx', (Math.random() * 70 - 35) + 'px');
    o.style.setProperty('--by', (Math.random() * 70 - 35) + 'px');
    dom.ambOrbs.appendChild(o);
  }
}

/* ────────────────────────────────────────────
   SCROLL — parallax + blob reaction
   ──────────────────────────────────────────── */
function initScroll() {
  window.addEventListener('scroll', () => {
    const y = window.scrollY;

    // Blob reacts to scroll
    if (dom.blobAnchor) {
      dom.blobAnchor.style.transform = `translate(-50%, calc(-50% + ${y * 0.08}px))`;
    }

    // Parallax on feature cards
    $$('.feat-card[data-speed]').forEach(el => {
      if (!el.classList.contains('in')) return;
      const rect   = el.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) *
                     parseFloat(el.dataset.speed);
      el.style.transform = `translateY(${offset}px)`;
    });
  }, { passive: true });
}

/* ────────────────────────────────────────────
   3D TILT — tool card + feature cards
   ──────────────────────────────────────────── */
function initTilt() {
  const tc = $('toolCard');
  document.addEventListener('mousemove', e => {
    const r = tc.getBoundingClientRect();
    if (e.clientX < r.left - 160 || e.clientX > r.right  + 160 ||
        e.clientY < r.top  - 160 || e.clientY > r.bottom + 160) {
      tc.style.transform = '';
      return;
    }
    const x = (e.clientX - r.left   - r.width  / 2) / r.width;
    const y = (e.clientY - r.top    - r.height / 2) / r.height;
    tc.style.transform = `perspective(900px) translateY(-8px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg)`;
  });
  tc.addEventListener('mouseleave', () => { tc.style.transform = ''; });

  $$('.feat-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top)  / r.height;
      card.style.setProperty('--mx', (x * 100) + '%');
      card.style.setProperty('--my', (y * 100) + '%');
      card.style.transform =
        `perspective(600px) translateY(-14px) rotateX(${-(y - 0.5) * 10}deg) rotateY(${(x - 0.5) * 10}deg)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ────────────────────────────────────────────
   SCROLL REVEAL
   ──────────────────────────────────────────── */
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: 0.08 });
  $$('.sr').forEach(el => obs.observe(el));
}

/* ────────────────────────────────────────────
   TOAST
   ──────────────────────────────────────────── */
function showToast(msg, type = 'ok', duration = 4000) {
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  dom.toastZone.appendChild(t);
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('show')));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 400);
  }, duration);
}

/* ────────────────────────────────────────────
   LEGAL PAGES — open / close
   ──────────────────────────────────────────── */
function openPage(id) {
  const el = $(id + 'Page');
  if (el) { el.classList.add('vis'); document.body.style.overflow = 'hidden'; }
}

function closePage(id) {
  const el = $(id + 'Page');
  if (el) { el.classList.remove('vis'); document.body.style.overflow = ''; }
}

function initLegalPageButtons() {
  // All [data-page] buttons open the corresponding legal overlay
  $$('[data-page]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      openPage(btn.dataset.page);
    });
  });

  // All .legal-close buttons with [data-close] close their overlay
  $$('.legal-close[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closePage(btn.dataset.close));
  });

  // Escape key closes any open legal page
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $$('.legal-page.vis').forEach(el => {
        el.classList.remove('vis');
        document.body.style.overflow = '';
      });
    }
  });
}

/* ────────────────────────────────────────────
   NAVIGATION BUTTONS
   ──────────────────────────────────────────── */
function initNav() {
  // Brand click → scroll to top
  dom.navBrand.addEventListener('click',   () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  dom.navBrand.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // "Convert Now" in nav → focus URL input
  dom.navCta.addEventListener('click', () => {
    dom.urlInp.focus();
    dom.urlInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // CTA section "Start Now"
  dom.ctaBtn.addEventListener('click', () => {
    dom.urlInp.focus();
    dom.urlInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Footer brand
  const footerBrand = $('footerBrand');
  if (footerBrand) {
    footerBrand.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
}

/* ────────────────────────────────────────────
   CONVERTER STATE
   ──────────────────────────────────────────── */
let currentFmt  = 'mp3';
let currentQual = '320';
let currentJobId = null;
let sseSource    = null;
const history    = [];

const fmtQualities = {
  mp3: [
    { label: '320 kbps', value: '320' },
    { label: '192 kbps', value: '192' },
    { label: '128 kbps', value: '128' },
  ],
  mp4: [
    { label: '1080p', value: '1080' },
    { label: '720p',  value: '720'  },
    { label: '480p',  value: '480'  },
  ],
};

/* ── Rebuild quality buttons (no inline handlers) ── */
function buildQualRow(fmt) {
  dom.qualRow.innerHTML = '';
  fmtQualities[fmt].forEach((q, i) => {
    const btn = document.createElement('button');
    btn.className  = 'qbtn' + (i === 0 ? ' active' : '');
    btn.dataset.qual = q.value;
    btn.textContent  = q.label;
    dom.qualRow.appendChild(btn);
  });
}

function initFormatChips() {
  // Format chip clicks
  dom.chipWrap.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    $$('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    currentFmt  = chip.dataset.fmt;
    currentQual = fmtQualities[currentFmt][0].value;
    buildQualRow(currentFmt);
  });

  // Quality button clicks (delegate — row gets rebuilt on fmt change)
  dom.qualRow.addEventListener('click', e => {
    const btn = e.target.closest('.qbtn');
    if (!btn) return;
    $$('.qbtn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentQual = btn.dataset.qual;
  });
}

/* ────────────────────────────────────────────
   UI HELPERS
   ──────────────────────────────────────────── */
function showError(msg) {
  dom.errBanner.textContent = msg;
  dom.errBanner.classList.add('vis');
}
function hideError() {
  dom.errBanner.classList.remove('vis');
  dom.errBanner.textContent = '';
}
function setProgress(pct, label) {
  dom.progFill.style.width = pct + '%';
  dom.progFill.setAttribute('aria-valuenow', pct);
  dom.progPct.textContent  = pct + '%';
  if (label) dom.progLabel.textContent = label;
}
function showProg()   {
  dom.progWrap.classList.add('vis');
  dom.progWrap.removeAttribute('aria-hidden');
}
function hideProg()   {
  dom.progWrap.classList.remove('vis');
  dom.progWrap.setAttribute('aria-hidden', 'true');
}
function showResult() { dom.resultWrap.classList.add('vis'); }
function hideResult() { dom.resultWrap.classList.remove('vis'); }
function setBtnState(html, disabled) {
  dom.convBtn.innerHTML  = html;
  dom.convBtn.disabled   = disabled;
}

function closeSse() {
  if (sseSource) { sseSource.close(); sseSource = null; }
}

/* ────────────────────────────────────────────
   CONVERT  — main flow
   ──────────────────────────────────────────── */
async function doConvert() {
  const url = dom.urlInp.value.trim();
  hideError();
  hideResult();
  hideProg();
  closeSse();

  if (!url) { showToast('Paste a YouTube URL first', 'err'); return; }

  // Client-side URL validation
  const ytPattern = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  if (!ytPattern.test(url)) {
    showError(
      'Invalid YouTube URL. Supported formats:\n' +
      '• youtube.com/watch?v=VIDEO_ID\n' +
      '• youtu.be/VIDEO_ID\n' +
      '• youtube.com/shorts/VIDEO_ID'
    );
    return;
  }

  setBtnState('Converting… <span class="conv-icon">⏳</span>', true);
  showProg();
  setProgress(0, 'Starting conversion…');

  try {
    const resp = await fetch('/api/convert', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ url, format: currentFmt, quality: currentQual }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || `Server error (${resp.status})`);

    currentJobId = data.jobId;
    startJobListener(data.jobId);

  } catch (err) {
    hideProg();
    setBtnState('Convert <span class="conv-icon">&#9889;</span>', false);
    showError(err.message);
    showToast(err.message, 'err');
  }
}

/* ────────────────────────────────────────────
   SSE JOB LISTENER
   ──────────────────────────────────────────── */
const STATUS_LABELS = {
  queued:     'Queued — waiting for a slot…',
  fetching:   'Fetching video metadata…',
  converting: 'Converting…',
  ready:      'Done!',
  error:      'Error',
};

function startJobListener(jobId) {
  sseSource = new EventSource(`/api/progress/${jobId}`);

  sseSource.addEventListener('message', e => {
    let job;
    try { job = JSON.parse(e.data); } catch { return; }

    setProgress(job.progress || 0, STATUS_LABELS[job.status] || job.status);

    if (job.status === 'ready') {
      sseSource.close();
      sseSource = null;
      hideProg();
      setBtnState('Convert <span class="conv-icon">&#9889;</span>', false);
      showToast('Conversion complete!', 'ok');
      populateResult(job);
      showResult();
      if (job.meta) {
        addHistory({ title: job.meta.title, fmt: currentFmt.toUpperCase(), qual: currentQual, jobId });
      }
    }

    if (job.status === 'error') {
      sseSource.close();
      sseSource = null;
      hideProg();
      setBtnState('Convert <span class="conv-icon">&#9889;</span>', false);
      const msg = job.error || 'Conversion failed';
      showError(msg);
      showToast('Conversion failed', 'err');
    }
  });

  sseSource.addEventListener('error', () => {
    if (!sseSource) return;
    sseSource.close();
    sseSource = null;
    hideProg();
    setBtnState('Convert <span class="conv-icon">&#9889;</span>', false);
    showError('Connection to server lost. Please try again.');
  });
}

/* ────────────────────────────────────────────
   POPULATE RESULT CARD
   ──────────────────────────────────────────── */
function populateResult(job) {
  // Title + meta text
  dom.resTitle.textContent = job.meta?.title || 'Download ready';
  const qualLabel = currentFmt === 'mp3' ? `${currentQual}kbps` : `${currentQual}p`;
  const sizeMB    = job.fileSize ? (job.fileSize / 1024 / 1024).toFixed(1) + ' MB' : '';
  dom.resMeta.textContent = [
    currentFmt.toUpperCase(), qualLabel, job.meta?.durationStr, sizeMB,
  ].filter(Boolean).join(' · ');

  // Thumbnail — create element without onerror attribute
  dom.resThumb.innerHTML = '';
  if (job.meta?.thumbnail) {
    const img = document.createElement('img');
    img.alt = job.meta.title || 'Thumbnail';
    // Fallback via addEventListener, not onerror=""
    img.addEventListener('error', () => {
      dom.resThumb.textContent = currentFmt === 'mp3' ? '🎵' : '🎬';
    });
    img.src = job.meta.thumbnail;   // set src AFTER attaching error handler
    dom.resThumb.appendChild(img);
  } else {
    dom.resThumb.textContent = currentFmt === 'mp3' ? '🎵' : '🎬';
  }

  // Wire download button — replace with a fresh clone to remove any old listeners
  const oldDl  = dom.resDlBtn;
  const newDl  = oldDl.cloneNode(true);
  newDl.disabled = false;
  newDl.addEventListener('click', () => triggerDownload(job.id || currentJobId));
  oldDl.parentNode.replaceChild(newDl, oldDl);
  // Update reference
  dom.resDlBtn = newDl;
}

/* ────────────────────────────────────────────
   DOWNLOAD
   ──────────────────────────────────────────── */
function triggerDownload(jobId) {
  dom.resDlBtn.disabled = true;
  dom.resDlBtn.textContent = 'Preparing…';

  const a = document.createElement('a');
  a.href = `/api/download/${jobId}`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  showToast('Download started!', 'ok');

  setTimeout(() => {
    dom.resDlBtn.disabled = false;
    dom.resDlBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
      '<polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Download';
  }, 3500);
}

/* ────────────────────────────────────────────
   HISTORY
   ──────────────────────────────────────────── */
function addHistory(entry) {
  history.unshift(entry);
  if (history.length > 6) history.pop();
  renderHistory();
}

function renderHistory() {
  if (!history.length) { dom.histWrap.classList.remove('vis'); return; }
  dom.histWrap.classList.add('vis');
  dom.histList.innerHTML = '';
  history.forEach(h => {
    const row = document.createElement('div');
    row.className = 'hist-item';
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');

    const nameSpan = document.createElement('span');
    nameSpan.className   = 'hist-n';
    nameSpan.textContent = h.title;

    const fmtSpan = document.createElement('span');
    fmtSpan.className   = 'hist-fmt';
    fmtSpan.textContent = `${h.fmt} ${h.qual}${h.fmt === 'MP3' ? 'k' : 'p'}`;

    row.appendChild(nameSpan);
    row.appendChild(fmtSpan);

    // Click re-downloads the job (no inline handler)
    const jobIdCopy = h.jobId;
    row.addEventListener('click', () => triggerDownload(jobIdCopy));
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') triggerDownload(jobIdCopy);
    });

    dom.histList.appendChild(row);
  });
}

/* ────────────────────────────────────────────
   CONVERT BUTTON + ENTER KEY
   ──────────────────────────────────────────── */
function initConverterButtons() {
  dom.convBtn.addEventListener('click', doConvert);
  dom.urlInp.addEventListener('keydown', e => {
    if (e.key === 'Enter') doConvert();
  });
}

/* ────────────────────────────────────────────
   BOOT
   ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  buildAtmosphere();
  initScroll();
  initTilt();
  initReveal();
  initNav();
  initLegalPageButtons();
  initFormatChips();
  initConverterButtons();
});
