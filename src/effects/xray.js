import { clamp, drawRadialGlow, HAND_CONNECTIONS, lerp, loadImage, rand } from '../utils.js';

export class XrayEffect {
  constructor() {
    this.skullImg = null;
    this.torsoImg = null;
    this.heartImg = null;
    this.assetsLoaded = false;
    this.scanY = 0;
    this.scanPulse = 0;

    // Smoothed head transform (prevents jitter & flipping)
    this.smoothHead = { x: 0, y: 0, size: 150, angle: 0 };

    // Heart extraction state
    this.heartPulled = false;
    this.heartHolderSide = null;
    this.heartPos = { x: 0, y: 0 };
    this.chestPos = { x: 0, y: 0 };
    this.embers = [];
    this.onTelemetry = null;
    this.lastTeleAt = 0;

    this.loadAssets();
  }

  async loadAssets() {
    const [skull, torso, heart] = await Promise.all([
      loadImage('./public/assets/xray-skull.jpg'),
      loadImage('./public/assets/xray-torso.jpg'),
      loadImage('./public/assets/xray-heart.jpg'),
    ]);
    this.skullImg = skull;
    this.torsoImg = torso;
    this.heartImg = heart;
    this.assetsLoaded = true;
  }

  reset() {
    this.heartPulled = false;
    this.heartHolderSide = null;
    this.scanY = 0;
    this.embers = [];
  }

  clear() {
    this.heartPulled = false;
    this.heartHolderSide = null;
    this.embers = [];
  }

