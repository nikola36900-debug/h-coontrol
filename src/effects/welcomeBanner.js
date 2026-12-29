import { clamp, lerp } from '../utils.js';

export class WelcomeBannerEffect {
  constructor() {
    this.enabled = false;
    this.text = 'WELCOME MR. P.S';
    this.scale = 1.0;
    this.targetScale = 1.0;
    this.cx = 0;
    this.cy = 0;
    this.baseDistance = null;
    this.baseScale = 1.0;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.baseDistance = null;
      this.targetScale = 1.0;
      this.scale = 0.85;
    }
    return this.enabled;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (!this.enabled) {
      this.baseDistance = null;
    }
  }

  nudgeScale(delta) {
    this.targetScale = clamp(this.targetScale + delta, 0.42, 3.2);
  }

  updateAndRender(ctx, state, w, h) {
    if (!this.enabled) return;
    const { hands, dt } = state;

    let targetX = w * 0.5;
    let targetY = h * 0.46;
    let twoHandActive = false;
    let h1 = null;
    let h2 = null;

    if (hands.length >= 2) {
      twoHandActive = true;
      h1 = hands[0];
      h2 = hands[1];
      const dist = Math.max(40, Math.hypot(h2.palm.x - h1.palm.x, h2.palm.y - h1.palm.y));

      // Map physical two-hand spread directly to intuitive scale (0.45x..3.2x)
      const refSpread = Math.min(w, h) * 0.34;
      this.targetScale = clamp(dist / refSpread, 0.42, 3.2);

      // Anchor centered cleanly between both hands
      targetX = (h1.palm.x + h2.palm.x) * 0.5;
      targetY = (h1.palm.y + h2.palm.y) * 0.5;
    } else {
      this.baseDistance = null;
    }

    if (!this.cx && !this.cy) {
      this.cx = targetX;
      this.cy = targetY;
    }
    const smooth = 1 - Math.pow(0.001, dt);
    this.cx = lerp(this.cx, targetX, Math.min(0.28, smooth * 0.4));
    this.cy = lerp(this.cy, targetY, Math.min(0.28, smooth * 0.4));
    this.scale = lerp(this.scale, this.targetScale, Math.min(0.26, smooth * 0.4));

    const fontSize = Math.round(clamp(Math.min(w, h) * 0.056, 24, 58) * this.scale);
    ctx.save();

    // Subtle hairline tether lines from each palm when actively resizing with two hands
    if (twoHandActive && h1 && h2) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(h1.palm.x, h1.palm.y);
      ctx.lineTo(this.cx, this.cy);
      ctx.lineTo(h2.palm.x, h2.palm.y);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const hp of [h1.palm, h2.palm]) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(hp.x - 2, hp.y - 2, 4, 4);
      }
    }

    // Measure text box in Silkscreen pixel display font
    ctx.font = `700 ${fontSize}px 'Silkscreen', ui-monospace, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const metrics = ctx.measureText(this.text);
    const padX = Math.max(18, fontSize * 0.62);
    const padY = Math.max(14, fontSize * 0.46);
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;

    const left = this.cx - boxW * 0.5;
    const top = this.cy - boxH * 0.5;

    // Translucent matte black EX8 backing card with dashed border
    ctx.fillStyle = 'rgba(5, 5, 5, 0.8)';
    ctx.fillRect(left, top, boxW, boxH);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(left, top, boxW, boxH);
    ctx.setLineDash([]);

    // Crisp solid white L-shaped corner brackets
    const k = Math.max(10, Math.min(22, boxH * 0.24));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // TL
    ctx.moveTo(left, top + k); ctx.lineTo(left, top); ctx.lineTo(left + k, top);
    // TR
    ctx.moveTo(left + boxW - k, top); ctx.lineTo(left + boxW, top); ctx.lineTo(left + boxW, top + k);
    // BL
    ctx.moveTo(left, top + boxH - k); ctx.lineTo(left, top + boxH); ctx.lineTo(left + k, top + boxH);
    // BR
    ctx.moveTo(left + boxW - k, top + boxH); ctx.lineTo(left + boxW, top + boxH); ctx.lineTo(left + boxW, top + boxH - k);
    ctx.stroke();

    // Subtle crisp text glow + solid stark white headline
    ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.text, this.cx, this.cy + fontSize * 0.03);
    ctx.shadowBlur = 0;

    // Tiny scale status line below box
    const label = twoHandActive
      ? `RESIZING · ${this.scale.toFixed(2)}×`
      : `SPREAD 2 HANDS TO RESIZE · ${this.scale.toFixed(2)}×`;
    ctx.font = `600 10px ui-monospace, Consolas, monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.fillText(label, this.cx, top + boxH + 14);

    ctx.restore();
  }
}
