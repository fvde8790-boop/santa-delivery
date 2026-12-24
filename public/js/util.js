// 공용 유틸: 난수, 수학, 캔버스 텍스처
import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutQuad = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export function angleDiff(a, b) { // a-b 를 -PI..PI 로
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export function fmtTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60), r = s - m * 60;
  if (m > 0) return `${m}:${r < 10 ? '0' : ''}${r.toFixed(0).padStart(2, '0')}`;
  return r.toFixed(1);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,230,150,0.55)', size = 128) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, mid);
  grd.addColorStop(0.6, 'rgba(255,200,100,0.12)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function softDotTexture(size = 64) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.7, 'rgba(255,255,255,0.25)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function beamTexture(colorTop = 'rgba(255,190,60,0)', colorMid = 'rgba(255,170,50,0.42)', colorBot = 'rgba(255,150,40,0.72)') {
  const c = makeCanvas(32, 256), g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, colorTop);
  grd.addColorStop(0.35, colorMid);
  grd.addColorStop(0.92, colorBot);
  grd.addColorStop(1, 'rgba(255,180,70,0.0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 256);
  // 세로 줄무늬로 반짝임
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(0,0,0,${0.06 + Math.random() * 0.08})`;
    g.fillRect(Math.random() * 32, 0, 1 + Math.random() * 2, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function roundIconTexture(draw, size = 128, bg = 'rgba(46,204,113,0.95)', ring = '#ffffff') {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.beginPath(); g.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  g.fillStyle = bg; g.fill();
  g.lineWidth = size * 0.07; g.strokeStyle = ring; g.stroke();
  g.save(); g.translate(size / 2, size / 2);
  draw(g, size);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function checkTexture() {
  return roundIconTexture((g, s) => {
    g.strokeStyle = '#ffffff'; g.lineWidth = s * 0.11; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-s * 0.17, 0); g.lineTo(-s * 0.04, s * 0.13); g.lineTo(s * 0.19, -s * 0.13); g.stroke();
  }, 128, 'rgba(34,197,94,0.96)');
}

export function giftSpriteTexture(box = '#e63946', ribbon = '#ffd166') {
  return roundIconTexture((g, s) => {
    const w = s * 0.3, h = s * 0.26;
    g.fillStyle = box; g.fillRect(-w / 2, -h / 2 + s * 0.02, w, h);
    g.fillStyle = ribbon; g.fillRect(-s * 0.035, -h / 2 + s * 0.02, s * 0.07, h);
    g.fillRect(-w / 2, -s * 0.02, w, s * 0.07);
    g.beginPath(); g.ellipse(-s * 0.055, -h / 2 - s * 0.03, s * 0.06, s * 0.045, -0.5, 0, Math.PI * 2);
    g.ellipse(s * 0.055, -h / 2 - s * 0.03, s * 0.06, s * 0.045, 0.5, 0, Math.PI * 2); g.fill();
  }, 128, 'rgba(255,255,255,0.92)', '#ffd166');
}

export function starTexture(size = 128) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.2, 'rgba(255,255,255,0.9)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.25)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 달 표면 텍스처 (크레이터가 살짝 보이는 은은한 무늬)
export function moonTexture() {
  const size = 256, c = makeCanvas(size, size), g = c.getContext('2d');
  g.fillStyle = '#fff4cf'; g.fillRect(0, 0, size, size);
  const rnd = mulberry32(777);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * size, y = rnd() * size, r = 4 + rnd() * 18;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(214,196,150,0.55)');
    grd.addColorStop(1, 'rgba(214,196,150,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 눈밭 텍스처 (은은한 반짝임과 음영)
export function snowGroundTexture() {
  const size = 512, c = makeCanvas(size, size), g = c.getContext('2d');
  g.fillStyle = '#e8effa'; g.fillRect(0, 0, size, size);
  const rnd = mulberry32(4242);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * size, y = rnd() * size, r = 20 + rnd() * 70;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() > 0.5;
    grd.addColorStop(0, dark ? 'rgba(180,198,230,0.22)' : 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.5})`;
    g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  t.anisotropy = 4;
  return t;
}

// 작업실 나무 바닥/벽 텍스처
export function woodTexture(base = '#7a4a26', line = '#5b3317', planks = 8, size = 512) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const rnd = mulberry32(99);
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const shade = 0.82 + rnd() * 0.3;
    g.fillStyle = shadeColor(base, shade);
    g.fillRect(0, y, size, ph);
    g.strokeStyle = line; g.lineWidth = 2; g.globalAlpha = 0.8;
    g.beginPath(); g.moveTo(0, y); g.lineTo(size, y); g.stroke(); g.globalAlpha = 1;
    // 나무결
    for (let i = 0; i < 14; i++) {
      g.strokeStyle = 'rgba(60,30,10,0.12)'; g.lineWidth = 1 + rnd() * 1.5;
      const yy = y + 4 + rnd() * (ph - 8), x0 = rnd() * size * 0.6, len = size * (0.2 + rnd() * 0.5);
      g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + len * 0.3, yy + (rnd() - 0.5) * 6, x0 + len * 0.6, yy + (rnd() - 0.5) * 6, x0 + len, yy);
      g.stroke();
    }
    // 못 자국
    g.fillStyle = 'rgba(40,20,8,0.45)';
    g.beginPath(); g.arc(rnd() * size, y + 6, 2.2, 0, Math.PI * 2); g.arc(rnd() * size, y + ph - 6, 2.2, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function shadeColor(hex, mul) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * mul), 0, 255); gg = clamp(Math.round(gg * mul), 0, 255); b = clamp(Math.round(b * mul), 0, 255);
  return `rgb(${r},${gg},${b})`;
}

