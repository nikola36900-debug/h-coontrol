import { SoundEngine } from './audio.js';
import { VisionTracker } from './tracker.js';
import { HudUI } from './ui.js';
import { CAMERA_FILTERS, drawCoverVideo, MODE_META } from './utils.js';
import { FireEffect } from './effects/fire.js';
import { PunchEffect } from './effects/punch.js';
import { LightningEffect } from './effects/lightning.js';
import { BlastEffect } from './effects/blast.js';
import { WebEffect } from './effects/web.js';
import { RunesEffect } from './effects/runes.js';
import { XrayEffect } from './effects/xray.js';
import { WelcomeBannerEffect } from './effects/welcomeBanner.js';

class MarrowApp {
  constructor() {
    this.canvas = document.getElementById('fx-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.video = document.getElementById('webcam');
    this.welcome = document.getElementById('welcome');
    this.welcomeError = document.getElementById('welcome-error');

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.running = false;
    this.isDemo = false;
    this.stream = null;
    this.activeMode = 'fire';
    this.activeFilter = 'raw';
    this.rafId = null;
    this.lastTime = 0;
    this.fps = 60;
    this.lastMetricsAt = 0;
    this.prevHeartPulled = false;

    this.sound = new SoundEngine();
    this.tracker = new VisionTracker();
    this.effects = {
      fire: new FireEffect(),
      punch: new PunchEffect(),
      lightning: new LightningEffect(),
      blast: new BlastEffect(),
      web: new WebEffect(),
      runes: new RunesEffect(),
      xray: new XrayEffect(),
    };
    this.welcomeBanner = new WelcomeBannerEffect();

    this.ui = new HudUI({
      onModeChange: (id, announce) => this.setMode(id, announce),
      onCycleMode: (dir) => this.cycleMode(dir),
      onFilterChange: (id, announce) => this.setFilter(id, announce),
      onToggleWelcome: () => this.toggleWelcomeBanner(),
      onClear: () => this.clearAll(),
      onToggleSound: () => this.toggleSound(),
      onPhoto: () => this.capturePhoto(),
      onStop: () => this.stopSession(),
      onStartPunch: () => {
        this.effects.punch.startChallenge(this.sound);
        this.ui.logEvent('PUNCH ROUND STARTED', 'amber');
      },
    });

    this.effects.punch.onHudUpdate = (data) => {
      this.ui.updatePunchHud(data, this.activeMode === 'punch');
    };
    this.effects.xray.onTelemetry = (tele) => {
      this.ui.updateTelemetry(tele, this.fps);
    };

    // Precompute DataV monochrome dotted globe points for Demo backdrop
    this.globeDots = this._buildGlobeDots();

    this._bindGlobalEvents();
    this._resize();
    this.ui.setActiveMode(this.activeMode, false);
    this.ui.setActiveFilter(this.activeFilter, false);
  }

  _buildGlobeDots() {
    const pts = [];
    const latSteps = 22;
    for (let i = 1; i < latSteps; i++) {
      const lat = (i / latSteps - 0.5) * Math.PI;
      const ringCount = Math.max(8, Math.round(Math.cos(lat) * 52));
      for (let j = 0; j < ringCount; j++) {
        const lon = (j / ringCount) * Math.PI * 2;
        // Pseudo-continent cluster modulation so it echoes the DataV dotted world map
        const n =
          Math.sin(lon * 2.1 + 0.5) * Math.cos(lat * 2.6 - 0.2) +
          Math.sin(lon * 4.3 - lat * 3.1) * 0.45;
        if (n > 0.08) {
          pts.push({
            lat,
            lon,
            hot: lat > 0.45 && lat < 0.85 && lon > 0.5 && lon < 1.25,
          });
        }
      }
    }
    return pts;
  }

  _bindGlobalEvents() {
    window.addEventListener('resize', () => this._resize());

    document.getElementById('start-cam-btn').addEventListener('click', () => this.startCamera());
    document.getElementById('start-demo-btn').addEventListener('click', () => this.startDemo());

    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      const k = e.key.toLowerCase();
      const num = Number(e.key);
      if (num >= 1 && num <= MODE_META.length) {
        this.setMode(MODE_META[num - 1].id, true);
      } else if (k === 'c') {
        this.clearAll();
      } else if (k === 'm') {
        this.toggleSound();
      } else if (k === 'h') {
        this.ui.toggleCompactHud();
      } else if (k === 'f') {
        this.cycleFilter();
      } else if (k === 'w') {
        this.toggleWelcomeBanner();
      } else if (e.key === 'ArrowRight') {
        this.cycleMode(1);
      } else if (e.key === 'ArrowLeft') {
        this.cycleMode(-1);
      } else if (e.key === ' ' && this.activeMode === 'punch') {
        e.preventDefault();
        this.effects.punch.triggerImpact(this.width * 0.5, this.height * 0.5, this.width, this.height, this.sound, 1.05);
      }
    });

