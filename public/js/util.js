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
