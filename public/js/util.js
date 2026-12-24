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
  // v4: 눈 결정 반짝임 (작은 별 모양 글리터 + 푸른 그림자)
  for (let i = 0; i < 240; i++) {
    const x = rnd() * size, y = rnd() * size, r = 1.2 + rnd() * 2.6;
    g.fillStyle = rnd() > 0.35 ? 'rgba(255,255,255,0.95)' : 'rgba(190,215,255,0.8)';
    g.beginPath(); starShape(g, x, y, r, r * 0.32);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
    g.fillStyle = 'rgba(190,215,255,0.5)'; g.fillRect(x - 0.5, y - 0.5, 1, 1);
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
  // v4: 포장지 종이 질감 — 미세한 결·섬유·접힘 하이라이트
  const prnd = mulberry32(1000 + paperIdx * 77);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = prnd() > 0.5 ? `rgba(255,255,255,${0.03 + prnd() * 0.06})` : `rgba(0,0,0,${0.02 + prnd() * 0.05})`;
    g.fillRect(prnd() * size, prnd() * size, 1 + prnd() * 2.2, 1 + prnd() * 1.2);
  }
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(255,255,255,${0.05 + prnd() * 0.05})`; g.lineWidth = 0.8;
    const y = prnd() * size; g.beginPath(); g.moveTo(0, y); g.lineTo(size, y + (prnd() - 0.5) * 6); g.stroke();
  }
  const sheen = g.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)'); sheen.addColorStop(0.35, 'rgba(255,255,255,0)'); sheen.addColorStop(0.7, 'rgba(0,0,0,0.06)'); sheen.addColorStop(1, 'rgba(255,255,255,0.06)');
  g.fillStyle = sheen; g.fillRect(0, 0, size, size);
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

// ═══════════════════════════════════════════════════════════════════════════
// v4: 프로시저럴 캔버스 텍스처 — 벽지·벽돌·나뭇결·직물·러그·아스팔트·창문·그림
// ═══════════════════════════════════════════════════════════════════════════
const _wallTexCache = {};
export function wallTexture(def, size = 512) {
  const key = JSON.stringify(def) + '_' + size;
  if (_wallTexCache[key]) return _wallTexCache[key];
  const { base = '#efd9c2', accent = '#ffffff', kind = 'plain' } = def || {};
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const rnd = mulberry32(kind.length * 131 + base.charCodeAt(1) * 17 + accent.charCodeAt(1) * 7);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const s = size;
  if (kind === 'logs') {
    // 통나무 벽: 가로 통나무 + 둥근 음영 + 옹이
    const rows = 7, rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const grd = g.createLinearGradient(0, y, 0, y + rh);
      const m = 0.86 + rnd() * 0.26;
      grd.addColorStop(0, shadeColor(base, m * 0.72)); grd.addColorStop(0.35, shadeColor(base, m * 1.08)); grd.addColorStop(0.75, shadeColor(base, m)); grd.addColorStop(1, shadeColor(base, m * 0.62));
      g.fillStyle = grd; g.fillRect(0, y, s, rh);
      g.fillStyle = 'rgba(40,22,8,0.35)'; g.fillRect(0, y, s, 2.5);
      g.fillStyle = 'rgba(255,230,190,0.12)'; g.fillRect(0, y + rh * 0.3, s, 3);
      for (let i = 0; i < 8; i++) { // 나뭇결
        g.strokeStyle = 'rgba(60,30,10,0.12)'; g.lineWidth = 1 + rnd() * 1.5;
        const yy = y + rh * (0.18 + rnd() * 0.64); g.beginPath(); g.moveTo(0, yy);
        for (let x = 0; x <= s; x += 32) g.lineTo(x, yy + Math.sin(x * 0.02 + r) * 2.5 + (rnd() - 0.5) * 2); g.stroke();
      }
      if (rnd() < 0.8) { const kx = rnd() * s, ky = y + rh * (0.3 + rnd() * 0.4); g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, 9 + rnd() * 8, 5 + rnd() * 3, 0, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(60,30,10,0.25)'; g.fill(); }
    }
  } else if (kind === 'stars') {
    // 파스텔 벽지: 작은 별·반짝이·하트
    g.fillStyle = accent;
    const cols = 6;
    for (let ix = 0; ix < cols; ix++) for (let iy = 0; iy < cols; iy++) {
      const x = (ix + (iy % 2 ? 0.55 : 0.15)) * s / cols, y = (iy + 0.5) * s / cols;
      const v = rnd();
      if (v < 0.55) { g.globalAlpha = 0.85; starShape(g, x + 10, y + 6, s * 0.032, s * 0.014); }
      else if (v < 0.8) { g.globalAlpha = 0.7; g.beginPath(); g.arc(x + 14, y - 8, s * 0.011, 0, Math.PI * 2); g.fill(); }
      else { g.globalAlpha = 0.55; g.beginPath(); g.ellipse(x + 8, y + 10, s * 0.02, s * 0.011, 0, 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
  } else if (kind === 'space') {
    // 우주 벽: 네이비 밤하늘 + 별 + 행성 + 은하수
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, '#141a4a'); grd.addColorStop(0.55, base); grd.addColorStop(1, '#232b66');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * s, y = rnd() * s, r = 0.5 + rnd() * 1.8;
      g.fillStyle = `rgba(${210 + rnd() * 45},${220 + rnd() * 35},255,${0.5 + rnd() * 0.5})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 14; i++) { // 반짝이는 네모 별
      const x = rnd() * s, y = rnd() * s, r = s * (0.012 + rnd() * 0.018);
      g.fillStyle = accent; g.globalAlpha = 0.9; starShape(g, x, y, r, r * 0.28); g.globalAlpha = 1;
    }
    // 행성들
    const planets = [[0.2, 0.25, 46, '#ff9f6c', '#ffd166'], [0.74, 0.62, 34, '#7bdff2', '#c9a7f0'], [0.52, 0.14, 22, '#c9a7f0', '#ffffff'], [0.3, 0.82, 28, '#ffd166', '#ff9f6c']];
    for (const [px, py, pr, c1, c2] of planets) {
      const x = px * s, y = py * s;
      const pg = g.createRadialGradient(x - pr * 0.3, y - pr * 0.3, pr * 0.1, x, y, pr);
      pg.addColorStop(0, c2); pg.addColorStop(1, c1);
      g.fillStyle = pg; g.beginPath(); g.arc(x, y, pr, 0, Math.PI * 2); g.fill();
      g.strokeStyle = c2; g.lineWidth = 4; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(x, y, pr * 1.6, pr * 0.4, -0.35, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
    }
    // 은하수 소용돌이
    g.globalAlpha = 0.12; g.fillStyle = '#9bb8ff';
    g.beginPath(); g.ellipse(s * 0.6, s * 0.3, s * 0.5, s * 0.16, 0.6, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  } else if (kind === 'stripes') {
    // 세로 줄무늬 벽지 (은은한 톤 차)
    const n = 10, w = s / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? accent : base; g.globalAlpha = i % 2 ? 0.55 : 1; g.fillRect(i * w, 0, w, s); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < n; i += 2) g.fillRect(i * w + w * 0.48, 0, 1.5, s);
  } else if (kind === 'brick') {
    // 붉은 벽돌 (엇갈린 줄눈 + 벽돌마다 다른 톤)
    const rows = 9, bh = s / rows, bw = s / 4.5;
    g.fillStyle = '#d9cfc2'; g.fillRect(0, 0, s, s);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw * 0.5;
      for (let i = -1; i < 5; i++) {
        const x = i * bw + off, y = r * bh;
        const m = 0.78 + rnd() * 0.42;
        g.fillStyle = shadeColor(base, m);
        g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
        const grd = g.createLinearGradient(x, y, x, y + bh);
        grd.addColorStop(0, 'rgba(255,220,200,0.16)'); grd.addColorStop(0.5, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.22)');
        g.fillStyle = grd; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
        if (rnd() < 0.3) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x + 6 + rnd() * bw * 0.4, y + 6 + rnd() * bh * 0.4, bw * 0.25, bh * 0.3); }
      }
    }
  } else if (kind === 'leaf') {
    // 세이지 벽지 + 잎사귀 패턴
    g.strokeStyle = accent; g.fillStyle = accent;
    for (let i = 0; i < 26; i++) {
      const x = rnd() * s, y = rnd() * s, a = rnd() * 6.28, L = s * (0.06 + rnd() * 0.05);
      g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = 0.55;
      g.beginPath(); g.ellipse(0, 0, L, L * 0.36, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.9; g.strokeStyle = shadeColor(accent, 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
  } else if (kind === 'diamond') {
    // 다이아몬드 격자 벽지
    g.strokeStyle = accent; g.lineWidth = 2; g.globalAlpha = 0.6;
    const step = s / 8;
    for (let i = -8; i < 16; i++) {
      g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step + s, s); g.stroke();
      g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step - s, s); g.stroke();
    }
    g.globalAlpha = 0.8; g.fillStyle = accent;
    for (let ix = 0; ix < 8; ix++) for (let iy = 0; iy < 8; iy++) { const x = ix * step + (iy % 2 ? step / 2 : 0), y = iy * step; g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
  } else {
    // 플레인: 미세한 회벽 질감
    for (let i = 0; i < 700; i++) {
      g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.02 + rnd() * 0.05})` : `rgba(0,0,0,${0.01 + rnd() * 0.04})`;
      g.beginPath(); g.arc(rnd() * s, rnd() * s, 1 + rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  _wallTexCache[key] = t;
  return t;
}

// 직물(니트·퀼트·체크·무늬 잠옷/이불) 텍스처
const _fabricTexCache = {};
export function fabricTexture(def, size = 256) {
  const key = JSON.stringify(def) + '_' + size;
  if (_fabricTexCache[key]) return _fabricTexCache[key];
  const { base = '#5b8def', accent = '#ffe9a8', kind = 'knit' } = def || {};
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const rnd = mulberry32(base.charCodeAt(1) * 37 + kind.length * 53);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const s = size;
  if (kind === 'knit') {
    // 굵은 니트 세로 코 + 가로 줄
    const cols = 12, cw = s / cols;
    for (let i = 0; i < cols; i++) {
      const grd = g.createLinearGradient(i * cw, 0, (i + 1) * cw, 0);
      grd.addColorStop(0, 'rgba(0,0,0,0.22)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.2)'); grd.addColorStop(1, 'rgba(0,0,0,0.22)');
      g.fillStyle = grd; g.fillRect(i * cw, 0, cw, s);
    }
    for (let y = 0; y < s; y += 16) {
      g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + 4); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y + 6); g.lineTo(s, y + 10); g.stroke();
    }
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.04 + rnd() * 0.05})`; g.fillRect(rnd() * s, rnd() * s, 2, 3); }
  } else if (kind === 'quilt') {
    // 퀼트: 다이아몬드 박음질 + 솜털 볼륨
    const step = s / 5;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const x = i * step + step / 2, y = j * step + step / 2;
      const grd = g.createRadialGradient(x, y, 2, x, y, step * 0.7);
      grd.addColorStop(0, 'rgba(255,255,255,0.16)'); grd.addColorStop(1, 'rgba(0,0,0,0.14)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, step * 0.62, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 2; g.setLineDash([5, 4]);
    for (let i = -5; i < 10; i++) { g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step + s, s); g.stroke(); g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step - s, s); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = accent;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = i * step + (j % 2 ? step : 0), y = j * step; g.beginPath(); g.arc(x % s, y, 4, 0, Math.PI * 2); g.fill(); }
  } else if (kind === 'plaid') {
    g.globalAlpha = 0.5; g.fillStyle = accent;
    for (let i = 0; i < s; i += s * 0.33) { g.fillRect(i, 0, s * 0.11, s); g.fillRect(0, i, s, s * 0.11); }
    g.globalAlpha = 0.85; g.strokeStyle = accent; g.lineWidth = 2;
    for (let i = s * 0.165; i < s; i += s * 0.33) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
    g.globalAlpha = 1;
  } else if (kind === 'stars') {
    g.fillStyle = accent;
    for (let ix = 0; ix < 5; ix++) for (let iy = 0; iy < 5; iy++) { const x = (ix + (iy % 2 ? 0.7 : 0.25)) * s / 5, y = (iy + 0.5) * s / 5; starShape(g, x, y, s * 0.055, s * 0.024); }
  } else if (kind === 'dots') {
    g.fillStyle = accent;
    for (let ix = 0; ix < 6; ix++) for (let iy = 0; iy < 6; iy++) { const x = (ix + (iy % 2 ? 0.7 : 0.2)) * s / 6, y = (iy + 0.5) * s / 6; g.beginPath(); g.arc(x, y, s * 0.04, 0, Math.PI * 2); g.fill(); }
  } else if (kind === 'stripes') {
    g.fillStyle = accent; g.globalAlpha = 0.75;
    for (let i = 0; i < s; i += s / 6) g.fillRect(0, i, s, s / 12);
    g.globalAlpha = 1;
  }
  // 공통 직물 노이즈
  for (let i = 0; i < 500; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)'; g.fillRect(rnd() * s, rnd() * s, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  _fabricTexCache[key] = t;
  return t;
}