    const updatePointer = (clientX, clientY) => {
      this.tracker.demo.px = clientX / Math.max(1, this.width);
      this.tracker.demo.py = clientY / Math.max(1, this.height);
      this.tracker.demo.active = true;
      this.tracker.demo.lastMoveAt = performance.now();
    };

    this.canvas.addEventListener('pointermove', (e) => updatePointer(e.clientX, e.clientY));
    this.canvas.addEventListener('pointerdown', (e) => {
      updatePointer(e.clientX, e.clientY);
      this.tracker.demo.down = true;
      if (this.activeMode === 'punch') {
        this.effects.punch.triggerImpact(e.clientX, e.clientY, this.width, this.height, this.sound, 1.1);
        this.ui.logEvent('PUNCH IMPACT', 'amber');
      } else if (this.activeMode === 'web') {
        this.tracker.demo.webBurst = 0.25;
        this.effects.web.shootFrom(
          e.clientX,
          e.clientY,
          this.width,
          this.height,
          e.clientX < this.width * 0.5 ? 'Left' : 'Right',
          this.sound
        );
        this.ui.logEvent('WEB DISCHARGED', 'cyan');
      }
    });
    window.addEventListener('pointerup', () => {
      this.tracker.demo.down = false;
    });
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.welcomeBanner.enabled) return;
        e.preventDefault();
        this.welcomeBanner.nudgeScale(e.deltaY < 0 ? 0.12 : -0.12);
      },
      { passive: false }
    );
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  async startCamera() {
    this.welcomeError.hidden = true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      this.video.srcObject = this.stream;
      await this.video.play();

      this.isDemo = false;
      this.running = true;
      this.welcome.classList.add('hidden');
      this.ui.setStatus('LOADING VISION…', 'loading');
      this.ui.logEvent('CAMERA STREAM LIVE', 'cyan');
      this._startLoop();

      this.tracker.initModels((msg, kind) => this.ui.setStatus(msg, kind));
    } catch (err) {
      this.welcomeError.hidden = false;
      this.welcomeError.textContent =
        `Camera access denied or unavailable (${err?.message || 'unknown error'}). Launch Demo Mode to preview effects.`;
    }
  }

  startDemo() {
    this.isDemo = true;
    this.running = true;
    this.welcome.classList.add('hidden');
    this.ui.setStatus('DEMO MODE · LIVE', 'demo');
    this.ui.logEvent('DEMO SIMULATION ON', 'cyan');
    this._startLoop();
  }

  stopSession() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.sound.stopLoops();
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.video.srcObject = null;
    this.welcome.classList.remove('hidden');
    this.ui.updateAirCursor(null, 16);
    this.ui.setStatus('STANDBY', 'loading');
  }

  setMode(modeId, announce = true) {
    if (modeId === this.activeMode && announce) return;
    const prevMode = this.activeMode;
    this.sound.stopLoops();
    this.activeMode = modeId;

    // Always reset Punch round when leaving Punch mode so the result card can never linger
    if (prevMode === 'punch' && modeId !== 'punch') {
      this.effects.punch.reset();
    }

    this.ui.setActiveMode(modeId, announce);
    this.sound.playSelect();

    if (modeId === 'punch') {
      this.effects.punch.reset();
    } else if (modeId === 'xray') {
      this.effects.xray.reset();
      this.sound.playXrayScan();
    }
  }

  cycleMode(dir) {
    const idx = MODE_META.findIndex((m) => m.id === this.activeMode);
    const nextIdx = (idx + dir + MODE_META.length) % MODE_META.length;
    this.setMode(MODE_META[nextIdx].id, true);
  }

  setFilter(filterId, announce = true) {
    const flt = CAMERA_FILTERS.find((f) => f.id === filterId) || CAMERA_FILTERS[0];
    this.activeFilter = flt.id;
    this.ui.setActiveFilter(flt.id, announce);
    this.sound.playSelect();
  }

  cycleFilter() {
    const idx = CAMERA_FILTERS.findIndex((f) => f.id === this.activeFilter);
    const next = CAMERA_FILTERS[(idx + 1) % CAMERA_FILTERS.length];
    this.setFilter(next.id, true);
  }

  toggleWelcomeBanner() {
    const on = this.welcomeBanner.toggle();
    this.ui.setWelcomeEnabled(on);
    this.sound.playSelect();
  }

  clearAll() {
    Object.values(this.effects).forEach((fx) => fx.clear?.());
    this.sound.playSelect();
    this.ui.logEvent('VIEWPORT CLEARED', 'amber');
  }

  toggleSound() {
    const on = this.sound.toggle();
    this.ui.setSoundEnabled(on);
  }

  capturePhoto() {
    this.sound.playShutter();
    this.ui.flashShutter();
    const url = this.canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `marrowfx-${this.activeMode}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  _startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) * 0.001));
      this.lastTime = now;
      this.fps = this.fps * 0.9 + (1 / dt) * 0.1;

      this._renderFrame(now, dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _drawDemoBackdrop(ctx, w, h, t) {
    // Pure EX8 matte pitch-black backdrop with floating monochrome wireframe cubes
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);

    // Subtle faint dashed alignment cross
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    const cubes = [
      { ox: 0.5, oy: 0.48, s: Math.min(w, h) * 0.125, spd: 0.32, solid: true },
      { ox: 0.36, oy: 0.58, s: Math.min(w, h) * 0.068, spd: -0.45, solid: false },
      { ox: 0.64, oy: 0.36, s: Math.min(w, h) * 0.082, spd: 0.28, solid: false },
      { ox: 0.6, oy: 0.62, s: Math.min(w, h) * 0.052, spd: -0.58, solid: true },
      { ox: 0.41, oy: 0.36, s: Math.min(w, h) * 0.04, spd: 0.65, solid: false },
    ];

    const verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    for (const c of cubes) {
      const ax = t * c.spd * 0.7;
      const ay = t * c.spd;
      const cx = w * c.ox + Math.sin(t * 0.6 + c.oy * 10) * 10;
      const cy = h * c.oy + Math.cos(t * 0.5 + c.ox * 10) * 8;

      const proj = verts.map(([x, y, z]) => {
        // Rotate Y then X
        const x1 = x * Math.cos(ay) - z * Math.sin(ay);
        const z1 = x * Math.sin(ay) + z * Math.cos(ay);
        const y2 = y * Math.cos(ax) - z1 * Math.sin(ax);
        const z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
        const p = 3.2 / (3.2 - z2 * 0.6);
        return { x: cx + x1 * c.s * p, y: cy + y2 * c.s * p, z: z2 };
      });

      if (c.solid) {
        // Translucent frosted glass face shading like EX8 crystal shards
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        [0, 1, 2, 3].forEach((i, k) => (k === 0 ? ctx.moveTo(proj[i].x, proj[i].y) : ctx.lineTo(proj[i].x, proj[i].y)));
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.beginPath();
        [4, 5, 6, 7].forEach((i, k) => (k === 0 ? ctx.moveTo(proj[i].x, proj[i].y) : ctx.lineTo(proj[i].x, proj[i].y)));
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = c.solid ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = c.solid ? 1.2 : 1;
      for (const [a, b] of edges) {
        ctx.beginPath();
        ctx.moveTo(proj[a].x, proj[a].y);
        ctx.lineTo(proj[b].x, proj[b].y);
        ctx.stroke();
      }
    }

    // Tiny floating monochrome pixel cubes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let i = 0; i < 18; i++) {
      const px = w * (0.26 + ((i * 37) % 48) / 100) + Math.sin(t * 0.7 + i) * 14;
      const py = h * (0.22 + ((i * 29) % 56) / 100) + Math.cos(t * 0.6 + i * 2) * 10;
      const sz = i % 3 === 0 ? 5 : 3;
      ctx.fillRect(px, py, sz, sz);
    }
    ctx.restore();
  }

  _drawHandGuideOutline(ctx, hands) {
    if (!this.isDemo) return;
    ctx.save();
    for (const hand of hands) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(hand.palm.x, hand.palm.y, hand.handSize * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderFrame(nowMs, dt) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const t = nowMs * 0.001;

    const state = this.tracker.detect(this.video, w, h, nowMs, dt, this.activeMode, this.isDemo);

    const shake = this.activeMode === 'punch' ? this.effects.punch.shake : 0;
    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake * 1.4, (Math.random() - 0.5) * shake * 1.4);
    }

    const flt = CAMERA_FILTERS.find((f) => f.id === this.activeFilter) || CAMERA_FILTERS[0];

    if (this.isDemo || this.video.readyState < 2) {
      this._drawDemoBackdrop(ctx, w, h, t);
      if (flt.demoTint) {
        ctx.fillStyle = flt.demoTint;
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      const videoFilter = this.activeMode === 'xray' ? flt.xrayCss : flt.css;
      drawCoverVideo(ctx, this.video, w, h, true, videoFilter);
    }

    if (this.activeMode !== 'xray' && this.activeMode !== 'off') {
      this._drawHandGuideOutline(ctx, state.hands);
    }

    switch (this.activeMode) {
      case 'fire':
        this.effects.fire.updateAndRender(ctx, state, w, h, this.sound, false);
        break;
      case 'bluefire':
        this.effects.fire.updateAndRender(ctx, state, w, h, this.sound, true);
        break;
      case 'punch':
        this.effects.punch.updateAndRender(ctx, state, w, h, this.sound);
        break;
      case 'lightning':
        this.effects.lightning.updateAndRender(ctx, state, w, h, this.sound);
        break;
      case 'blast':
        this.effects.blast.updateAndRender(ctx, state, w, h, this.sound);
        break;
      case 'web':
        this.effects.web.updateAndRender(ctx, state, w, h, this.sound);
        break;
      case 'runes':
        this.effects.runes.updateAndRender(ctx, state, w, h, this.sound);
        break;
      case 'xray':
        this.effects.xray.updateAndRender(ctx, state, w, h, this.sound);
        break;
      default:
        break;
    }

    // Two-hand resizable "WELCOME MR. P.S" banner overlay (works over any mode & filter!)
    this.welcomeBanner.updateAndRender(ctx, state, w, h);

    ctx.restore();

    // Update DataV side-wing waveforms & telemetry ~12x/sec
    if (nowMs - this.lastMetricsAt > 85) {
      this.lastMetricsAt = nowMs;
      const maxVel = state.hands.reduce((m, hd) => Math.max(m, hd.velocity?.speed || 0), 0);
      const topGesture = state.hands[0]?.gesture?.fist
        ? 'FIST'
        : state.hands[0]?.gesture?.webSign
        ? 'WEB'
        : state.hands[0]?.gesture?.pointing
        ? 'POINT'
        : state.hands[0]?.gesture?.open
        ? 'PALM'
        : state.hands.length
        ? 'TRACK'
        : 'IDLE';
      this.ui.updateLiveMetrics({
        hands: state.hands.length,
        velocity: maxVel,
        gesture: topGesture,
        fps: this.fps,
        w,
        h,
        nowMs,
        isXray: this.activeMode === 'xray',
        heartPulled: this.effects.xray.heartPulled,
      });

      if (this.activeMode === 'xray' && this.effects.xray.heartPulled !== this.prevHeartPulled) {
        this.prevHeartPulled = this.effects.xray.heartPulled;
        this.ui.logEvent(this.prevHeartPulled ? 'HEART EXTRACTED' : 'HEART RETURNED', 'red');
      }
    }

    this.ui.updateAirCursor(state.cursor, dt * 1000);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.marrowApp = new MarrowApp();
});
