import { CAMERA_FILTERS, MODE_META } from './utils.js';

const MODE_COLORS = {
  off: '#6b7280',
  fire: '#f5a623',
  bluefire: '#59d8ff',
  punch: '#e5e7eb',
  lightning: '#60a5fa',
  blast: '#93c5fd',
  web: '#cbd5e1',
  runes: '#fbbf24',
  xray: '#ff3b30',
};

const ICONS = {
  off: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M6.4 6.4l11.2 11.2"/></svg>`,
  fire: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2.5c1.5 3.6 5.8 5.8 5.8 10.6a5.8 5.8 0 0 1-11.6 0c0-2.5 1.4-4.5 2.7-6 .1 1.6 1 2.7 1.8 2.8-.2-3 .5-5.3 1.3-7.4Z"/></svg>`,
  bluefire: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2.5c1.8 3.9 5.8 6 5.8 10.8a5.8 5.8 0 1 1-11.6 0c0-2.4 1.3-4.6 2.8-6.1 0 1.7.8 2.7 1.7 2.8-.2-3 .4-5.4 1.3-7.5Z"/><path d="M12 12.5c1.2 1.2 2.2 2.3 2.2 3.7a2.2 2.2 0 1 1-4.4 0c0-1.4 1-2.5 2.2-3.7Z"/></svg>`,
  punch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.5 11.5V7.5a2 2 0 1 1 4 0v2m0-2a2 2 0 1 1 4 0v2m0-1.5a2 2 0 1 1 4 0V14a5.5 5.5 0 0 1-5.5 5.5h-2A5 5 0 0 1 6.5 14.5v-3Z"/></svg>`,
  lightning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 2L4.5 13h6.5l-1 9L19.5 11H13V2z"/></svg>`,
  blast: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.9 2.9M16.2 16.2l2.9 2.9M19.1 4.9l-2.9 2.9M7.8 16.2l-2.9 2.9"/></svg>`,
  web: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/></svg>`,
  runes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><rect x="7" y="7" width="10" height="10"/><rect x="7" y="7" width="10" height="10" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2"/></svg>`,
  xray: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="5.5" r="2.8"/><path d="M12 8.5v9M7 11h10M8 14h8M9.5 17h5M12 17.5l-3 4M12 17.5l3 4"/></svg>`,
  welcome: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14"/><path d="M7 12h10M12 9v6"/></svg>`,
  hud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16"/><path d="M8 4v16M16 4v16"/></svg>`,
  clear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>`,
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><circle cx="12" cy="14" r="3.5"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="6" width="12" height="12"/></svg>`,
};

const RING_CIRC = 87.96; // 2 * PI * 14

export class HudUI {
  constructor(handlers) {
    this.handlers = handlers;
    this.stage = document.getElementById('stage');
    this.toolbar = document.getElementById('toolbar');
    this.utilsBar = document.getElementById('topbar-utils');
    this.filterBar = document.getElementById('filter-bar');
    this.ledgerCoords = document.getElementById('ledger-coords');
    this.modeIndexBody = document.getElementById('mode-index-body');
    this.eventLog = document.getElementById('event-log');
    this.toast = document.getElementById('selected-toast');

    this.carouselPrev = document.getElementById('carousel-prev');
    this.carouselCurr = document.getElementById('carousel-curr');
    this.carouselNext = document.getElementById('carousel-next');
    this.calloutAction = document.getElementById('callout-action');
    this.calloutMode = document.getElementById('callout-mode');
    this.hintBar = document.getElementById('hint-bar');
    this.airCursor = document.getElementById('air-cursor');
    this.cursorRing = document.getElementById('cursor-ring');
    this.statusDot = document.getElementById('status-dot');
    this.statusText = document.getElementById('status-text');

    this.punchHud = document.getElementById('punch-hud');
    this.punchStartFab = document.getElementById('punch-start-fab');
    this.punchResult = document.getElementById('punch-result');
    this.punchRetryBtn = document.getElementById('punch-retry-btn');

    this.energyCanvas = document.getElementById('chart-energy');
    this.energyCtx = this.energyCanvas?.getContext('2d') || null;
    this.pulseCanvas = document.getElementById('chart-pulse');
    this.pulseCtx = this.pulseCanvas?.getContext('2d') || null;
    this.energyHist = new Array(56).fill(0);
    this.pulseHist = new Array(56).fill(0.5);
    this.peakFlux = 0;
    this.startMs = performance.now();
    this.hudCompact = false;

    this.modeButtons = new Map();
    this.filterButtons = new Map();
    this.tableRows = new Map();
    this.allButtons = [];
    this.soundBtn = null;
    this.hudBtn = null;
    this.welcomeBtn = null;
    this.toastTimer = null;

    // Air-finger hover dwell state
    this.hoveredBtn = null;
    this.dwellMs = 0;
    this.dwellThresholdMs = 460;
    this.dwellCooldownMs = 0;

    this._buildToolbar();
    this._buildLedgerAndIndex();
    this._bindEvents();
  }