  updateAndRender(ctx, state, w, h, sound) {
    const { hands, pose, face, dt, nowMs } = state;
    const t = nowMs * 0.001;

    // Subtle fluoroscopy vignette & cyan atmospheric wash
    ctx.save();
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(38, 128, 185, 0.12)');
    vig.addColorStop(0.6, 'rgba(8, 26, 48, 0.45)');
    vig.addColorStop(1, 'rgba(2, 6, 14, 0.85)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Subtle scanline overlay
    this.scanY = (this.scanY + dt * h * 0.38) % h;
    const scanGrad = ctx.createLinearGradient(0, this.scanY - 45, 0, this.scanY + 45);
    scanGrad.addColorStop(0, 'rgba(80, 224, 255, 0)');
    scanGrad.addColorStop(0.5, 'rgba(80, 224, 255, 0.18)');
    scanGrad.addColorStop(1, 'rgba(80, 224, 255, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, this.scanY - 45, w, 90);
    ctx.restore();

    // Estimate anchor points for skull, torso, chest/heart
    let headCenter = { x: w * 0.5, y: h * 0.28 };
    let headSize = Math.min(w, h) * 0.22;
    let shoulderL = { x: w * 0.34, y: h * 0.47 };
    let shoulderR = { x: w * 0.66, y: h * 0.47 };
    let hipCenter = { x: w * 0.5, y: h * 0.84 };
    let headAngle = 0;

    // Helper: compute a guaranteed-upright tilt angle in [-PI/2, PI/2]
    // Even if landmarks are mirrored left<->right, sorting by screen X prevents 180-deg skull inversion!
    const uprightAngleFromPair = (pA, pB) => {
      const leftPt = pA.x <= pB.x ? pA : pB;
      const rightPt = pA.x <= pB.x ? pB : pA;
      const ang = Math.atan2(rightPt.y - leftPt.y, Math.max(0.001, rightPt.x - leftPt.x));
      return clamp(ang, -0.85, 0.85);
    };

    if (pose && pose[11] && pose[12]) {
      // In mirrored coords, sort shoulders by screen X
      const sA = pose[11];
      const sB = pose[12];
      shoulderL = sA.x < sB.x ? sA : sB;
      shoulderR = sA.x < sB.x ? sB : sA;

      if (pose[23] && pose[24]) {
        hipCenter = { x: (pose[23].x + pose[24].x) * 0.5, y: (pose[23].y + pose[24].y) * 0.5 };
      } else {
        const sDist = Math.hypot(shoulderR.x - shoulderL.x, shoulderR.y - shoulderL.y);
        hipCenter = { x: (shoulderL.x + shoulderR.x) * 0.5, y: (shoulderL.y + shoulderR.y) * 0.5 + sDist * 1.45 };
      }

      const nose = pose[0];
      if (nose) {
        headCenter = { x: nose.x, y: nose.y - 8 };
      }
      if (pose[7] && pose[8]) {
        headSize = Math.max(90, Math.hypot(pose[8].x - pose[7].x, pose[8].y - pose[7].y) * 1.65);
        headAngle = uprightAngleFromPair(pose[7], pose[8]);
      }
    }

    if (face && face[10] && face[152] && face[234] && face[454]) {
      headCenter = { x: (face[234].x + face[454].x) * 0.5, y: (face[10].y + face[152].y) * 0.5 };
      headSize = Math.max(headSize, Math.hypot(face[152].y - face[10].y, face[152].x - face[10].x) * 1.26);
      // Compute upright angle from forehead (10) -> chin (152) axis so mirroring can NEVER flip the skull upside down
      const upDx = face[10].x - face[152].x;
      const upDy = face[10].y - face[152].y;
      if (upDy < -4) {
        // Normal upright face (forehead above chin in screen Y)
        headAngle = clamp(Math.atan2(upDx, -upDy), -0.85, 0.85);
      } else {
        // Fallback to X-sorted cheek vector
        headAngle = uprightAngleFromPair(face[234], face[454]);
      }
    }

    // Smooth head transform to eliminate frame-to-frame jitter
    if (!this.smoothHead.x) {
      this.smoothHead = { x: headCenter.x, y: headCenter.y, size: headSize, angle: headAngle };
    } else {
      this.smoothHead.x = lerp(this.smoothHead.x, headCenter.x, 0.42);
      this.smoothHead.y = lerp(this.smoothHead.y, headCenter.y, 0.42);
      this.smoothHead.size = lerp(this.smoothHead.size, headSize, 0.3);
      this.smoothHead.angle = lerp(this.smoothHead.angle, headAngle, 0.32);
    }
    headCenter = { x: this.smoothHead.x, y: this.smoothHead.y };
    headSize = this.smoothHead.size;
    headAngle = clamp(this.smoothHead.angle, -0.85, 0.85);

    const shoulderMid = { x: (shoulderL.x + shoulderR.x) * 0.5, y: (shoulderL.y + shoulderR.y) * 0.5 };
    const shoulderWidth = Math.max(120, Math.hypot(shoulderR.x - shoulderL.x, shoulderR.y - shoulderL.y));
    const torsoHeight = Math.max(150, Math.hypot(hipCenter.x - shoulderMid.x, hipCenter.y - shoulderMid.y));
    const torsoAngle = Math.atan2(shoulderR.y - shoulderL.y, shoulderR.x - shoulderL.x);

    // Heart resting anchor slightly left-of-center inside chest (viewer's right side of sternum)
    const targetChest = {
      x: shoulderMid.x + shoulderWidth * 0.08,
      y: shoulderMid.y + torsoHeight * 0.3,
    };
    this.chestPos = {
      x: this.chestPos.x ? lerp(this.chestPos.x, targetChest.x, 0.25) : targetChest.x,
      y: this.chestPos.y ? lerp(this.chestPos.y, targetChest.y, 0.25) : targetChest.y,
    };

    // Draw articulated arm bones behind/around torso
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (pose && pose[13] && pose[14] && pose[15] && pose[16]) {
      this._drawBone(ctx, pose[11], pose[13], shoulderWidth * 0.055);
      this._drawBone(ctx, pose[13], pose[15], shoulderWidth * 0.044);
      this._drawBone(ctx, pose[12], pose[14], shoulderWidth * 0.055);
      this._drawBone(ctx, pose[14], pose[16], shoulderWidth * 0.044);
      this._drawJoint(ctx, pose[11], 9);
      this._drawJoint(ctx, pose[12], 9);
      this._drawJoint(ctx, pose[13], 8);
      this._drawJoint(ctx, pose[14], 8);
      this._drawJoint(ctx, pose[15], 6);
      this._drawJoint(ctx, pose[16], 6);
    }

    // Draw cervical spine connecting skull to chest
    this._drawSpineSegment(ctx, { x: headCenter.x, y: headCenter.y + headSize * 0.22 }, shoulderMid);

    // Draw X-ray ribcage torso (image texture or procedural fallback!)
    ctx.save();
    ctx.translate(shoulderMid.x, shoulderMid.y + torsoHeight * 0.42);
    ctx.rotate(torsoAngle);
    if (this.torsoImg) {
      const tw = shoulderWidth * 1.24;
      const th = torsoHeight * 1.12;
      ctx.globalAlpha = 0.88;
      ctx.drawImage(this.torsoImg, -tw * 0.5, -th * 0.5, tw, th);
    } else {
      this._drawProceduralRibcage(ctx, shoulderWidth * 0.9, torsoHeight * 0.82);
    }
    ctx.restore();

    // Draw X-ray skull (image texture or procedural fallback!)
    ctx.save();
    ctx.translate(headCenter.x, headCenter.y);
    ctx.rotate(headAngle);
    if (this.skullImg) {
      const sw = headSize * 1.24;
      const sh = headSize * 1.24;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(this.skullImg, -sw * 0.5, -sh * 0.5, sw, sh);
    } else {
      this._drawProceduralSkull(ctx, headSize * 0.56);
    }
    // Subtle DataV hairline target bracket around skull
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1;
    const br = headSize * 0.62;
    const bk = 10;
    ctx.beginPath();
    ctx.moveTo(-br, -br + bk); ctx.lineTo(-br, -br); ctx.lineTo(-br + bk, -br);
    ctx.moveTo(br - bk, -br); ctx.lineTo(br, -br); ctx.lineTo(br, -br + bk);
    ctx.moveTo(-br, br - bk); ctx.lineTo(-br, br); ctx.lineTo(-br + bk, br);
    ctx.moveTo(br - bk, br); ctx.lineTo(br, br); ctx.lineTo(br, br - bk);
    ctx.stroke();
    ctx.restore();

    // Draw 21-landmark X-ray hand bones for every detected hand
    for (const hand of hands) {
      this._drawHandSkeleton(ctx, hand);
    }
    ctx.restore();

    // Heart-grab interaction logic!
    let heartHolder = null;
    for (const hand of hands) {
      const dChest = Math.hypot(hand.palm.x - this.chestPos.x, hand.palm.y - this.chestPos.y);
      const grabbing = hand.gesture.fist || hand.gesture.pinch || hand.gesture.extCount <= 1;
      if (!this.heartPulled && dChest < shoulderWidth * 0.42 && grabbing) {
        this.heartPulled = true;
        this.heartHolderSide = hand.handedness;
      }
      if (this.heartPulled && hand.handedness === this.heartHolderSide) {
        heartHolder = hand;
        // Put heart back if brought close to chest with open palm
        if (dChest < shoulderWidth * 0.25 && hand.gesture.open) {
          this.heartPulled = false;
          this.heartHolderSide = null;
          heartHolder = null;
        }
      }
    }

    if (this.heartPulled && !heartHolder) {
      // Gently drift back into chest when hand leaves screen
      this.heartPulled = false;
      this.heartHolderSide = null;
    }

    const desiredHeart = heartHolder
      ? { x: heartHolder.palm.x, y: heartHolder.palm.y - heartHolder.handSize * 0.2 }
      : this.chestPos;

    if (!this.heartPos.x) this.heartPos = { ...desiredHeart };
    this.heartPos.x = lerp(this.heartPos.x, desiredHeart.x, heartHolder ? 0.34 : 0.14);
    this.heartPos.y = lerp(this.heartPos.y, desiredHeart.y, heartHolder ? 0.34 : 0.14);

    // Heartbeat pulse scale
    const beatSpeed = this.heartPulled ? 1.55 : 1.05;
    const beatPhase = (t * beatSpeed) % 1;
    const beat =
      beatPhase < 0.14
        ? Math.sin((beatPhase / 0.14) * Math.PI)
        : beatPhase > 0.22 && beatPhase < 0.36
        ? Math.sin(((beatPhase - 0.22) / 0.14) * Math.PI) * 0.65
        : 0;

    sound?.playHeartbeat(this.heartPulled ? 560 : 880);

    // Subtle fiery tether stream if heart is pulled outside chest!
    if (this.heartPulled) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawRadialGlow(ctx, this.chestPos.x, this.chestPos.y, shoulderWidth * 0.36, 'rgba(255, 118, 28, 0.42)', 'rgba(255, 42, 8, 0.18)');
      const grad = ctx.createLinearGradient(this.chestPos.x, this.chestPos.y, this.heartPos.x, this.heartPos.y);
      grad.addColorStop(0, 'rgba(255, 92, 16, 0.38)');
      grad.addColorStop(1, 'rgba(255, 198, 72, 0.55)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3 + beat * 4;
      ctx.beginPath();
      ctx.moveTo(this.chestPos.x, this.chestPos.y);
      ctx.quadraticCurveTo(
        (this.chestPos.x + this.heartPos.x) * 0.5,
        (this.chestPos.y + this.heartPos.y) * 0.5 + 32,
        this.heartPos.x,
        this.heartPos.y
      );
      ctx.stroke();
      ctx.restore();
    }

    // Spawn fiery embers around the burning heart
    const emberRate = this.heartPulled ? 4 : 2;
    for (let i = 0; i < emberRate; i++) {
      if (this.embers.length > 90) break;
      this.embers.push({
        x: this.heartPos.x + rand(-24, 24),
        y: this.heartPos.y + rand(-18, 18),
        vx: rand(-30, 30),
        vy: rand(-115, -45),
        life: 0,
        maxLife: rand(0.35, 0.72),
        size: rand(3, 14) * (this.heartPulled ? 1.25 : 0.85),
      });
    }

    // Render fiery glow + embers + anatomical glowing heart!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const baseHeartSize = shoulderWidth * (this.heartPulled ? 0.56 : 0.44);
    const hs = baseHeartSize * (1 + beat * 0.14);

    drawRadialGlow(
      ctx,
      this.heartPos.x,
      this.heartPos.y,
      hs * (1.2 + beat * 0.35),
      `rgba(255, 224, 128, ${0.55 + beat * 0.2})`,
      'rgba(255, 86, 12, 0.32)'
    );

    // Flames / embers rising off heart
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life += dt;
      if (e.life >= e.maxLife) {
        this.embers.splice(i, 1);
        continue;
      }
      const p = e.life / e.maxLife;
      e.x += (e.vx + Math.sin(p * 8 + i) * 18) * dt;
      e.y += e.vy * dt;
      const a = (1 - p) * (1 - p);
      drawRadialGlow(
        ctx,
        e.x,
        e.y,
        e.size * (1 - p * 0.5),
        `rgba(255, 232, 130, ${a * 0.72})`,
        `rgba(255, 78, 10, ${a * 0.42})`
      );
    }

    if (this.heartImg) {
      ctx.globalAlpha = 0.96;
      ctx.drawImage(this.heartImg, this.heartPos.x - hs * 0.5, this.heartPos.y - hs * 0.5, hs, hs);
    } else {
      drawRadialGlow(ctx, this.heartPos.x, this.heartPos.y, hs * 0.36, '#fff2b2', '#ff4d0a');
    }
    ctx.restore();

    // Update telemetry readout ~6x/sec
    if (nowMs - this.lastTeleAt > 160) {
      this.lastTeleAt = nowMs;
      this.onTelemetry?.({
        bpm: this.heartPulled ? Math.round(108 + Math.sin(t * 2) * 4) : Math.round(74 + Math.sin(t) * 2),
        temp: this.heartPulled ? '38.4°C' : '36.8°C',
        sync: pose ? '99.4%' : '82.1%',
        hands: hands.length,
        pose: pose ? 'LOCK' : 'SCAN',
        heart: this.heartPulled ? 'EXTRACTED' : 'IN CHEST',
      });
    }
  }

  _drawBone(ctx, a, b, thickness = 10) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 6) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(85, 195, 255, 0.34)';
    ctx.lineWidth = thickness * 1.9;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(206, 240, 255, 0.85)';
    ctx.lineWidth = thickness * 0.72;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawJoint(ctx, p, r = 7) {
    drawRadialGlow(ctx, p.x, p.y, r * 2.1, 'rgba(220, 246, 255, 0.88)', 'rgba(82, 194, 255, 0.25)');
  }

