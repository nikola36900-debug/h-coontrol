import { drawRadialGlow, rand } from '../utils.js';

export class FireEffect {
  constructor() {
    this.particles = [];
    this.maxParticles = 420;
  }

  clear() {
    this.particles.length = 0;
  }

  updateAndRender(ctx, state, w, h, sound, isBlue = false) {
    const { hands, dt } = state;
    let activeCount = 0;

    for (const hand of hands) {
      // Ignite when palm is open (or always in gentle preview when hand is visible & not fist)
      const factor = hand.gesture.open ? 1.0 : hand.gesture.fist ? 0.16 : 0.62;
      activeCount += factor;
      const emitCount = Math.floor((isBlue ? 13 : 11) * factor);

      for (let i = 0; i < emitCount; i++) {
        if (this.particles.length >= this.maxParticles) break;
        const spread = hand.handSize * 0.58;
        const anchor =
          Math.random() < 0.38
            ? hand.landmarks[[4, 8, 12, 16, 20][Math.floor(Math.random() * 5)]]
            : hand.palm;

        const vx = rand(-42, 42) + hand.velocity.x * 0.12;
        const vy = rand(-220, -90) * (0.75 + factor * 0.55) + hand.velocity.y * 0.08;
        this.particles.push({
          x: anchor.x + rand(-spread * 0.45, spread * 0.45),
          y: anchor.y + rand(-spread * 0.35, spread * 0.25),
          vx,
          vy,
          life: 0,
          maxLife: rand(0.26, isBlue ? 0.62 : 0.56),
          size: rand(hand.handSize * 0.22, hand.handSize * 0.54) * (0.7 + factor * 0.45),
          seed: Math.random() * Math.PI * 2,
          isEmber: Math.random() < 0.18,
          isBlue,
        });
      }

      // Dynamic palm ambient lighting glow
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glowR = hand.handSize * (1.85 + factor * 1.15);
      if (isBlue) {
        drawRadialGlow(
          ctx,
          hand.palm.x,
          hand.palm.y - hand.handSize * 0.22,
          glowR,
          `rgba(160, 235, 255, ${0.42 * factor})`,
          `rgba(30, 120, 255, ${0.26 * factor})`
        );
      } else {
        drawRadialGlow(
          ctx,
          hand.palm.x,
          hand.palm.y - hand.handSize * 0.22,
          glowR,
          `rgba(255, 225, 130, ${0.4 * factor})`,
          `rgba(255, 92, 16, ${0.28 * factor})`
        );
      }
      ctx.restore();
    }

    sound?.updateFire(Math.min(1, activeCount * 0.65), isBlue);

    // Update & render particles with additive blending
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      const sway = Math.sin(t * 9 + p.seed) * 48;
      p.x += (p.vx + sway) * dt;
      p.y += p.vy * dt;
      p.vy -= 140 * dt; // buoyancy rise

      const alpha = (1 - t) * (1 - t);
      const radius = p.isEmber ? Math.max(1.8, (1 - t) * 5.2) : Math.max(2, p.size * (1 - t * 0.62));

      if (p.isEmber) {
        ctx.fillStyle = p.isBlue
          ? `rgba(170, 240, 255, ${alpha * 0.95})`
          : `rgba(255, 230, 150, ${alpha * 0.95})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
      if (p.isBlue) {
        if (t < 0.25) {
          g.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.92})`);
          g.addColorStop(0.35, `rgba(92, 224, 255, ${alpha * 0.72})`);
          g.addColorStop(1, 'rgba(0, 60, 255, 0)');
        } else {
          g.addColorStop(0, `rgba(74, 178, 255, ${alpha * 0.72})`);
          g.addColorStop(0.5, `rgba(22, 72, 255, ${alpha * 0.35})`);
          g.addColorStop(1, 'rgba(10, 10, 140, 0)');
        }
      } else {
        if (t < 0.25) {
          g.addColorStop(0, `rgba(255, 255, 230, ${alpha * 0.9})`);
          g.addColorStop(0.35, `rgba(255, 204, 62, ${alpha * 0.72})`);
          g.addColorStop(1, 'rgba(255, 80, 0, 0)');
        } else {
          g.addColorStop(0, `rgba(255, 138, 24, ${alpha * 0.7})`);
          g.addColorStop(0.5, `rgba(228, 42, 8, ${alpha * 0.36})`);
          g.addColorStop(1, 'rgba(120, 0, 0, 0)');
        }
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
