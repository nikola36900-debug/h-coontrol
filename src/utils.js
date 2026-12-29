export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
};
export const rand = (min, max) => min + Math.random() * (max - min);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function mapCoverPoint(nx, ny, srcW, srcH, dstW, dstH, mirror = true) {
  const xNorm = mirror ? 1 - nx : nx;
  const srcAspect = srcW / srcH;
  const dstAspect = dstW / dstH;
  let drawW = dstW;
  let drawH = dstH;
  let offsetX = 0;
  let offsetY = 0;

  if (dstAspect > srcAspect) {
    drawW = dstW;
    drawH = dstW / srcAspect;
    offsetY = (dstH - drawH) * 0.5;
  } else {
    drawH = dstH;
    drawW = dstH * srcAspect;
    offsetX = (dstW - drawW) * 0.5;
  }

  return {
    x: offsetX + xNorm * drawW,
    y: offsetY + ny * drawH,
    scale: drawW / srcW,
    drawW,
    drawH,
    offsetX,
    offsetY,
  };
}

export function drawCoverVideo(ctx, video, dstW, dstH, mirror = true, filter = 'none') {
  const srcW = video.videoWidth || dstW;
  const srcH = video.videoHeight || dstH;
  const srcAspect = srcW / srcH;
  const dstAspect = dstW / dstH;

  let drawW = dstW;
  let drawH = dstH;
  let offsetX = 0;
  let offsetY = 0;

  if (dstAspect > srcAspect) {
    drawW = dstW;
    drawH = dstW / srcAspect;
    offsetY = (dstH - drawH) * 0.5;
  } else {
    drawH = dstH;
    drawW = dstH * srcAspect;
    offsetX = (dstW - drawW) * 0.5;
  }

  ctx.save();
  if (filter && filter !== 'none') {
    ctx.filter = filter;
  }
  if (mirror) {
    ctx.translate(dstW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

export function drawRadialGlow(ctx, x, y, r, innerColor, midColor = null, outerColor = 'rgba(0,0,0,0)') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, innerColor);
  if (midColor) g.addColorStop(0.42, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// MediaPipe 21-landmark hand bone connections
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // index
  [0, 9], [9, 10], [10, 11], [11, 12],  // middle
  [0, 13], [13, 14], [14, 15], [15, 16],// ring
  [0, 17], [17, 18], [18, 19], [19, 20],// pinky
  [5, 9], [9, 13], [13, 17],            // knuckles arch
];

export const CAMERA_FILTERS = [
  {
    id: 'raw',
    label: 'RAW',
    name: 'Natural',
    css: 'contrast(1.04) saturate(1.05)',
    xrayCss: 'grayscale(1) contrast(1.26) brightness(0.42)',
    swatch: '#d4d4d8',
    demoTint: null,
  },
  {
    id: 'bw',
    label: 'B&W',
    name: 'Black & White',
    css: 'grayscale(1) contrast(1.2) brightness(0.98)',
    xrayCss: 'grayscale(1) contrast(1.4) brightness(0.4)',
    swatch: '#ffffff',
    demoTint: null,
  },
  {
    id: 'noir',
    label: 'NOIR',
    name: 'High-Contrast Noir',
    css: 'grayscale(1) contrast(1.75) brightness(0.84)',
    xrayCss: 'grayscale(1) contrast(1.9) brightness(0.34)',
    swatch: '#52525b',
    demoTint: 'rgba(0, 0, 0, 0.22)',
  },
  {
    id: 'cyan',
    label: 'CYAN',
    name: 'Cyber Cyan',
    css: 'grayscale(0.55) sepia(0.48) hue-rotate(152deg) saturate(2.3) contrast(1.18) brightness(0.92)',
    xrayCss: 'grayscale(0.6) sepia(0.55) hue-rotate(152deg) saturate(2.4) contrast(1.3) brightness(0.44)',
    swatch: '#38bdf8',
    demoTint: 'rgba(14, 165, 233, 0.14)',
  },
  {
    id: 'matrix',
    label: 'NVG',
    name: 'Night Vision Green',
    css: 'grayscale(0.7) sepia(0.65) hue-rotate(78deg) saturate(2.5) contrast(1.22) brightness(0.9)',
    xrayCss: 'grayscale(0.6) sepia(0.7) hue-rotate(78deg) saturate(2.6) contrast(1.35) brightness(0.44)',
    swatch: '#4ade80',
    demoTint: 'rgba(34, 197, 94, 0.13)',
  },
  {
    id: 'sepia',
    label: 'WARM',
    name: 'Vintage Amber Film',
    css: 'sepia(0.88) saturate(1.35) contrast(1.15) brightness(0.94)',
    xrayCss: 'sepia(0.92) saturate(1.5) contrast(1.28) brightness(0.45)',
    swatch: '#f59e0b',
    demoTint: 'rgba(245, 158, 11, 0.12)',
  },
];

export const MODE_META = [
  {
    id: 'off',
    label: 'Off',
    action: 'select an effect',
    hint: 'Point at any icon on the top bar with your index finger to switch modes',
  },
  {
    id: 'fire',
    label: 'Fire',
    action: 'open your palm',
    hint: 'Open one or both palms to ignite fire · point at the top bar to switch',
  },
  {
    id: 'bluefire',
    label: 'Blue Fire',
    action: 'open your palm',
    hint: 'High-temperature cobalt flames tracked to both hands · trace the bar to switch',
  },
  {
    id: 'punch',
    label: 'Punch',
    action: 'clench your fist',
    hint: 'Start the 10s challenge and punch fast to shatter the screen · demo: click fast',
  },
  {
    id: 'lightning',
    label: 'Lightning',
    action: 'raise your hands',
    hint: 'Raise both hands to arc lightning between your palms · demo: drag to bridge arcs',
  },
  {
    id: 'blast',
    label: 'Blast',
    action: 'hold, charge, release',
    hint: 'Make fists to charge, bring them together, then open palms to release · demo: hold & release',
  },
  {
    id: 'web',
    label: 'Web',
    action: 'two fingers out',
    hint: 'Make a web-shooter sign (index + pinky) or point up to shoot webs · Clear wipes them',
  },
  {
    id: 'runes',
    label: 'Runes',
    action: 'open your hand',
    hint: 'Open one or both palms to conjure spinning sacred geometry shields',
  },
  {
    id: 'xray',
    label: 'Full body',
    displayLabel: 'Full body X-ray',
    action: 'take your heart out',
    hint: 'Reach into your chest and close your hand to pull out your burning heart',
  },
];
