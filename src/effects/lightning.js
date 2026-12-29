import { drawRadialGlow, rand } from '../utils.js';

function buildBolt(x1, y1, x2, y2, displace = 46, depth = 4) {
  let pts = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
  let amp = displace;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (Math.random() - 0.5) * 2 * amp;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
      next.push(b);
    }
    pts = next;
    amp *= 0.52;
  }
  return pts;
}

function strokeBolt(ctx, pts, colorOuter = 'rgba(72, 168, 255, 0.85)', width = 3.2) {
  if (pts.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Wide blue plasma halo
  ctx.strokeStyle = colorOuter;
  ctx.lineWidth = width * 3.4;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Mid cyan arc
  ctx.strokeStyle = 'rgba(130, 224, 255, 0.95)';
  ctx.lineWidth = width * 1.4;
  ctx.globalAlpha = 0.72;
  ctx.stroke();

  // Crisp white core
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, width * 0.55);
  ctx.globalAlpha = 1;
  ctx.stroke();
}

export class LightningEffect {
  constructor() {
    this.flicker = 0;
  }

  clear() {
    this.flicker = 0;
  }

  updateAndRender(ctx, state, w, h, sound) {
    const { hands, dt } = state;
    if (!hands.length) return;

    this.flicker = Math.max(0, this.flicker - dt * 4);
    if (Math.random() < 0.25) this.flicker = Math.min(1, this.flicker + 0.35);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Hand corona + orbital lightning arcs
    for (const hand of hands) {
      drawRadialGlow(
        ctx,
        hand.palm.x,
        hand.palm.y,
        hand.handSize * 2.1,
        'rgba(195, 244, 255, 0.45)',
        'rgba(55, 138, 255, 0.25)'
      );

      // Arcs radiating between fingertips and palm
      const tips = [4, 8, 12, 16, 20];
      for (let i = 0; i < 4; i++) {
        const a = hand.landmarks[tips[i]];
        const b = hand.landmarks[tips[(i + 1) % tips.length]];
        const bolt = buildBolt(a.x, a.y, b.x, b.y, hand.handSize * 0.34, 3);
        strokeBolt(ctx, bolt, 'rgba(64, 162, 255, 0.9)', 1.8);
      }

      // Crackle tendrils outward
      for (let k = 0; k < 3; k++) {
        const ang = Math.random() * Math.PI * 2;
        const len = rand(hand.handSize * 0.9, hand.handSize * 2.1);
        const endX = hand.palm.x + Math.cos(ang) * len;
        const endY = hand.palm.y + Math.sin(ang) * len;
        const bolt = buildBolt(hand.palm.x, hand.palm.y, endX, endY, hand.handSize * 0.42, 3);
        strokeBolt(ctx, bolt, 'rgba(72, 178, 255, 0.9)', 1.6);
      }
    }

    // Bridge huge plasma arcs between both hands!
    if (hands.length >= 2) {
      const h1 = hands[0];
      const h2 = hands[1];
      const d = Math.hypot(h2.palm.x - h1.palm.x, h2.palm.y - h1.palm.y);
      const numBolts = d > w * 0.22 ? 6 : 4;

      for (let i = 0; i < numBolts; i++) {
        const anchor1 = i % 2 === 0 ? h1.palm : h1.landmarks[[4, 8, 12, 16, 20][i % 5]];
        const anchor2 = i % 2 === 0 ? h2.palm : h2.landmarks[[4, 8, 12, 16, 20][(i + 2) % 5]];
        const bolt = buildBolt(anchor1.x, anchor1.y, anchor2.x, anchor2.y, Math.min(82, d * 0.16), 5);
        strokeBolt(ctx, bolt, i === 0 ? 'rgba(92, 198, 255, 1)' : 'rgba(54, 138, 255, 0.9)', i === 0 ? 3.8 : 2.1);
      }

      // Subtle atmospheric screen flash when bridging wide
      if (this.flicker > 0.3) {
        ctx.fillStyle = `rgba(110, 195, 255, ${(this.flicker - 0.3) * 0.12})`;
        ctx.fillRect(0, 0, w, h);
      }
      sound?.playLightning(0.85);
    } else {
      sound?.playLightning(0.45);
    }

    ctx.restore();
  }
}