  _buildToolbar() {
    this.toolbar.innerHTML = '';
    this.utilsBar.innerHTML = '';

    for (const meta of MODE_META) {
      const btn = this._makeBtn(meta.id, meta.label, ICONS[meta.id], () => {
        this.handlers.onModeChange(meta.id, true);
      });
      btn.dataset.mode = meta.id;
      this.toolbar.appendChild(btn);
      this.modeButtons.set(meta.id, btn);
      this.allButtons.push(btn);
    }

    this.welcomeBtn = this._makeBtn('welcome', 'MR.P.S', ICONS.welcome, () => this.handlers.onToggleWelcome?.());
    this.welcomeBtn.title = 'Toggle WELCOME MR. P.S (two-hand resize)';
    this.hudBtn = this._makeBtn('hud', 'HUD', ICONS.hud, () => this.toggleCompactHud());
    this.hudBtn.classList.add('util-on');
    const clearBtn = this._makeBtn('clear', 'CLR', ICONS.clear, () => this.handlers.onClear());
    this.soundBtn = this._makeBtn('sound', 'SFX', ICONS.soundOff, () => this.handlers.onToggleSound());
    const photoBtn = this._makeBtn('photo', 'SNAP', ICONS.photo, () => this.handlers.onPhoto());
    const stopBtn = this._makeBtn('stop', 'STOP', ICONS.stop, () => this.handlers.onStop());
    stopBtn.classList.add('danger');

    for (const b of [this.welcomeBtn, this.hudBtn, clearBtn, this.soundBtn, photoBtn, stopBtn]) {
      this.utilsBar.appendChild(b);
      this.allButtons.push(b);
    }
  }

  _buildLedgerAndIndex() {
    this.modeIndexBody.innerHTML = '';

    if (this.filterBar) {
      this.filterBar.innerHTML = '<span class="filter-bar-lbl">FILTER</span>';
      for (const flt of CAMERA_FILTERS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flt-btn';
        btn.dataset.filter = flt.id;
        btn.title = flt.name;
        btn.setAttribute('aria-label', `${flt.name} filter`);
        btn.innerHTML = `<i style="background:${flt.swatch}"></i><span>${flt.label}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handlers.onFilterChange?.(flt.id, true);
        });
        this.filterBar.appendChild(btn);
        this.filterButtons.set(flt.id, btn);
        this.allButtons.push(btn);
      }
    }

    MODE_META.forEach((meta, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>0${idx + 1}</td><td>${meta.label.toUpperCase()}</td><td class="st">—</td>`;
      this.modeIndexBody.appendChild(tr);
      this.tableRows.set(meta.id, tr);
    });
  }

