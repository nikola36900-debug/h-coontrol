import { drawRadialGlow, rand } from '../utils.js';

const RUNE_GLYPHS = ['ᛟ', 'ᚨ', 'ᚱ', 'ᚦ', 'ᛉ', 'ᛊ', 'ᛇ', 'ᛗ', 'ᛞ', 'ᛝ', 'ᚹ', 'ᚺ', 'ᛃ', 'ᛏ', 'ᛒ', 'ᛚ'];

export class RunesEffect {
  constructor() {
    this.sparks = [];
    this.angle = 0;
  }

  clear() {
    this.sparks = [];
  }

  updateAndRender(ctx, state, w, h, sound) {
    const { hands, dt } = state;
    this.angle += dt * 1.15;
    let active = 0;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const hand of hands) {
      const openFactor = hand.gesture.open ? 1 : hand.gesture.fist ? 0.25 : 0.72;
      active += openFactor;
      const r = hand.handSize * (1.28 + openFactor * 0.42);
      const cx = hand.palm.x;
      const cy = hand.palm.y;

      // Ambient gold-red magic aura
      drawRadialGlow(
        ctx,
        cx,
        cy,
        r * 1.55,
        `rgba(255, 130, 48, ${0.42 * openFactor})`,
        `rgba(255, 175, 42, ${0.22 * openFactor})`
      );

      // Orbiting mandala sparks
      if (Math.random() < 0.85 * openFactor) {
        const ang = Math.random() * Math.PI * 2;
        this.sparks.push({
          x: cx + Math.cos(ang) * r * rand(0.85, 1.04),
          y: cy + Math.sin(ang) * r * rand(0.85, 1.04),
          vx: -Math.sin(ang) * rand(40, 120) + rand(-25, 25),
          vy: Math.cos(ang) * rand(40, 120) - rand(20, 60),
          life: 0,
          maxLife: rand(0.28, 0.55),
          size: rand(1.8, 3.6),
        });
      }

      // Draw sacred geometry mandala shield
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.92 * openFactor;

      // Crimson glowing palm core (matches video!)
      drawRadialGlow(ctx, 0, 0, r * 0.48, 'rgba(255, 240, 190, 0.95)', 'rgba(255, 62, 18, 0.65)');

      // Outer counter-rotating rings
      ctx.strokeStyle = '#ffbe42';
      ctx.shadowColor = '#ff7a18';
      ctx.shadowBlur = 12;

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating square-in-circle hexagram / double square
      ctx.save();
      ctx.rotate(this.angle);
      for (let sq = 0; sq < 2; sq++) {
        ctx.save();
        ctx.rotate((sq * Math.PI) / 4);
        const s = r * 0.635;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      }
      ctx.restore();

      // Inner counter-rotating octagon / star rays
      ctx.save();
      ctx.rotate(-this.angle * 1.45);
      ctx.strokeStyle = '#ffd97a';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34);
        ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
        ctx.stroke();
      }
      ctx.restore();

      // Rotating ring of arcane runes
      ctx.save();
      ctx.rotate(this.angle * 0.65);
      ctx.fillStyle = '#ffe599';
      ctx.font = `700 ${Math.max(11, Math.round(r * 0.14))}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const count = 16;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.translate(0, -r * 0.77);
        ctx.fillText(RUNE_GLYPHS[i % RUNE_GLYPHS.length], 0, 0);
        ctx.restore();
      }
      ctx.restore();

      // Tiny inner spinning seal
      ctx.save();
      ctx.rotate(-this.angle * 2.2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ff6b1a';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r * 0.32;
        const py = Math.sin(a) * r * 0.32;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    // Update & render floating sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const a = 1 - s.life / s.maxLife;
      ctx.fillStyle = `rgba(255, 210, 95, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * a, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    sound?.updateRunes(Math.min(1, active * 0.65));
  }
}
