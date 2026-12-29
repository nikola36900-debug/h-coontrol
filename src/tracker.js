import { dist2, lerp, mapCoverPoint } from './utils.js';

const MP_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18';
const MP_WASM = `${MP_CDN}/wasm`;
const HAND_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const POSE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

function fingerExtended(lm, tipIdx, pipIdx, mcpIdx) {
  const wrist = lm[0];
  const tipD = dist2(lm[tipIdx], wrist);
  const pipD = dist2(lm[pipIdx], wrist);
  const mcpD = dist2(lm[mcpIdx], wrist);
  return tipD > pipD * 1.07 && tipD > mcpD * 1.18;
}

function classifyHand(lm) {
  const wrist = lm[0];
  const idxExt = fingerExtended(lm, 8, 6, 5);
  const midExt = fingerExtended(lm, 12, 10, 9);
  const ringExt = fingerExtended(lm, 16, 14, 13);
  const pinkyExt = fingerExtended(lm, 20, 18, 17);
  const thumbExt = dist2(lm[4], lm[17]) > dist2(lm[3], lm[17]) * 1.12;

  const extCount = [idxExt, midExt, ringExt, pinkyExt].filter(Boolean).length;
  const open = extCount >= 3;
  const fist = extCount === 0 && dist2(lm[8], wrist) < dist2(lm[5], wrist) * 1.48;
  const pointing = idxExt && !midExt && !ringExt && !pinkyExt;
  // Spider-Man web sign: index + pinky out, middle + ring curled (also allow peace sign for ease!)
  const webSign =
    (idxExt && pinkyExt && !midExt && !ringExt) ||
    (idxExt && midExt && !ringExt && !pinkyExt);
  const pinchDist = dist2(lm[4], lm[8]) / Math.max(0.001, dist2(lm[0], lm[9]));
  const pinch = pinchDist < 0.34;

  return {
    open,
    fist,
    pointing,
    webSign,
    pinch,
    thumbExt,
    idxExt,
    midExt,
    ringExt,
    pinkyExt,
    extCount,
  };
}

function createFakeHand(x, y, w, h, gesture = 'open', side = 'Right') {
  const s = Math.min(w, h) * 0.085;
  const dir = side === 'Left' ? -1 : 1;
  const isFist = gesture === 'fist';
  const isPoint = gesture === 'point';
  const isWeb = gesture === 'web';

  // Palm centered around (x, y)
  const wrist = { x, y: y + s * 0.8 };
  const curl = (ext) => (ext ? 1 : 0.38);

  const thumbE = isFist ? 0.5 : 1;
  const idxE = isFist ? 0.35 : 1;
  const midE = isPoint || isWeb || isFist ? 0.35 : 1;
  const ringE = isPoint || isWeb || isFist ? 0.35 : 1;
  const pinkyE = isPoint || isFist ? 0.35 : 1;

  const lm = [
    wrist,
    // thumb
    { x: x - dir * s * 0.48, y: y + s * 0.45 },
    { x: x - dir * s * 0.72, y: y + s * 0.16 },
    { x: x - dir * s * (0.85 * thumbE), y: y - s * (0.08 * thumbE) },
    { x: x - dir * s * (1.02 * thumbE), y: y - s * (0.3 * thumbE) },
    // index
    { x: x - dir * s * 0.34, y: y - s * 0.05 },
    { x: x - dir * s * 0.36, y: y - s * (0.05 + 0.42 * curl(idxE > 0.5)) },
    { x: x - dir * s * 0.38, y: y - s * (0.05 + 0.78 * curl(idxE > 0.5)) },
    { x: x - dir * s * 0.4, y: y - s * (0.05 + 1.12 * curl(idxE > 0.5)) },
    // middle
    { x: x - dir * s * 0.08, y: y - s * 0.12 },
    { x: x - dir * s * 0.08, y: y - s * (0.12 + 0.48 * curl(midE > 0.5)) },
    { x: x - dir * s * 0.08, y: y - s * (0.12 + 0.88 * curl(midE > 0.5)) },
    { x: x - dir * s * 0.08, y: y - s * (0.12 + 1.24 * curl(midE > 0.5)) },
    // ring
    { x: x + dir * s * 0.18, y: y - s * 0.06 },
    { x: x + dir * s * 0.2, y: y - s * (0.06 + 0.42 * curl(ringE > 0.5)) },
    { x: x + dir * s * 0.22, y: y - s * (0.06 + 0.78 * curl(ringE > 0.5)) },
    { x: x + dir * s * 0.24, y: y - s * (0.06 + 1.12 * curl(ringE > 0.5)) },
    // pinky
    { x: x + dir * s * 0.42, y: y + s * 0.05 },
    { x: x + dir * s * 0.46, y: y + s * 0.05 - s * (0.34 * curl(pinkyE > 0.5)) },
    { x: x + dir * s * 0.5, y: y + s * 0.05 - s * (0.64 * curl(pinkyE > 0.5)) },
    { x: x + dir * s * 0.54, y: y + s * 0.05 - s * (0.9 * curl(pinkyE > 0.5)) },
  ];

  return {
    handedness: side,
    landmarks: lm,
    wrist: lm[0],
    palm: { x, y },
    indexTip: lm[8],
    middleMcp: lm[9],
    pinkyTip: lm[20],
    thumbTip: lm[4],
    handSize: s * 1.15,
    velocity: { x: 0, y: 0, speed: 0 },
    gesture: {
      open: gesture === 'open',
      fist: gesture === 'fist',
      pointing: gesture === 'point',
      webSign: gesture === 'web',
      pinch: gesture === 'pinch',
      extCount: gesture === 'open' ? 4 : gesture === 'web' ? 2 : gesture === 'point' ? 1 : 0,
    },
  };
}