  _drawSpineSegment(ctx, top, bottom) {
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const x = lerp(top.x, bottom.x, f);
      const y = lerp(top.y, bottom.y, f);
      ctx.fillStyle = 'rgba(182, 232, 255, 0.65)';
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 4, 20, 7, 3);
      ctx.fill();
    }
  }

  _drawHandSkeleton(ctx, hand) {
    const lm = hand.landmarks;
    ctx.save();
    ctx.lineCap = 'round';
    // Soft X-ray skin halo
    ctx.strokeStyle = 'rgba(72, 185, 255, 0.26)';
    ctx.lineWidth = Math.max(6, hand.handSize * 0.085);
    for (const [i, j] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[i].x, lm[i].y);
      ctx.lineTo(lm[j].x, lm[j].y);
      ctx.stroke();
    }
    // Crisp glowing phalange bones
    ctx.strokeStyle = 'rgba(218, 246, 255, 0.92)';
    ctx.lineWidth = Math.max(2.2, hand.handSize * 0.032);
    for (const [i, j] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[i].x, lm[i].y);
      ctx.lineTo(lm[j].x, lm[j].y);
      ctx.stroke();
    }
    // Knuckle joints
    for (let i = 0; i < lm.length; i++) {
      ctx.fillStyle = 'rgba(235, 250, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(lm[i].x, lm[i].y, i === 0 ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawProceduralSkull(ctx, r) {
    ctx.strokeStyle = 'rgba(130, 234, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-r * 0.36, r * 0.3, r * 0.72, r * 0.38);
    ctx.fillStyle = 'rgba(10, 22, 36, 0.7)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.05, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.25, -r * 0.05, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawProceduralRibcage(ctx, rw, rh) {
    ctx.strokeStyle = 'rgba(155, 224, 255, 0.72)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const y = -rh * 0.36 + i * (rh * 0.13);
      const w = rw * (0.48 - Math.abs(i - 2.2) * 0.04);
      ctx.beginPath();
      ctx.ellipse(0, y, w, rh * 0.06, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
