import { drawRadialGlow, rand } from '../utils.js';

export class PunchEffect {
  constructor() {
    this.phase = 'idle'; // 'idle' | 'countdown' | 'active' | 'done'
    this.countdown = 3;
    this.lastIntCountdown = 4;
    this.timeLeft = 10.0;
    this.punches = 0;
    this.bestPunches = 0;
    this.cracks = [];
    this.rings = [];
    this.sparks = [];
    this.shake = 0;
    this.lastPunchAt = new Map();
    this.onHudUpdate = null;
    try {
      this.bestPunches = Number(localStorage.getItem('marrowfx_best_punch') || 0);
    } catch {}
  }

  startChallenge(sound) {
    this.phase = 'countdown';
    this.countdown = 3.0;
    this.lastIntCountdown = 4;
    this.timeLeft = 10.0;
    this.punches = 0;
    this.cracks = [];
    this.rings = [];
    this.sparks = [];
    sound?.playCountdownTick(false);
    this._emitHud();
  }

  clear() {
    this.cracks = [];
    this.rings = [];
    this.sparks = [];
  }

  reset() {
    this.phase = 'idle';
    this.clear();
    this._emitHud();
  }

  _emitHud() {
    const elapsed = Math.max(0.01, 10 - this.timeLeft);
    this.onHudUpdate?.({
      phase: this.phase,
      countdown: Math.ceil(this.countdown),
      timeLeft: this.timeLeft,
      punches: this.punches,
      best: this.bestPunches,
      pps: this.phase === 'active' || this.phase === 'done' ? this.punches / (this.phase === 'done' ? 10 : elapsed) : 0,
    });
  }

  triggerImpact(x, y, w, h, sound, strength = 1) {
    this.shake = Math.min(18, this.shake + 9 * strength);
    sound?.playPunch(strength);

    if (this.phase === 'active') {
      this.punches++;
      if (this.punches > this.bestPunches) {
        this.bestPunches = this.punches;
        try {
          localStorage.setItem('marrowfx_best_punch', String(this.bestPunches));
        } catch {}
      }
      this._emitHud();
    }

    // Create shattered glass crack decal
    const rays = [];
    const numRays = Math.floor(rand(8, 14));
    for (let i = 0; i < numRays; i++) {
      const baseAngle = (i / numRays) * Math.PI * 2 + rand(-0.22, 0.22);
      const len = rand(75, 195) * strength;
      const pts = [{ x: 0, y: 0 }];
      let r = 0;
      let a = baseAngle;
      while (r < len) {
        r += rand(16, 36);
        a += rand(-0.22, 0.22);
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      rays.push(pts);
    }

    // Concentric fracture arcs
    const ringFractures = [rand(18, 30), rand(40, 62), rand(70, 96)].map((r) => ({
      r,
      start: rand(0, Math.PI * 2),
      span: rand(Math.PI * 0.8, Math.PI * 1.9),
    }));

    this.cracks.push({
      x: Math.max(40, Math.min(w - 40, x)),
      y: Math.max(60, Math.min(h - 60, y)),
      rays,
      ringFractures,
      life: 0,
      maxLife: 4.5,
      alpha: 0.96,
    });
    if (this.cracks.length > 7) this.cracks.shift();

    this.rings.push({ x, y, r: 10, maxR: 155 * strength, life: 0, maxLife: 0.34 });

    for (let i = 0; i < 20; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(180, 560) * strength;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: rand(0.2, 0.45),
        size: rand(2, 4.5),
      });
    }
  }

  updateAndRender(ctx, state, w, h, sound) {
    const { hands, dt, nowMs } = state;

    // Update challenge timer
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      const currInt = Math.ceil(this.countdown);
      if (currInt < this.lastIntCountdown && currInt > 0) {
        this.lastIntCountdown = currInt;
        sound?.playCountdownTick(false);
      }
      if (this.countdown <= 0) {
        this.phase = 'active';
        this.timeLeft = 10.0;
        sound?.playCountdownTick(true);
      }
      this._emitHud();
    } else if (this.phase === 'active') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.phase = 'done';
        sound?.playCountdownTick(true);
      }
      this._emitHud();
    }

    // Detect real-time punches from webcam hands (fist + rapid velocity burst)
    if (!state.isDemo) {
      for (const hand of hands) {
        const last = this.lastPunchAt.get(hand.handedness) || 0;
        const speedThreshold = Math.min(w, h) * 1.15;
        if (
          nowMs - last > 210 &&
          (hand.gesture.fist || hand.gesture.extCount <= 1) &&
          hand.velocity.speed > speedThreshold
        ) {
          this.lastPunchAt.set(hand.handedness, nowMs);
          this.triggerImpact(hand.palm.x, hand.palm.y, w, h, sound, Math.min(1.35, hand.velocity.speed / (speedThreshold * 1.2)));
        }
      }
    }

    // Render crack decals
    for (let i = this.cracks.length - 1; i >= 0; i--) {
      const c = this.cracks[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        this.cracks.splice(i, 1);
        continue;
      }
      const fade = c.life < 2.2 ? 1 : 1 - (c.life - 2.2) / (c.maxLife - 2.2);

      ctx.save();
      ctx.translate(c.x, c.y);

      // Subtle core glass dust
      drawRadialGlow(ctx, 0, 0, 38, `rgba(210, 238, 255, ${0.42 * fade})`, `rgba(140, 200, 255, ${0.14 * fade})`);

      // Outer shadow for crisp contrast on bright video
      ctx.strokeStyle = `rgba(10, 18, 28, ${0.45 * fade})`;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const ray of c.rays) {
        ctx.beginPath();
        ray.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
      }

      // Bright glass fracture lines
      ctx.strokeStyle = `rgba(232, 246, 255, ${0.9 * fade})`;
      ctx.lineWidth = 1.65;
      for (const ray of c.rays) {
        ctx.beginPath();
        ray.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
      }

      ctx.lineWidth = 1.25;
      for (const rf of c.ringFractures) {
        ctx.beginPath();
        ctx.arc(0, 0, rf.r, rf.start, rf.start + rf.span);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Impact shockwave rings
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.life / r.maxLife;
      const rad = r.r + (r.maxR - r.r) * (1 - (1 - t) * (1 - t));
      ctx.strokeStyle = `rgba(160, 225, 255, ${(1 - t) * 0.78})`;
      ctx.lineWidth = Math.max(1, 6 * (1 - t));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Glass shard / spark burst
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 420 * dt;
      const a = 1 - s.life / s.maxLife;
      ctx.fillStyle = `rgba(215, 244, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle fist reticle when hands are detected
    if (this.phase !== 'done') {
      for (const hand of hands) {
        ctx.save();
        ctx.strokeStyle = hand.gesture.fist ? 'rgba(90, 220, 255, 0.7)' : 'rgba(255, 255, 255, 0.26)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hand.palm.x, hand.palm.y, hand.handSize * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    const shake = this.shake;
    this.shake *= Math.pow(0.001, dt);
    return shake;
  }
}