export class VisionTracker {
  constructor() {
    this.mode = 'idle'; // 'idle' | 'webcam' | 'demo'
    this.handLandmarker = null;
    this.poseLandmarker = null;
    this.faceLandmarker = null;
    this.loading = false;
    this.ready = false;
    this.error = null;
    this.lastVideoTime = -1;
    this.prevPalms = new Map();
    this.poseFrameSkip = 0;
    this.cachedPose = null;
    this.cachedFace = null;

    // Demo state (driven by mouse/touch)
    this.demo = {
      px: 0.64,
      py: 0.54,
      down: false,
      active: false,
      lastX: 0.64,
      lastY: 0.54,
      vx: 0,
      vy: 0,
      pulse: 0,
      webBurst: 0,
      lastMoveAt: 0,
    };
  }

  async initModels(onStatus) {
    if (this.ready || this.loading) return;
    this.loading = true;
    try {
      onStatus?.('Loading vision engine…', 'loading');
      const vision = await import(/* @vite-ignore */ `${MP_CDN}/vision_bundle.mjs`);
      const { FilesetResolver, HandLandmarker, PoseLandmarker, FaceLandmarker } = vision;
      const fileset = await FilesetResolver.forVisionTasks(MP_WASM);

      onStatus?.('Loading hand tracker…', 'loading');
      this.handLandmarker = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.52,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      // Load pose + face lazily / best effort so app stays fast & resilient
      onStatus?.('Loading pose & face…', 'loading');
      const [pose, face] = await Promise.allSettled([
        PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        }),
        FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: false,
        }),
      ]);

      if (pose.status === 'fulfilled') this.poseLandmarker = pose.value;
      if (face.status === 'fulfilled') this.faceLandmarker = face.value;

      this.ready = true;
      onStatus?.('Camera & Tracking Live', 'ready');
    } catch (err) {
      this.error = err?.message || String(err);
      onStatus?.('Fallback tracking (no model CDN)', 'demo');
    } finally {
      this.loading = false;
    }
  }

  detect(video, dstW, dstH, nowMs, dt, activeMode, isDemo = false) {
    if (isDemo) {
      return this._detectDemo(dstW, dstH, nowMs, dt, activeMode);
    }

    const result = {
      hands: [],
      pose: this.cachedPose,
      face: this.cachedFace,
      cursor: null,
      nowMs,
      dt,
    };

    if (!this.ready || !video || video.readyState < 2) {
      return result;
    }

    const srcW = video.videoWidth || dstW;
    const srcH = video.videoHeight || dstH;

    if (video.currentTime === this.lastVideoTime) {
      return this._lastResult ? { ...this._lastResult, dt, nowMs } : result;
    }
    this.lastVideoTime = video.currentTime;

    // Hands every frame
    if (this.handLandmarker) {
      try {
        const handRes = this.handLandmarker.detectForVideo(video, nowMs);
        if (handRes?.landmarks?.length) {
          handRes.landmarks.forEach((rawLm, i) => {
            const side = handRes.handednesses?.[i]?.[0]?.categoryName || (i === 0 ? 'Right' : 'Left');
            const pts = rawLm.map((p) => {
              const mapped = mapCoverPoint(p.x, p.y, srcW, srcH, dstW, dstH, true);
              return { x: mapped.x, y: mapped.y, z: p.z };
            });
            const palm = {
              x: (pts[0].x + pts[5].x + pts[9].x + pts[13].x + pts[17].x) / 5,
              y: (pts[0].y + pts[5].y + pts[9].y + pts[13].y + pts[17].y) / 5,
            };
            const handSize = Math.max(24, dist2(pts[0], pts[9]) * 1.45);
            const key = `${side}_${i}`;
            const prev = this.prevPalms.get(key);
            const safeDt = Math.max(0.008, dt);
            const vx = prev ? (palm.x - prev.x) / safeDt : 0;
            const vy = prev ? (palm.y - prev.y) / safeDt : 0;
            this.prevPalms.set(key, { x: palm.x, y: palm.y });

            const gesture = classifyHand(pts);
            result.hands.push({
              handedness: side,
              landmarks: pts,
              wrist: pts[0],
              palm,
              indexTip: pts[8],
              middleMcp: pts[9],
              pinkyTip: pts[20],
              thumbTip: pts[4],
              handSize,
              velocity: { x: vx, y: vy, speed: Math.hypot(vx, vy) },
              gesture,
            });
          });
        }
      } catch {}
    }

    // Pose & Face: run every frame in xray mode, or every 3rd frame otherwise for max FPS
    const needFullBody = activeMode === 'xray';
    this.poseFrameSkip++;
    if (this.poseLandmarker && (needFullBody || this.poseFrameSkip % 3 === 0)) {
      try {
        const pRes = this.poseLandmarker.detectForVideo(video, nowMs);
        if (pRes?.landmarks?.[0]) {
          this.cachedPose = pRes.landmarks[0].map((p) => {
            const m = mapCoverPoint(p.x, p.y, srcW, srcH, dstW, dstH, true);
            return { x: m.x, y: m.y, z: p.z, visibility: p.visibility ?? 1 };
          });
        } else {
          this.cachedPose = null;
        }
      } catch {}
    }

    if (this.faceLandmarker && (needFullBody || this.poseFrameSkip % 4 === 0)) {
      try {
        const fRes = this.faceLandmarker.detectForVideo(video, nowMs);
        if (fRes?.faceLandmarks?.[0]) {
          this.cachedFace = fRes.faceLandmarks[0].map((p) => {
            const m = mapCoverPoint(p.x, p.y, srcW, srcH, dstW, dstH, true);
            return { x: m.x, y: m.y, z: p.z };
          });
        } else {
          this.cachedFace = null;
        }
      } catch {}
    }

    result.pose = this.cachedPose;
    result.face = this.cachedFace;

    // Pick air-cursor when user points index finger (or lifts hand high near toolbar)
    const pointerHand =
      result.hands.find((h) => h.gesture.pointing) ||
      result.hands.find((h) => h.indexTip.y < 140 && h.gesture.extCount <= 2);
    if (pointerHand) {
      result.cursor = {
        x: pointerHand.indexTip.x,
        y: pointerHand.indexTip.y,
        active: true,
      };
    }

    this._lastResult = result;
    return result;
  }

  _detectDemo(w, h, nowMs, dt, activeMode) {
    const t = nowMs * 0.001;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const d = this.demo;

    const targetX = d.active ? d.px * w : cx + Math.cos(t * 1.1) * Math.min(w, h) * 0.19;
    const targetY = d.active ? d.py * h : cy + Math.sin(t * 1.5) * Math.min(w, h) * 0.06 + h * 0.04;

    const safeDt = Math.max(0.008, dt);
    d.vx = lerp(d.vx, (targetX - d.lastX * w) / safeDt, 0.35);
    d.vy = lerp(d.vy, (targetY - d.lastY * h) / safeDt, 0.35);
    d.lastX = targetX / w;
    d.lastY = targetY / h;

    // Mirror left hand around center for cinematic two-hand demos
    const rightX = targetX;
    const rightY = targetY;
    const leftX = cx - (targetX - cx) * (activeMode === 'xray' ? 0.65 : 0.92);
    const leftY = activeMode === 'xray' ? cy + h * 0.06 + Math.sin(t * 2) * 14 : targetY + Math.sin(t * 2.1) * 10;

    let gesture = 'open';
    if (activeMode === 'blast') gesture = d.down ? 'fist' : 'open';
    if (activeMode === 'punch') gesture = 'fist';
    if (activeMode === 'web') gesture = d.down || d.webBurst > 0 ? 'web' : 'open';
    if (activeMode === 'xray') gesture = d.down ? 'fist' : 'open';

    const hands = [
      createFakeHand(leftX, leftY, w, h, gesture === 'web' && !d.down ? 'open' : gesture, 'Left'),
      createFakeHand(rightX, rightY, w, h, gesture, 'Right'),
    ];
    hands[1].velocity = { x: d.vx, y: d.vy, speed: Math.hypot(d.vx, d.vy) };
    hands[0].velocity = { x: -d.vx * 0.5, y: d.vy * 0.5, speed: Math.hypot(d.vx * 0.5, d.vy * 0.5) };
    if (d.webBurst > 0) d.webBurst = Math.max(0, d.webBurst - dt);

    // Synthesize a centered pose skeleton for Demo X-Ray mode
    const headY = cy - h * 0.2;
    const shoulderY = cy - h * 0.04;
    const hipY = cy + h * 0.31;
    const sw = Math.min(w, h) * 0.19;
    const pose = new Array(33).fill(null).map(() => ({ x: cx, y: cy, z: 0, visibility: 0.95 }));
    pose[0] = { x: cx, y: headY, z: 0, visibility: 1 };
    pose[7] = { x: cx - sw * 0.34, y: headY + 4, z: 0, visibility: 1 };
    pose[8] = { x: cx + sw * 0.34, y: headY + 4, z: 0, visibility: 1 };
    pose[11] = { x: cx + sw, y: shoulderY, z: 0, visibility: 1 }; // viewer right
    pose[12] = { x: cx - sw, y: shoulderY, z: 0, visibility: 1 }; // viewer left
    pose[13] = { x: lerp(cx + sw, rightX, 0.52), y: lerp(shoulderY, rightY, 0.55) + 46, z: 0, visibility: 1 };
    pose[14] = { x: lerp(cx - sw, leftX, 0.52), y: lerp(shoulderY, leftY, 0.55) + 46, z: 0, visibility: 1 };
    pose[15] = { x: rightX, y: rightY, z: 0, visibility: 1 };
    pose[16] = { x: leftX, y: leftY, z: 0, visibility: 1 };
    pose[23] = { x: cx + sw * 0.65, y: hipY, z: 0, visibility: 1 };
    pose[24] = { x: cx - sw * 0.65, y: hipY, z: 0, visibility: 1 };

    return {
      hands,
      pose,
      face: null,
      cursor: null,
      nowMs,
      dt,
      isDemo: true,
    };
  }
}