// ── v2: 포장지 패턴 6종 ──────────────────────────────────────────────────
export const PAPER_DEFS = [
  { name: '빨간 별무늬', base: '#d92b3a', accent: '#ffe9b0', kind: 'stars' },
  { name: '초록 줄무늬', base: '#249c6d', accent: '#f2f7ff', kind: 'stripes' },
  { name: '파란 물방울', base: '#3a86ff', accent: '#e2f2ff', kind: 'dots' },
  { name: '보라 눈송이', base: '#8e5be5', accent: '#f4eaff', kind: 'snow' },
  { name: '주황 체크', base: '#ef8a1f', accent: '#ffe6c2', kind: 'plaid' },
  { name: '분홍 하트', base: '#ea5aa6', accent: '#ffe3f0', kind: 'hearts' }
];

export function drawPattern(g, def, size) {
  g.clearRect(0, 0, size, size);
  g.fillStyle = def.base; g.fillRect(0, 0, size, size);
  g.fillStyle = def.accent; g.strokeStyle = def.accent;
  const s = size;
  if (def.kind === 'stars') {
    const pts = [[0.2, 0.22], [0.68, 0.18], [0.45, 0.55], [0.86, 0.62], [0.16, 0.78]];
    for (const [px, py] of pts) { starShape(g, px * s, py * s, s * 0.09, s * 0.042); }
  } else if (def.kind === 'stripes') {
    g.lineWidth = s * 0.085;
    for (let i = -s; i < s * 2; i += s * 0.26) { g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke(); }
  } else if (def.kind === 'dots') {
    for (let ix = 0; ix < 4; ix++) for (let iy = 0; iy < 4; iy++) {
      const x = (ix + (iy % 2 ? 0.75 : 0.25)) * s / 4, y = (iy + 0.5) * s / 4;
      g.beginPath(); g.arc(x, y, s * 0.07, 0, Math.PI * 2); g.fill();
    }
  } else if (def.kind === 'snow') {
    const pts = [[0.25, 0.25], [0.75, 0.22], [0.5, 0.6], [0.16, 0.76], [0.84, 0.78]];
    for (const [px, py] of pts) snowFlakeShape(g, px * s, py * s, s * 0.1);
  } else if (def.kind === 'plaid') {
    g.globalAlpha = 0.45;
    for (let i = 0; i < s; i += s * 0.5) { g.fillRect(i, 0, s * 0.16, s); g.fillRect(0, i, s, s * 0.16); }
    g.globalAlpha = 0.85; g.lineWidth = s * 0.025;
    for (let i = s * 0.25; i < s; i += s * 0.5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
    g.globalAlpha = 1;
  } else if (def.kind === 'hearts') {
    const pts = [[0.24, 0.26], [0.72, 0.2], [0.48, 0.62], [0.84, 0.74], [0.16, 0.76]];
    for (const [px, py] of pts) heartShape(g, px * s, py * s, s * 0.085);
  }
}
function starShape(g, cx, cy, r, r2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.fill();
}
function snowFlakeShape(g, cx, cy, r) {
  g.save(); g.translate(cx, cy); g.lineWidth = Math.max(1, r * 0.16); g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.32, -r * 0.8); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.32, -r * 0.8); g.stroke(); }
  g.restore();
}
function heartShape(g, cx, cy, r) {
  g.beginPath(); g.moveTo(cx, cy + r * 0.9);
  g.bezierCurveTo(cx - r * 1.5, cy - r * 0.2, cx - r * 0.55, cy - r * 1.15, cx, cy - r * 0.35);
  g.bezierCurveTo(cx + r * 0.55, cy - r * 1.15, cx + r * 1.5, cy - r * 0.2, cx, cy + r * 0.9);
  g.closePath(); g.fill();
}
const _paperTexCache = {};
export function paperTexture(paperIdx, size = 256) {
  if (_paperTexCache[paperIdx]) return _paperTexCache[paperIdx];
  const def = PAPER_DEFS[paperIdx % PAPER_DEFS.length];
  const c = makeCanvas(size, size), g = c.getContext('2d');
  drawPattern(g, def, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  _paperTexCache[paperIdx] = t;
  return t;
}

// v3: 드래그 안내용 반짝이는 화살표(갈매기표) 타일 텍스처 — +X 방향
const _chevronCache = {};
export function chevronTexture(count = 2, size = 128) {
  const key = count + '_' + size;
  if (_chevronCache[key]) return _chevronCache[key];
  const c = makeCanvas(size, size), g = c.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const step = size / count;
  for (let i = 0; i < count; i++) {
    const cx = i * step + step * 0.42;
    const chevron = (lw, col) => {
      g.strokeStyle = col; g.lineWidth = lw; g.shadowBlur = 0;
      g.beginPath(); g.moveTo(cx - step * 0.2, size * 0.2); g.lineTo(cx + step * 0.12, size * 0.5); g.lineTo(cx - step * 0.2, size * 0.8); g.stroke();
    };
    chevron(step * 0.3, 'rgba(60,24,0,0.95)');
    chevron(step * 0.2, '#ffb703');
    g.shadowColor = 'rgba(255,210,90,0.95)'; g.shadowBlur = size * 0.05;
    chevron(step * 0.08, '#fff6cf');
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  _chevronCache[key] = t;
  return t;
}

// v3: 부드러운 연기/눈 뭉치 스프라이트 텍스처 (일반 블렌딩)
export function puffTexture(size = 64) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ZZz 글자 스프라이트 (자고 있는 아이)
export function zzzTexture() {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.strokeStyle = 'rgba(120,160,255,0.55)'; g.strokeText('Z', 64, 68);
  g.fillStyle = '#eaf2ff'; g.fillText('Z', 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 창밖 밤하늘(작업실 창문용)
export function nightWindowTexture() {
  const w = 256, h = 256, c = makeCanvas(w, h), g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#0a1640'); grd.addColorStop(0.7, '#1b2c66'); grd.addColorStop(1, '#39467e');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const rnd = mulberry32(12);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.7, 0.6 + rnd() * 1.3, 0, Math.PI * 2); g.fill(); }
  // 달
  g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(w * 0.72, h * 0.22, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,244,207,0.25)'; g.beginPath(); g.arc(w * 0.72, h * 0.22, 34, 0, Math.PI * 2); g.fill();
  // 눈 덮인 마을 실루엣
  g.fillStyle = '#dbe6f7';
  for (let i = 0; i < 7; i++) { const x = i * 40 - 8, ww = 34 + rnd() * 14, hh = 26 + rnd() * 26; g.fillRect(x, h * 0.86 - hh, ww, hh + 20); g.beginPath(); g.moveTo(x - 4, h * 0.86 - hh); g.lineTo(x + ww / 2, h * 0.86 - hh - 18); g.lineTo(x + ww + 4, h * 0.86 - hh); g.fill(); g.fillStyle = 'rgba(255,200,90,0.9)'; g.fillRect(x + ww * 0.35, h * 0.86 - hh * 0.65, 7, 8); g.fillStyle = '#dbe6f7'; }
  g.fillStyle = '#eef4ff'; g.fillRect(0, h * 0.88, w, h * 0.12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
