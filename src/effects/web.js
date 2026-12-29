import { rand } from '../utils.js';

export class WebEffect {
  constructor() {
    this.strands = [];
    this.decals = [];
    this.lastShotAt = new Map();
  }

  clear() {
    this.strands = [];
    this.decals = [];
  }

  shootFrom(originX, originY, w, h, side = 'Right', sound) {
    // Shoot upward toward upper corners / top edge like the video!
    const targetX =
      side === 'Left'
        ? rand(w * 0.04, w * 0.42)
        : side === 'Right'
        ? rand(w * 0.58, w * 0.96)
        : rand(w * 0.08, w * 0.92);
    const targetY = rand(h * 0.04, h * 0.24);

    this.strands.push({
      ox: originX,
      oy: originY,
      tx: targetX,
      ty: targetY,
      progress: 0,
      life: 0,
      maxLife: 3.4,
      wobble: rand(0.8, 1.8),
      seed: Math.random() * 100,
    });
    if (this.strands.length > 14) this.strands.shift();

    // Add persistent corner/screen web decal on arrival
    if (this.decals.length < 10) {
      this.decals.push({
        cx: targetX,
        cy: targetY,
        radius: rand(70, 145),
        spokes: Math.floor(rand(7, 11)),
        rings: Math.floor(rand(4, 6)),
        rot: rand(0, Math.PI * 2),
        life: 0,
        alpha: 0,
      });
    }

    sound?.playWebThwip();
  }

  updateAndRender(ctx, state, w, h, sound) {
    const { hands, dt, nowMs } = state;

    // Auto-detect web shooter gesture on each hand
    for (const hand of hands) {
      if (hand.gesture.webSign) {
        const last = this.lastShotAt.get(hand.handedness) || 0;
        if (nowMs - last > 520) {
          this.lastShotAt.set(hand.handedness, nowMs);
          this.shootFrom(hand.palm.x, hand.palm.y, w, h, hand.handedness, sound);
        }
      }
    }

    // Draw persistent sticky web decals
    for (const d of this.decals) {
      d.life += dt;
      d.alpha = Math.min(0.88, d.life * 3.2);
      this._drawWebDecal(ctx, d);
    }

    // Draw active elastic web strands anchored to nearest hand when present
    ctx.save();
    for (let i = this.strands.length - 1; i >= 0; i--) {
      const s = this.strands[i];
      s.life += dt;
      s.progress = Math.min(1, s.progress + dt * 6.5);
      if (s.life >= s.maxLife) {
        this.strands.splice(i, 1);
        continue;
      }
      const fade = s.life < 2.2 ? 1 : 1 - (s.life - 2.2) / (s.maxLife - 2.2);
      const ex = s.ox + (s.tx - s.ox) * s.progress;
      const ey = s.oy + (s.ty - s.oy) * s.progress;

      // Subtle multi-filament silk rope
      ctx.lineCap = 'round';
      for (let f = -1; f <= 1; f++) {
        ctx.strokeStyle =
          f === 0
            ? `rgba(255, 255, 255, ${0.9 * fade})`
            : `rgba(218, 232, 250, ${0.42 * fade})`;
        ctx.lineWidth = f === 0 ? 2.6 : 1.15;
        ctx.beginPath();
        ctx.moveTo(s.ox + f * 3, s.oy);
        const mx = (s.ox + ex) * 0.5 + Math.sin(s.life * 16 + s.seed + f) * 5 * s.wobble * (1 - s.progress * 0.5);
        const my = (s.oy + ey) * 0.5;
        ctx.quadraticCurveTo(mx, my, ex + f * 2, ey);
        ctx.stroke();
      }

      // Cross-laced tiny silk fibers along main strand
      if (s.progress > 0.35) {
        ctx.strokeStyle = `rgba(240, 246, 255, ${0.5 * fade})`;
        ctx.lineWidth = 1;
        for (let k = 1; k <= 5; k++) {
          const t = (k / 6) * s.progress;
          const px = s.ox + (s.tx - s.ox) * t;
          const py = s.oy + (s.ty - s.oy) * t;
          const dx = s.tx - s.ox;
          const dy = s.ty - s.oy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const nx = -dy / len;
          const ny = dx / len;
          ctx.beginPath();
          ctx.moveTo(px - nx * 8, py - ny * 8);
          ctx.lineTo(px + nx * 8, py + ny * 8);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  _drawWebDecal(ctx, d) {
    ctx.save();
    ctx.translate(d.cx, d.cy);
    ctx.rotate(d.rot);
    ctx.strokeStyle = `rgba(242, 247, 255, ${d.alpha * 0.78})`;
    ctx.lineWidth = 1.4;

    // Spokes
    for (let i = 0; i < d.spokes; i++) {
      const a = (i / d.spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * d.radius, Math.sin(a) * d.radius);
      ctx.stroke();
    }

    // Concave spiral rings
    ctx.lineWidth = 1.15;
    for (let rIdx = 1; rIdx <= d.rings; rIdx++) {
      const r = (rIdx / d.rings) * d.radius * 0.92;
      ctx.beginPath();
      for (let i = 0; i <= d.spokes; i++) {
        const a1 = ((i % d.spokes) / d.spokes) * Math.PI * 2;
        const a2 = (((i + 1) % d.spokes) / d.spokes) * Math.PI * 2;
        const x1 = Math.cos(a1) * r;
        const y1 = Math.sin(a1) * r;
        const x2 = Math.cos(a2) * r;
        const y2 = Math.sin(a2) * r;
        if (i === 0) ctx.moveTo(x1, y1);
        const midA = a1 + Math.PI / d.spokes;
        const cx = Math.cos(midA) * r * 0.76;
        const cy = Math.sin(midA) * r * 0.76;
        ctx.quadraticCurveTo(cx, cy, x2, y2);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
