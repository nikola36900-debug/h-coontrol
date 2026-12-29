import { clamp, drawRadialGlow, rand } from '../utils.js';

export class BlastEffect {
  constructor() {
    this.charge = 0; // 0..1
    this.releaseWaves = [];
    this.particles = [];
    this.flash = 0;
  }

  clear() {
    this.charge = 0;
    this.releaseWaves = [];
    this.particles = [];
    this.flash = 0;
  }

  triggerRelease(x, y, power, sound) {
    this.flash = Math.min(1, 0.5 + power * 0.5);
    sound?.playBlastRelease();

    this.releaseWaves.push({
      x,
      y,
      r: 20,
      maxR: 920 * (0.65 + power * 0.55),
      life: 0,
      maxLife: 0.68,
      power,
    });

    for (let i = 0; i < 90; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(180, 980) * (0.6 + power * 0.6);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: rand(0.35, 0.85),
        size: rand(3, 10),
        blue: Math.random() < 0.72,
      });
    }
  }

  updateAndRender(ctx, state, w, h, sound) {
    const { hands, dt, nowMs } = state;
    const t = nowMs * 0.001;

    const charging =
      hands.length > 0 && hands.some((hand) => hand.gesture.fist || hand.gesture.extCount <= 1);
    const merged =
      hands.length >= 2 &&
      Math.hypot(hands[0].palm.x - hands[1].palm.x, hands[0].palm.y - hands[1].palm.y) <
        Math.min(w, h) * 0.28;

    if (charging) {
      this.charge = clamp(this.charge + dt * (merged ? 1.25 : 0.72), 0, 1);
    } else if (this.charge > 0.32) {
      // Released! Fire from midpoint or first hand
      const ox =
        hands.length >= 2 ? (hands[0].palm.x + hands[1].palm.x) * 0.5 : hands[0]?.palm.x ?? w * 0.5;
      const oy =
        hands.length >= 2 ? (hands[0].palm.y + hands[1].palm.y) * 0.5 : hands[0]?.palm.y ?? h * 0.5;
      this.triggerRelease(ox, oy, this.charge, sound);
      this.charge = 0;
    } else {
      this.charge = Math.max(0, this.charge - dt * 1.4);
    }

    sound?.updateCharge(this.charge);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Draw charging orbs on each hand (or merged core)
    if (this.charge > 0.02 && hands.length > 0) {
      if (merged) {
        const mx = (hands[0].palm.x + hands[1].palm.x) * 0.5;
        const my = (hands[0].palm.y + hands[1].palm.y) * 0.5;
        const rad = 52 + this.charge * 135 + Math.sin(t * 28) * 9;
        drawRadialGlow(ctx, mx, my, rad * 1.75, 'rgba(255,255,255,0.95)', `rgba(64,196,255,${0.7 * this.charge})`);
        this._drawEnergyRings(ctx, mx, my, rad * 0.75, t, this.charge);
      } else {
        for (const hand of hands) {
          const rad = hand.handSize * (0.85 + this.charge * 1.45) + Math.sin(t * 24) * 5;
          drawRadialGlow(
            ctx,
            hand.palm.x,
            hand.palm.y,
            rad * 1.45,
            `rgba(240, 252, 255, ${0.4 + this.charge * 0.58})`,
            `rgba(56, 155, 255, ${0.32 + this.charge * 0.45})`
          );
          this._drawEnergyRings(ctx, hand.palm.x, hand.palm.y, rad * 0.58, t, this.charge);
        }
      }
    }

    // Release shockwaves & vertical plasma pillar
    for (let i = this.releaseWaves.length - 1; i >= 0; i--) {
      const rw = this.releaseWaves[i];
      rw.life += dt;
      if (rw.life >= rw.maxLife) {
        this.releaseWaves.splice(i, 1);
        continue;
      }
      const p = rw.life / rw.maxLife;
      const ease = 1 - Math.pow(1 - p, 3);
      const rad = rw.r + (rw.maxR - rw.r) * ease;
      const alpha = (1 - p) * rw.power;

      // Vertical plasma energy pillar burst (like the video blast!)
      const pillarW = (110 + rw.power * 150) * (1 - p * 0.5);
      const pg = ctx.createLinearGradient(rw.x - pillarW, rw.y, rw.x + pillarW, rw.y);
      pg.addColorStop(0, 'rgba(30, 110, 255, 0)');
      pg.addColorStop(0.5, `rgba(215, 245, 255, ${alpha * 0.92})`);
      pg.addColorStop(1, 'rgba(30, 110, 255, 0)');
      ctx.fillStyle = pg;
      ctx.fillRect(rw.x - pillarW, 0, pillarW * 2, h);

      // Core boom glow
      drawRadialGlow(ctx, rw.x, rw.y, rad * 0.65, `rgba(255,255,255,${alpha * 0.85})`, `rgba(60,185,255,${alpha * 0.45})`);

      // Expanding ring
      ctx.strokeStyle = `rgba(175, 238, 255, ${alpha * 0.9})`;
      ctx.lineWidth = Math.max(1.5, 22 * (1 - p));
      ctx.beginPath();
      ctx.arc(rw.x, rw.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Spark particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.25, dt);
      pt.vy *= Math.pow(0.25, dt);
      const a = 1 - pt.life / pt.maxLife;
      ctx.fillStyle = pt.blue ? `rgba(110, 220, 255, ${a})` : `rgba(255, 255, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brief white-cyan blast flash
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(210, 244, 255, ${this.flash * 0.65})`;
      ctx.fillRect(0, 0, w, h);
      this.flash *= Math.pow(0.008, dt);
    }

    ctx.restore();
  }

  _drawEnergyRings(ctx, x, y, r, t, charge) {
    ctx.strokeStyle = `rgba(165, 232, 255, ${0.4 + charge * 0.5})`;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (2.6 + i * 1.4) * (i % 2 === 0 ? 1 : -1));
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (0.7 + i * 0.16), r * (0.36 + i * 0.08), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