// 천 소파 직조 텍스처 (베틀 결)
export function sofaFabricTexture(color = '#2f6b4f', size = 256) {
  return fabricWeave(color, size);
}
const _weaveCache = {};
function fabricWeave(color, size) {
  if (_weaveCache[color]) return _weaveCache[color];
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const rnd = mulberry32(77 + color.charCodeAt(1) * 13);
  g.fillStyle = color; g.fillRect(0, 0, size, size);
  const n = 16, st = size / n;
  for (let ix = 0; ix < n; ix++) for (let iy = 0; iy < n; iy++) {
    const on = (ix + iy) % 2 === 0;
    g.fillStyle = on ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.16)';
    g.fillRect(ix * st + 1, iy * st + 1, st - 2, st - 2);
    g.fillStyle = on ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.1)';
    g.fillRect(ix * st + st * 0.2, iy * st + st * 0.2, st * 0.6, st * 0.12);
  }
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * size, rnd() * size, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  _weaveCache[color] = t;
  return t;
}

// 러그 패턴 텍스처 (원형·사각·타원 공용 — 모양은 지오메트리가 결정)
const _rugTexCache = {};
export function rugTexture(def, size = 512) {
  const key = JSON.stringify(def) + '_' + size;
  if (_rugTexCache[key]) return _rugTexCache[key];
  const { cols = ['#a51c2b', '#f3e2c7', '#2e6b4f'], pattern = 'check' } = def || {};
  const [c1, c2, c3] = cols;
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const s = size, cx = s / 2, cy = s / 2;
  const rnd = mulberry32(pattern.length * 29 + c1.length * 7);
  g.fillStyle = c1; g.fillRect(0, 0, s, s);
  if (pattern === 'check') {
    g.fillStyle = c2; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) g.fillRect(i * s / 8, j * s / 8, s / 8, s / 8);
    g.globalAlpha = 0.5; g.fillStyle = c3; for (let i = 0; i < 8; i += 2) { g.fillRect(i * s / 8 + s / 32, 0, s / 16, s); g.fillRect(0, i * s / 8 + s / 32, s, s / 16); } g.globalAlpha = 1;
  } else if (pattern === 'stripe') {
    for (let i = 0; i < 16; i++) { g.fillStyle = [c1, c2, c1, c3][i % 4]; g.fillRect(0, i * s / 16, s, s / 16); }
    g.fillStyle = c2; g.fillRect(0, s * 0.44, s, s * 0.12);
  } else if (pattern === 'medallion') {
    const grd = g.createRadialGradient(cx, cy, 10, cx, cy, s * 0.5);
    grd.addColorStop(0, c2); grd.addColorStop(0.28, c1); grd.addColorStop(0.42, c3); grd.addColorStop(0.55, c1); grd.addColorStop(0.68, c2); grd.addColorStop(0.8, c1); grd.addColorStop(0.92, c3); grd.addColorStop(1, c1);
    g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, s * 0.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c2; g.lineWidth = 6; g.setLineDash([14, 10]); g.beginPath(); g.arc(cx, cy, s * 0.36, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; g.fillStyle = i % 2 ? c2 : c3; g.beginPath(); g.arc(cx + Math.cos(a) * s * 0.43, cy + Math.sin(a) * s * 0.43, 7, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = c3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; starShape(g, cx + Math.cos(a) * s * 0.24, cy + Math.sin(a) * s * 0.24, 14, 6); }
    g.fillStyle = c2; starShape(g, cx, cy, 30, 12);
  } else if (pattern === 'geo') {
    // 모던 삼각·선 지오메트리
    g.strokeStyle = c2; g.lineWidth = 5; g.fillStyle = c3; g.globalAlpha = 0.85;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(i * 1.05) * s * 0.46, cy + Math.sin(i * 1.05) * s * 0.46); g.closePath(); g.globalAlpha = 0.12 + (i % 2) * 0.2; g.fill(); }
    g.globalAlpha = 0.9; for (let r = 0.12; r < 0.5; r += 0.09) { g.beginPath(); g.arc(cx, cy, r * s, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = c2; g.fillRect(0, 0, s, s * 0.05); g.fillRect(0, s * 0.95, s, s * 0.05);
  } else if (pattern === 'star') {
    // 밤하늘 러그: 남색 바탕 + 별·달
    g.fillStyle = '#1b2a6b'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(220,230,255,${0.4 + rnd() * 0.6})`; g.beginPath(); g.arc(rnd() * s, rnd() * s, 1 + rnd() * 2.4, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = c2; for (let i = 0; i < 7; i++) { const x = rnd() * s, y = rnd() * s; starShape(g, x, y, 16 + rnd() * 12, 6 + rnd() * 4); }
    g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(s * 0.72, s * 0.26, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b2a6b'; g.beginPath(); g.arc(s * 0.78, s * 0.22, 36, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#7bdff2'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, s * 0.47, 0, Math.PI * 2); g.stroke();
  } else if (pattern === 'jute') {
    // 천연 황마 원형 짜임
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    for (let r = 20; r < s * 0.5; r += 14) {
      g.strokeStyle = r % 28 === 0 ? `rgba(0,0,0,0.14)` : `rgba(255,255,255,0.18)`; g.lineWidth = 6;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    g.strokeStyle = c2; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, s * 0.47, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = c3; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, s * 0.42, 0, Math.PI * 2); g.stroke();
  }
  // 직조 노이즈
  for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(rnd() * s, rnd() * s, 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _rugTexCache[key] = t;
  return t;
}

// 접지 쉐도우(부드러운 타원 그림자 원반) 텍스처
let _contactShadowTex = null;
export function contactShadowTexture(size = 128) {
  if (_contactShadowTex) return _contactShadowTex;
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(0,0,0,0.72)'); grd.addColorStop(0.45, 'rgba(0,0,0,0.42)'); grd.addColorStop(0.8, 'rgba(0,0,0,0.1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  _contactShadowTex = t;
  return t;
}

// 도로 아스팔트 질감 (자갈·아스팔트 결)
let _asphaltTex = null;
export function asphaltTexture(size = 512) {
  if (_asphaltTex) return _asphaltTex;
  const c = makeCanvas(size, size), g = c.getContext('2d');
  const rnd = mulberry32(3030);
  g.fillStyle = '#252d49'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 28; i++) {
    const x = rnd() * size, y = rnd() * size, r = 30 + rnd() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.16)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 5200; i++) {
    const v = rnd();
    g.fillStyle = v > 0.55 ? `rgba(170,190,230,${0.05 + rnd() * 0.14})` : `rgba(0,0,0,${0.08 + rnd() * 0.2})`;
    g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
  }
  // 흰 눈 가루가 살짝 얹힌 결
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(225,235,255,${0.06 + rnd() * 0.1})`; g.beginPath(); g.arc(rnd() * size, rnd() * size, 1 + rnd() * 2.5, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  _asphaltTex = t;
  return t;
}

// 불 켜진 창문 + 커튼 실루엣 텍스처 (도시 건물 창문용 발광 맵)
const _winTexCache = {};
export function litWindowTexture(curtain = '#c0392b', warm = '#ffd27a') {
  const key = curtain + warm;
  if (_winTexCache[key]) return _winTexCache[key];
  const w = 128, h = 160, c = makeCanvas(w, h), g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#fff3cf'); grd.addColorStop(0.5, warm); grd.addColorStop(1, '#ff9f4a');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  // 방 안 가구/램프 실루엣
  g.fillStyle = 'rgba(120,60,20,0.35)'; g.fillRect(w * 0.58, h * 0.55, w * 0.22, h * 0.4);
  const rg = g.createRadialGradient(w * 0.5, h * 0.28, 2, w * 0.5, h * 0.28, w * 0.36);
  rg.addColorStop(0, 'rgba(255,255,240,0.85)'); rg.addColorStop(1, 'rgba(255,255,240,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(w * 0.5, h * 0.28, w * 0.36, 0, Math.PI * 2); g.fill();
  // 커튼 (양옆 주름 + 가운데 살짝)
  const cg = g.createLinearGradient(0, 0, w, 0);
  cg.addColorStop(0, curtain); cg.addColorStop(0.22, curtain); cg.addColorStop(0.26, 'rgba(0,0,0,0)'); cg.addColorStop(0.84, 'rgba(0,0,0,0)'); cg.addColorStop(0.88, curtain); cg.addColorStop(1, curtain);
  g.fillStyle = cg; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.4; g.fillStyle = '#000';
  for (let i = 0; i < 5; i++) { g.fillRect(2 + i * 5, 0, 2, h); g.fillRect(w - 25 + i * 5, 0, 2, h); }
  g.globalAlpha = 1;
  // 커튼 윗단(발코니 천)
  g.fillStyle = curtain; g.fillRect(0, 0, w, h * 0.07);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _winTexCache[key] = t;
  return t;
}

// 벽면 그림/가족사진 액자 텍스처
export function artPictureTexture(kind = 'rocket', seed = 1) {
  const key = kind + '_' + seed;
  if (_artPicCache[key]) return _artPicCache[key];
  const w = 128, h = 160, c = makeCanvas(w, h), g = c.getContext('2d');
  const rnd = mulberry32(seed * 97 + kind.length * 13);
  const bg = { rocket: ['#1b2a6b', '#3a86ff'], planet: ['#1b2a6b', '#c77dff'], mountain: ['#cfe8ff', '#8ecae6'], moon: ['#1b2a6b', '#ffd166'], flower: ['#fff0f5', '#ff8fab'], family: ['#fff3e0', '#ffd166'], tree: ['#e9f5ec', '#2aa876'], star: ['#232b66', '#ffd166'], snow: ['#e8f4ff', '#8ecae6'], bear: ['#fff6e8', '#b98354'], train: ['#e8f7ff', '#e63946'] }[kind] || ['#fdf6e3', '#ffd166'];
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, bg[0]); grd.addColorStop(1, bg[1]);
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff9e8'; g.beginPath(); g.arc(w * 0.5, h * 0.36, 26, 0, Math.PI * 2); g.fill();
  if (kind === 'rocket' || kind === 'space') {
    for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.7, 1 + rnd() * 1.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ff5a4f'; g.beginPath(); g.moveTo(w * 0.5, h * 0.18); g.lineTo(w * 0.6, h * 0.42); g.lineTo(w * 0.4, h * 0.42); g.closePath(); g.fill();
    g.fillStyle = '#f7f7fb'; g.beginPath(); g.moveTo(w * 0.5, h * 0.16); g.lineTo(w * 0.62, h * 0.62); g.lineTo(w * 0.5, h * 0.72); g.lineTo(w * 0.38, h * 0.62); g.closePath(); g.fill();
    g.fillStyle = '#5ad1ff'; g.beginPath(); g.arc(w * 0.5, h * 0.4, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(w * 0.42, h * 0.72); g.lineTo(w * 0.5, h * 0.92); g.lineTo(w * 0.58, h * 0.72); g.closePath(); g.fill();
  } else if (kind === 'planet') {
    for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ff9f6c'; g.beginPath(); g.arc(w * 0.5, h * 0.42, 34, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffe066'; g.lineWidth = 6; g.beginPath(); g.ellipse(w * 0.5, h * 0.42, 52, 14, -0.35, 0, Math.PI * 2); g.stroke();
  } else if (kind === 'mountain') {
    g.fillStyle = '#6fa8ff'; g.beginPath(); g.moveTo(-10, h); g.lineTo(w * 0.32, h * 0.3); g.lineTo(w * 0.66, h); g.closePath(); g.fill();
    g.fillStyle = '#3a5fcd'; g.beginPath(); g.moveTo(w * 0.34, h); g.lineTo(w * 0.72, h * 0.24); g.lineTo(w + 10, h); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.72, h * 0.24); g.lineTo(w * 0.62, h * 0.42); g.lineTo(w * 0.72, h * 0.38); g.lineTo(w * 0.82, h * 0.44); g.closePath(); g.fill();
  } else if (kind === 'moon') {
    for (let i = 0; i < 22; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(w * 0.5, h * 0.4, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = bg[0]; g.beginPath(); g.arc(w * 0.6, h * 0.33, 26, 0, Math.PI * 2); g.fill();
  } else if (kind === 'flower') {
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(w * 0.5 + Math.cos(a) * 20, h * 0.42 + Math.sin(a) * 20, 14, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(w * 0.5, h * 0.42, 12, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2e8b57'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.5, h * 0.55); g.lineTo(w * 0.5, h * 0.9); g.stroke();
  } else if (kind === 'family') {
    // 가족 사진: 네 사람 실루엣
    const figs = [[0.22, 0.62, 0.16], [0.42, 0.56, 0.19], [0.62, 0.62, 0.16], [0.8, 0.72, 0.12]];
    g.fillStyle = '#5b7db1';
    for (const [fx, fy, fr] of figs) { g.beginPath(); g.arc(w * fx, h * fy, w * fr * 0.35, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(w * fx, h * fy + w * fr * 0.75, w * fr * 0.6, w * fr * 0.72, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ff8fab'; g.fillRect(0, h * 0.82, w, h * 0.18);
  } else if (kind === 'tree') {
    g.fillStyle = '#1f7a4d'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w * 0.5, h * (0.12 + i * 0.18)); g.lineTo(w * (0.3 + i * 0.05), h * (0.42 + i * 0.18)); g.lineTo(w * (0.7 - i * 0.05), h * (0.42 + i * 0.18)); g.closePath(); g.fill(); }
    g.fillStyle = '#6b3e26'; g.fillRect(w * 0.46, h * 0.78, w * 0.08, h * 0.14);
    g.fillStyle = '#e63946'; g.beginPath(); g.arc(w * 0.44, h * 0.36, 4, 0, Math.PI * 2); g.arc(w * 0.58, h * 0.52, 4, 0, Math.PI * 2); g.fill();
  } else if (kind === 'star') {
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffd166'; starShape(g, w * 0.5, h * 0.42, 34, 15);
  } else if (kind === 'bear') {
    g.fillStyle = '#b98354'; g.beginPath(); g.arc(w * 0.5, h * 0.5, 30, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(w * 0.34, h * 0.3, 12, 0, Math.PI * 2); g.arc(w * 0.66, h * 0.3, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe6c7'; g.beginPath(); g.arc(w * 0.5, h * 0.56, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b2a20'; g.beginPath(); g.arc(w * 0.42, h * 0.44, 3, 0, Math.PI * 2); g.arc(w * 0.58, h * 0.44, 3, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = '#e63946'; g.fillRect(w * 0.2, h * 0.52, w * 0.5, h * 0.22); g.fillRect(w * 0.3, h * 0.36, w * 0.2, h * 0.18);
    g.fillStyle = '#333'; g.beginPath(); g.arc(w * 0.32, h * 0.8, 10, 0, Math.PI * 2); g.arc(w * 0.62, h * 0.8, 10, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _artPicCache[key] = t;
  return t;
}
const _artPicCache = {};