  setActiveFilter(filterId, announce = false) {
    const flt = CAMERA_FILTERS.find((f) => f.id === filterId) || CAMERA_FILTERS[0];
    for (const [id, btn] of this.filterButtons.entries()) {
      btn.classList.toggle('active', id === flt.id);
      btn.setAttribute('aria-pressed', id === flt.id ? 'true' : 'false');
    }
    if (announce) {
      this.logEvent(`Filter → ${flt.label}`, 'white');
      this.toast.textContent = `FILTER: ${flt.name.toUpperCase()}`;
      this.toast.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.toast.classList.remove('show'), 1250);
    }
  }

  _makeBtn(id, label, svg, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tb-btn';
    btn.dataset.action = id;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = `${svg}<span>${label}</span><span class="tb-dwell-bar"></span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return btn;
  }

  _bindEvents() {
    this.carouselPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.onCycleMode(-1);
    });
    this.carouselNext.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.onCycleMode(1);
    });
    this.punchStartFab.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.onStartPunch();
    });
    this.punchRetryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.onStartPunch();
    });
  }

  toggleCompactHud() {
    this.hudCompact = !this.hudCompact;
    this.stage.classList.toggle('hud-compact', this.hudCompact);
    this.hudBtn?.classList.toggle('util-on', !this.hudCompact);
    this.logEvent(this.hudCompact ? 'SIDE WINGS HIDDEN' : 'SIDE WINGS ACTIVE', 'amber');
  }

  logEvent(message, color = 'amber') {
    if (!this.eventLog) return;
    const elapsed = Math.floor((performance.now() - this.startMs) * 0.001);
    const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const ss = String(elapsed % 60).padStart(2, '0');
    const li = document.createElement('li');
    li.innerHTML = `<span class="ev-dot ${color}"></span><span>${message}</span><b>${mm}:${ss}</b>`;
    this.eventLog.prepend(li);
    while (this.eventLog.children.length > 6) {
      this.eventLog.removeChild(this.eventLog.lastElementChild);
    }
  }

  setStatus(text, kind = 'loading') {
    this.statusText.textContent = text.toUpperCase();
    this.statusDot.className = `status-dot ${kind}`;
  }

  setSoundEnabled(on) {
    this.soundBtn.classList.toggle('util-on', on);
    const svg = this.soundBtn.querySelector('svg');
    if (svg) svg.outerHTML = on ? ICONS.sound : ICONS.soundOff;
    this.logEvent(on ? 'AUDIO SYNTH ON' : 'AUDIO MUTED', on ? 'cyan' : 'amber');
  }

  setWelcomeEnabled(on) {
    this.welcomeBtn?.classList.toggle('active', on);
    this.welcomeBtn?.setAttribute('aria-pressed', on ? 'true' : 'false');
    this.logEvent(on ? 'Banner → MR. P.S' : 'Banner hidden', 'white');
  }

  setActiveMode(modeId, announce = false) {
    const idx = MODE_META.findIndex((m) => m.id === modeId);
    const meta = MODE_META[idx] || MODE_META[0];
    const prev = MODE_META[(idx - 1 + MODE_META.length) % MODE_META.length];
    const next = MODE_META[(idx + 1) % MODE_META.length];

    for (const [id, btn] of this.modeButtons.entries()) {
      btn.classList.toggle('active', id === modeId);
      btn.setAttribute('aria-pressed', id === modeId ? 'true' : 'false');
    }
    for (const [id, tr] of this.tableRows.entries()) {
      tr.classList.toggle('active', id === modeId);
      const cell = tr.querySelector('.st');
      if (cell) cell.textContent = id === modeId ? 'LIVE' : '—';
    }

    this.carouselPrev.textContent = prev.label;
    this.carouselCurr.textContent = meta.displayLabel || meta.label;
    this.carouselNext.textContent = next.label;

    this.calloutAction.textContent = meta.action;
    this.calloutMode.textContent = (meta.displayLabel || meta.label).toUpperCase();
    this.hintBar.textContent = `${meta.hint.toUpperCase()}  ·  [F] FILTER  ·  [H] HUD`;

    document.getElementById('tele-mode').textContent = meta.label.toUpperCase();
    document.getElementById('dv-subject-code').textContent =
      modeId === 'xray' ? 'X-RAY' : modeId.slice(0, 4).toUpperCase();
    document.getElementById('right-panel-title').textContent =
      modeId === 'xray' ? 'SCAN DATA' : 'TELEMETRY';

    this.punchHud.hidden = modeId !== 'punch';
    this.punchStartFab.hidden = modeId !== 'punch';
    if (modeId !== 'punch') {
      this.punchResult.hidden = true;
    }

    if (announce) {
      this.logEvent(`Mode → ${meta.label.toUpperCase()}`, modeId === 'xray' ? 'red' : 'white');
      if (modeId !== 'off') {
        this.toast.textContent = `ACTIVE: ${(meta.displayLabel || meta.label).toUpperCase()}`;
        this.toast.classList.add('show');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.toast.classList.remove('show'), 1400);
      }
    }
  }

  updateLiveMetrics({ hands, velocity, gesture, fps, w, h, nowMs, isXray, heartPulled }) {
    const kHands = document.getElementById('kpi-hands');
    const kFps = document.getElementById('kpi-fps');
    const kVel = document.getElementById('kpi-vel');
    const kGest = document.getElementById('kpi-gesture');
    if (kHands) kHands.textContent = String(hands).padStart(2, '0');
    if (kFps) kFps.textContent = String(Math.round(fps));
    if (kVel) kVel.textContent = String(Math.min(999, Math.round(velocity * 0.25))).padStart(3, '0');
    if (kGest) kGest.textContent = gesture;
    if (this.ledgerCoords) {
      this.ledgerCoords.textContent = `RES ${w}×${h} · FPS ${Math.round(fps)}`;
    }
    const tFps = document.getElementById('tele-fps');
    if (tFps) tFps.textContent = String(Math.round(fps));
    const tHands = document.getElementById('tele-hands');
    if (tHands && !isXray) tHands.textContent = String(hands);

    // Push energy waveform sample
    const normEnergy = Math.min(1, velocity / 1400 + hands * 0.14);
    this.energyHist.shift();
    this.energyHist.push(normEnergy);
    this.peakFlux = Math.max(this.peakFlux * 0.992, normEnergy);
    const fluxEl = document.getElementById('flux-peak');
    if (fluxEl) fluxEl.textContent = `PK ${(this.peakFlux * 100).toFixed(0)}%`;
    this._drawEnergyChart();

    // Push ECG / pulse waveform sample
    const t = nowMs * 0.001;
    const rate = heartPulled ? 1.8 : 1.18;
    const phase = (t * rate) % 1;
    let ecg = 0.5;
    if (phase > 0.12 && phase < 0.18) ecg = 0.38;
    else if (phase >= 0.18 && phase < 0.22) ecg = 0.08;
    else if (phase >= 0.22 && phase < 0.27) ecg = 0.88;
    else if (phase >= 0.27 && phase < 0.34) ecg = 0.42;
    else if (phase >= 0.44 && phase < 0.54) ecg = 0.38;
    ecg += (Math.random() - 0.5) * 0.04;

    this.pulseHist.shift();
    this.pulseHist.push(ecg);
    this._drawPulseChart(heartPulled);
  }

  _drawEnergyChart() {
    const ctx = this.energyCtx;
    if (!ctx) return;
    const w = this.energyCanvas.width;
    const h = this.energyCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Faint gridlines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let y = 16; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle monochrome white area chart (EX8 theme)
    ctx.beginPath();
    this.energyHist.forEach((v, i) => {
      const x = (i / (this.energyHist.length - 1)) * w;
      const y = h - 6 - v * (h - 14);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.01)');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  _drawPulseChart(alert = false) {
    const ctx = this.pulseCtx;
    if (!ctx) return;
    const w = this.pulseCanvas.width;
    const h = this.pulseCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    ctx.beginPath();
    this.pulseHist.forEach((v, i) => {
      const x = (i / (this.pulseHist.length - 1)) * w;
      const y = 6 + v * (h - 12);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = alert ? '#ffffff' : 'rgba(255,255,255,0.78)';
    ctx.lineWidth = alert ? 1.8 : 1.25;
    ctx.stroke();
  }

  updatePunchHud(data, isPunchMode) {
    if (!isPunchMode) {
      this.punchHud.hidden = true;
      this.punchStartFab.hidden = true;
      this.punchResult.hidden = true;
      return;
    }

    this.punchHud.hidden = data.phase === 'idle';
    this.punchStartFab.hidden = data.phase !== 'idle';
    this.punchResult.hidden = data.phase !== 'done';

    const leftLabel = document.getElementById('punch-left-label');
    const leftCount = document.getElementById('punch-left-count');
    const leftPps = document.getElementById('punch-left-pps');
    const rightLabel = document.getElementById('punch-right-label');
    const rightTimer = document.getElementById('punch-right-timer');
    const rightCount = document.getElementById('punch-right-count');

    leftLabel.textContent = data.phase === 'active' ? 'IMPACTS' : data.phase === 'done' ? 'FINAL' : 'READY';
    leftCount.textContent = String(data.punches).padStart(2, '0');
    leftPps.textContent = `${data.pps.toFixed(1)} / SEC`;

    if (data.phase === 'countdown') {
      rightLabel.textContent = 'GET READY';
      rightTimer.textContent = String(Math.max(1, data.countdown));
      rightCount.textContent = '00';
      this.calloutAction.textContent = `STARTING IN ${Math.max(1, data.countdown)}`;
      this.calloutMode.textContent = 'PUNCH';
    } else if (data.phase === 'active') {
      rightLabel.textContent = 'TIME LEFT';
      rightTimer.textContent = data.timeLeft.toFixed(1);
      rightCount.textContent = String(data.punches).padStart(2, '0');
      this.calloutAction.textContent = 'PUNCH FAST';
      this.calloutMode.textContent = `${data.punches} HITS`;
    } else if (data.phase === 'done') {
      document.getElementById('punch-result-total').textContent = String(data.punches);
      document.getElementById('punch-result-meta').textContent = `${data.pps.toFixed(1)} / SEC · BEST ${String(data.best).padStart(2, '0')}`;
      this.calloutAction.textContent = 'ROUND COMPLETE';
      this.calloutMode.textContent = `${data.punches} HITS`;
    } else {
      this.calloutAction.textContent = 'clench your fist';
      this.calloutMode.textContent = 'PUNCH';
    }
  }

  updateTelemetry(t, fps) {
    document.getElementById('tele-bpm').textContent = String(t.bpm);
    document.getElementById('tele-temp').textContent = t.temp;
    document.getElementById('tele-sync').textContent = t.sync;
    document.getElementById('tele-hands').textContent = String(t.hands);
    document.getElementById('tele-pose').textContent = t.pose;
    document.getElementById('tele-heart').textContent = t.heart;
    document.getElementById('tele-fps').textContent = String(Math.round(fps));
  }

  updateAirCursor(cursor, dtMs) {
    if (this.dwellCooldownMs > 0) this.dwellCooldownMs = Math.max(0, this.dwellCooldownMs - dtMs);

    if (!cursor || !cursor.active) {
      this.airCursor.classList.remove('visible');
      this._clearHover();
      return;
    }

    this.airCursor.classList.add('visible');
    this.airCursor.style.left = `${cursor.x}px`;
    this.airCursor.style.top = `${cursor.y}px`;

    let hit = null;
    for (const btn of this.allButtons) {
      const r = btn.getBoundingClientRect();
      if (cursor.x >= r.left - 4 && cursor.x <= r.right + 4 && cursor.y >= r.top - 8 && cursor.y <= r.bottom + 14) {
        hit = btn;
        break;
      }
    }

    if (hit !== this.hoveredBtn) {
      this._clearHover();
      this.hoveredBtn = hit;
      this.dwellMs = 0;
      if (hit) hit.classList.add('hovered');
    }

    if (this.hoveredBtn && this.dwellCooldownMs <= 0) {
      this.dwellMs += dtMs;
      const frac = Math.min(1, this.dwellMs / this.dwellThresholdMs);
      this.cursorRing.style.strokeDashoffset = String(RING_CIRC * (1 - frac));
      const bar = this.hoveredBtn.querySelector('.tb-dwell-bar');
      if (bar) bar.style.transform = `scaleX(${frac})`;

      if (frac >= 1) {
        const triggered = this.hoveredBtn;
        this.dwellMs = 0;
        this.dwellCooldownMs = 680;
        this._clearHover();
        triggered.click();
      }
    } else {
      this.cursorRing.style.strokeDashoffset = String(RING_CIRC);
    }
  }

  _clearHover() {
    if (this.hoveredBtn) {
      this.hoveredBtn.classList.remove('hovered');
      const bar = this.hoveredBtn.querySelector('.tb-dwell-bar');
      if (bar) bar.style.transform = 'scaleX(0)';
    }
    this.hoveredBtn = null;
    this.dwellMs = 0;
    this.cursorRing.style.strokeDashoffset = String(RING_CIRC);
  }

  flashShutter() {
    const el = document.getElementById('flash-overlay');
    el.classList.add('active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => el.classList.remove('active'));
    });
    const toast = document.getElementById('photo-toast');
    toast.hidden = false;
    this.logEvent('SNAPSHOT SAVED', 'cyan');
    setTimeout(() => {
      toast.hidden = true;
    }, 1800);
  }
}
