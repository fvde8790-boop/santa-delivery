// v4: 집 안(거실) 무대 — 8종 방 테마 · 다양한 아이/반려동물/가족 · 질감·조명 업그레이드
//   벽지/바닥/침대/소파/러그/창문/난로/트리 장식/소품이 집마다 실제로 달라요.
//   달빛(푸른 림) + 벽난로 오렌지 플리커 + 트리 전구 멀티 글로우 + 접지 그림자 + 떠다니는 먼지/눈가루
import * as THREE from 'three';
import { createSantaWalker, createPatternGift, SparkPool } from './models.js';
import {
  glowTexture, giftSpriteTexture, nightWindowTexture, woodTexture, zzzTexture, puffTexture,
  easeOutBack, easeOutCubic, easeInOutQuad, mulberry32,
  wallTexture, fabricTexture, sofaFabricTexture, rugTexture, contactShadowTexture, artPictureTexture, softDotTexture
} from './util.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const clamp01 = v => Math.max(0, Math.min(1, v));
const lerpN = (a, b, t) => a + (b - a) * t;

// ── 방 테마 8종 (한 판 6~8채에 중복 없이 배정) ─────────────────────────────
export const ROOM_THEMES = [
  {
    id: 'chalet', name: '코지 우드 샬레',
    wall: { base: '#c9a678', accent: '#8a5c33', kind: 'logs' }, wallRepeat: [1.6, 1.1],
    wainscot: '#8a5a34', trim: '#5a3418',
    floor: { base: '#7a4a26', line: '#4e2c12', planks: 9 },
    treeSide: 'left', treeOrn: ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#ff924c', '#c77dff'],
    bed: { x: 4.05, z: 0.6, ry: 0, design: 'chalet', frame: '#6b4022' },
    sofa: { x: -2.65, z: 2.72, ry: 0.42, color: '#2f6b4f', cushion: '#3d8563', throw: '#e63946' },
    rug: { shape: 'rect', x: 0.1, z: 0.7, w: 4.6, d: 3.2, cols: ['#a51c2b', '#f3e2c7', '#2e6b4f'], pattern: 'check' },
    window: { x: -3.15, y: 2.6, style: 'rect', frame: '#f3e7cf', curtain: '#a31b28' },
    fire: { x: 1.6, style: 'brick', color: '#8b4a3a' },
    lamp: { type: 'table', x: 2.55, z: -0.78, color: '#ffc27a' },
    table: { x: -0.15, z: 1.45 },
    frames: [{ x: -0.7, y: 2.95, kind: 'family', seed: 11 }, { x: 0.25, y: 3.05, kind: 'tree', seed: 12 }, { x: 4.15, y: 2.85, kind: 'bear', seed: 13 }],
    decor: ['shelf', 'plant', 'garland']
  },
  {
    id: 'lavender', name: '파스텔 라벤더 룸',
    wall: { base: '#eadff8', accent: '#fff1a8', kind: 'stars' }, wallRepeat: [3, 2.2],
    wainscot: '#f7f0ff', trim: '#b79ce0',
    floor: { base: '#d8cbb8', line: '#b8a88f', planks: 7 },
    treeSide: 'right', treeOrn: ['#ff8fab', '#c9a7f0', '#fff3b0', '#8ad8ff', '#ffffff', '#ffb3c6'],
    bed: { x: -4.05, z: 0.55, ry: 0, design: 'canopy', frame: '#ffffff', canopy: '#c9a7f0' },
    sofa: { x: 2.9, z: 2.68, ry: -0.5, color: '#f4a6c8', cushion: '#fbd3e4', throw: '#c9a7f0' },
    rug: { shape: 'oval', x: 0.2, z: 0.75, w: 4.4, d: 2.8, cols: ['#f3c4dd', '#f7e8ff', '#c9a7f0'], pattern: 'stripe' },
    window: { x: 3.15, y: 2.65, style: 'arch', frame: '#ffffff', curtain: '#d9b8f5' },
    fire: { x: -1.6, style: 'plaster', color: '#f4ecff' },
    lamp: { type: 'lantern', x: 0.35, z: 0.5, color: '#ffc8e4' },
    table: { x: -0.4, z: 1.5 },
    frames: [{ x: 0.95, y: 2.95, kind: 'star', seed: 21 }, { x: 4.15, y: 2.9, kind: 'flower', seed: 22 }, { x: -0.35, y: 3.1, kind: 'moon', seed: 23 }],
    decor: ['shelf', 'plant', 'garland']
  },
  {
    id: 'space', name: '우주 키즈룸',
    wall: { base: '#1c2456', accent: '#ffe066', kind: 'space' }, wallRepeat: [2.1, 1.7],
    wainscot: '#2a3570', trim: '#5ad1ff',
    floor: { base: '#3f4a6b', line: '#2a3350', planks: 8 },
    treeSide: 'left', treeOrn: ['#5ad1ff', '#c9a7f0', '#ffffff', '#ffd166', '#ff8fab', '#7bdff2'],
    bed: { x: 4.05, z: 0.6, ry: 0, design: 'modern', frame: '#dfe6ff', accent: '#5ad1ff' },
    sofa: { x: -0.9, z: 2.95, ry: 0.12, color: '#3b5bdb', cushion: '#5c7cfa', throw: '#ffd166' },
    rug: { shape: 'circle', x: 0.4, z: 0.8, w: 3.9, d: 3.9, cols: ['#1b2a6b', '#ffe066', '#5ad1ff'], pattern: 'star' },
    window: { x: -3.15, y: 2.65, style: 'round', frame: '#c9d4ff', curtain: '#24307a' },
    fire: { x: 1.6, style: 'modern', color: '#2b3350' },
    lamp: { type: 'lantern', x: 0.2, z: 0.35, color: '#7bdff2' },
    table: { x: -2.0, z: 1.6 },
    frames: [{ x: -0.6, y: 2.95, kind: 'rocket', seed: 31 }, { x: 0.45, y: 3.05, kind: 'planet', seed: 32 }, { x: 4.2, y: 2.85, kind: 'moon', seed: 33 }],
    decor: ['shelf', 'rocketModel', 'planetMobile']
  },
  {
    id: 'nordic', name: '북유럽 화이트 거실',
    wall: { base: '#f4f1ea', accent: '#e3ded2', kind: 'plain' }, wallRepeat: [2, 2],
    wainscot: '#e9e4d8', trim: '#d9d2c3',
    floor: { base: '#dccfbb', line: '#bfb098', planks: 8 },
    treeSide: 'right', treeOrn: ['#ffffff', '#cfe0ff', '#ffd166', '#e63946', '#2e8b57', '#d9d2c3'],
    bed: { x: -4.05, z: 0.6, ry: 0, design: 'modern', frame: '#f7f4ee', accent: '#a8c5e8' },
    sofa: { x: 2.35, z: 2.92, ry: -0.34, color: '#cfd6dd', cushion: '#e8edf1', throw: '#5b7db1' },
    rug: { shape: 'rect', x: 0.2, z: 0.75, w: 4.6, d: 3.0, cols: ['#e9eef2', '#5b7db1', '#f3d58a'], pattern: 'geo' },
    window: { x: 3.15, y: 2.65, style: 'rect', frame: '#ffffff', curtain: '#f4f1ea' },
    fire: { x: -1.6, style: 'stone', color: '#c9c4bb' },
    lamp: { type: 'floor', x: 4.4, z: 2.45, color: '#fff3d6' },
    table: { x: -0.5, z: 1.55 },
    frames: [{ x: 0.35, y: 2.95, kind: 'mountain', seed: 41 }, { x: 1.45, y: 3.0, kind: 'family', seed: 42 }],
    decor: ['shelf', 'plantBig', 'plant']
  },
  {
    id: 'brick', name: '레트로 벽돌방',
    wall: { base: '#9a4f3d', accent: '#d9cfc2', kind: 'brick' }, wallRepeat: [2.6, 1.7],
    wainscot: '#4a2c22', trim: '#3a241c',
    floor: { base: '#5a3822', line: '#33200f', planks: 9 },
    treeSide: 'left', treeOrn: ['#ffd166', '#ff595e', '#2ec4b6', '#ffffff', '#ff9f1c', '#e07a5f'],
    bed: { x: 4.05, z: 0.6, ry: 0, design: 'retro', frame: '#2f4f4f', accent: '#2ec4b6' },
    sofa: { x: -2.6, z: 2.75, ry: 0.4, color: '#c98a2e', cushion: '#e0a548', throw: '#2f4f4f' },
    rug: { shape: 'circle', x: 0.5, z: 0.8, w: 3.6, d: 3.6, cols: ['#b5532c', '#f3d9a4', '#2f4f4f'], pattern: 'medallion' },
    window: { x: -3.15, y: 2.65, style: 'rect', frame: '#e3d3b8', curtain: '#2ec4b6' },
    fire: { x: 1.6, style: 'stove', color: '#2a2a30' },
    lamp: { type: 'floor', x: 4.35, z: 2.4, color: '#ffb347' },
    table: { x: -0.2, z: 1.5 },
    frames: [{ x: -0.6, y: 3.12, kind: 'train', seed: 51 }, { x: 0.65, y: 2.85, kind: 'mountain', seed: 52 }, { x: 4.15, y: 2.9, kind: 'family', seed: 53 }],
    decor: ['shelfVinyl', 'plant', 'clock']
  },
  {
    id: 'plant', name: '햇살 그린 플랜트룸',
    wall: { base: '#cddcc2', accent: '#9dbb8c', kind: 'leaf' }, wallRepeat: [2.6, 2],
    wainscot: '#e9e2cf', trim: '#8aa67a',
    floor: { base: '#b98a54', line: '#8a6238', planks: 8 },
    treeSide: 'right', treeOrn: ['#ffd166', '#ff8fab', '#ffffff', '#7ed6a5', '#ff9f6c', '#c9a7f0'],
    bed: { x: -4.05, z: 0.6, ry: 0, design: 'rattan', frame: '#c9a26b', accent: '#8fbf8a' },
    sofa: { x: 1.3, z: 2.95, ry: -0.08, color: '#e7dfc9', cushion: '#f3eddc', throw: '#8fbf8a' },
    rug: { shape: 'circle', x: 0.2, z: 0.8, w: 4.0, d: 4.0, cols: ['#d8b98a', '#c29a66', '#f0e2c4'], pattern: 'jute' },
    window: { x: 3.15, y: 2.65, style: 'arch', frame: '#a87c4f', curtain: '#f3ead6' },
    fire: { x: -1.6, style: 'stone', color: '#b9b3a6' },
    lamp: { type: 'lantern', x: 0.3, z: 0.4, color: '#ffe9b0' },
    table: { x: -0.6, z: 1.55 },
    frames: [{ x: 0.65, y: 2.95, kind: 'flower', seed: 61 }, { x: 1.9, y: 3.05, kind: 'tree', seed: 62 }],
    decor: ['plantBig', 'plant', 'plantHang', 'plant', 'shelf']
  },
  {
    id: 'mint', name: '민트 코티지',
    wall: { base: '#c9ece2', accent: '#ffffff', kind: 'stripes' }, wallRepeat: [3, 1.2],
    wainscot: '#ffffff', trim: '#7fcbb8',
    floor: { base: '#c79a6b', line: '#9a7248', planks: 8 },
    treeSide: 'left', treeOrn: ['#ff6b6b', '#ffd166', '#7bdff2', '#ffffff', '#ff9f6c', '#b8e986'],
    bed: { x: 4.05, z: 0.6, ry: 0, design: 'iron', frame: '#ffffff', accent: '#7ed6c8' },
    sofa: { x: -2.6, z: 2.75, ry: 0.4, color: '#ffd166', cushion: '#ffe08a', throw: '#7ed6c8' },
    rug: { shape: 'oval', x: 0.2, z: 0.75, w: 4.4, d: 2.7, cols: ['#a8e6d8', '#ffffff', '#7fcbb8'], pattern: 'stripe' },
    window: { x: -3.15, y: 2.65, style: 'arch', frame: '#ffffff', curtain: '#7ed6c8' },
    fire: { x: 1.6, style: 'plaster', color: '#ffffff' },
    lamp: { type: 'table', x: 2.55, z: -0.78, color: '#ffd9a0' },
    table: { x: -0.15, z: 1.45 },
    frames: [{ x: -0.7, y: 2.95, kind: 'flower', seed: 71 }, { x: 0.2, y: 3.05, kind: 'bear', seed: 72 }, { x: 4.15, y: 2.9, kind: 'star', seed: 73 }],
    decor: ['shelf', 'plant', 'garland']
  },
  {
    id: 'attic', name: '웜 크림 다락방',
    wall: { base: '#f1e4cc', accent: '#d9c3a0', kind: 'diamond' }, wallRepeat: [2.6, 2],
    wainscot: '#c9a97a', trim: '#6b4a2b',
    floor: { base: '#8a5a34', line: '#5b3a1c', planks: 10 },
    treeSide: 'right', treeOrn: ['#ffd166', '#e63946', '#2e8b57', '#f3e2c7', '#ff9f1c', '#c9a7f0'],
    bed: { x: -4.05, z: 0.6, ry: 0, design: 'mattress', frame: '#c9a97a', accent: '#d98c4a' },
    sofa: { x: 2.8, z: 2.75, ry: -0.45, color: '#8a5a3c', cushion: '#a9714a', throw: '#e6b86a' },
    rug: { shape: 'circle', x: 0.2, z: 0.8, w: 4.0, d: 4.0, cols: ['#e9d4a8', '#c9995a', '#8a5a34'], pattern: 'medallion' },
    window: { x: 3.15, y: 2.65, style: 'round', frame: '#a87c4f', curtain: '#d9a95c' },
    fire: { x: -1.6, style: 'stove', color: '#7a4a2c' },
    lamp: { type: 'floor', x: -4.45, z: 2.5, color: '#ffc27a' },
    table: { x: 0.95, z: 1.55 },
    frames: [{ x: 0.0, y: 2.95, kind: 'train', seed: 81 }, { x: 1.2, y: 3.1, kind: 'moon', seed: 82 }, { x: 3.9, y: 2.8, kind: 'mountain', seed: 83 }],
    decor: ['bookshelf', 'globe', 'plant', 'beamCeil']
  }
];

export function createInterior() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120b08);
  scene.fog = new THREE.Fog(0x1a100b, 28, 60);
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.08, 90);
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 4.7, 9.8); camera.lookAt(0, 1.45, -0.9);
  scene.add(camera);

  // ── 공용 조명 (테마마다 위치·색을 바꿔 재사용) ──
  scene.add(new THREE.AmbientLight(0xffe4c4, 0.36));
  scene.add(new THREE.HemisphereLight(0xffd9b0, 0x3a2620, 0.5));
  const roomLight = new THREE.PointLight(0xffd9b0, 26, 20, 1.7); roomLight.position.set(0, 4.2, 1.8); scene.add(roomLight);
  const fireLight = new THREE.PointLight(0xff8a3c, 44, 14, 1.8); fireLight.position.set(1.6, 1.25, -2.8); scene.add(fireLight);
  const treeLight = new THREE.PointLight(0xffd28a, 22, 10, 1.8); scene.add(treeLight);
  const lampLight = new THREE.PointLight(0xffc27a, 14, 7, 1.8); scene.add(lampLight);
  const moonLight = new THREE.PointLight(0x5f8cff, 30, 14, 1.8); scene.add(moonLight); // 창밖 차가운 달빛 림

  const glowTex = glowTexture('rgba(255,235,180,1)', 'rgba(255,190,90,0.5)');
  const coolGlowTex = glowTexture('rgba(200,225,255,1)', 'rgba(110,160,255,0.5)');
  const shadowTex = contactShadowTexture();
  const makeGlow = (color, scale, x, y, z, op = 0.7, tex = glowTex, parent = scene) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, transparent: true, opacity: op, depthWrite: false }));
    s.scale.set(scale, scale, 1); s.position.set(x, y, z); parent.add(s); return s;
  };

  // ── 놓기 존 (트리 앞 빛나는 자리) — 테마의 트리 위치에 맞춰 이동 ──
  const zoneGroup = new THREE.Group(); zoneGroup.position.set(-2.3, 0.07, -1.35); scene.add(zoneGroup);
  const zoneMat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const zoneRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.065, 8, 36), zoneMat); zoneRing.rotation.x = Math.PI / 2; zoneGroup.add(zoneRing);
  const zoneRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 8, 30), zoneMat); zoneRing2.rotation.x = Math.PI / 2; zoneGroup.add(zoneRing2);
  const zoneGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false })); zoneGlow.scale.set(2.8, 1.6, 1); zoneGroup.add(zoneGlow);
  const zoneIcon = new THREE.Sprite(new THREE.SpriteMaterial({ map: giftSpriteTexture('#e63946', '#ffd166'), transparent: true, depthWrite: false })); zoneIcon.scale.set(1.05, 1.05, 1); zoneIcon.position.y = 1.25; zoneGroup.add(zoneIcon);
  const zone = { x: -2.3, z: -1.35, r: 1.95 };

  // ── Zzz (공용 4개) ──
  const zzzTex = zzzTexture();
  const zzz = [];
  for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zzzTex, transparent: true, depthWrite: false, opacity: 0 })); s.scale.set(0.3, 0.3, 1); scene.add(s); zzz.push(s); }

  // ── 떠다니는 먼지·눈가루 입자 ──
  const DUST_N = 150;
  const dustPos = new Float32Array(DUST_N * 3), dustPh = new Float32Array(DUST_N), dustSp = new Float32Array(DUST_N);
  const drnd = mulberry32(2024);
  for (let i = 0; i < DUST_N; i++) {
    dustPos[i * 3] = (drnd() * 2 - 1) * 5.4; dustPos[i * 3 + 1] = 0.2 + drnd() * 4.0; dustPos[i * 3 + 2] = -3.7 + drnd() * 7.0;
    dustPh[i] = drnd() * 6.28; dustSp[i] = 0.04 + drnd() * 0.08;
  }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ map: softDotTexture(32), size: 0.05, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9c0, sizeAttenuation: true });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);

  // ── 산타가 서 있는 접지 그림자 원반 ──
  const santaShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false }));
  santaShadow.rotation.x = -Math.PI / 2; santaShadow.position.y = 0.02; scene.add(santaShadow);

  // ── 산타 (걸어 다니는 캐릭터) ──
  const santa = createSantaWalker(); santa.scale.setScalar(0.82); santa.rotation.y = Math.PI; scene.add(santa);
  let carriedGift = null;
  function setCarriedGift(paperIdx, ribbonHex) {
    if (carriedGift) { santa.userData.upper.remove(carriedGift); carriedGift = null; }
    carriedGift = createPatternGift(paperIdx, ribbonHex, 0.46);
    carriedGift.position.set(0, 0.45, 0.74); carriedGift.rotation.set(0.1, 0, 0);
    santa.userData.upper.add(carriedGift);
    return carriedGift;
  }
  // ── 1인칭 손·선물 리그 ──
  const fpRig = new THREE.Group(); fpRig.position.set(0.32, -0.44, -0.98); fpRig.rotation.set(0.42, -0.3, 0.08); camera.add(fpRig);
  const mittMat = std('#f7f7fb', { roughness: 0.85 });
  const sleeveMat = std('#c81d2b', { roughness: 0.5 });
  for (const sx of [-0.16, 0.16]) {
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), mittMat); mitt.scale.set(1, 0.85, 1.15); mitt.position.set(sx, -0.03, 0.07); fpRig.add(mitt);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 8, 14), mittMat); cuff.position.set(sx + Math.sign(sx) * 0.06, -0.08, 0.16); cuff.rotation.x = 1.02; cuff.rotation.z = -Math.sign(sx) * 0.4; fpRig.add(cuff);
    const slv = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.46, 10), sleeveMat); slv.position.set(sx + Math.sign(sx) * 0.12, -0.14, 0.34); slv.rotation.x = 1.02; slv.rotation.z = -Math.sign(sx) * 0.5; fpRig.add(slv);
  }
  let fpGift = null;
  function setFpGift(paperIdx, ribbonHex) {
    if (fpGift) { fpRig.remove(fpGift); fpGift = null; }
    fpGift = createPatternGift(paperIdx, ribbonHex, 0.24);
    fpGift.position.set(0, 0.02, 0.02); fpGift.rotation.set(0.12, 0.45, 0);
    fpRig.add(fpGift);
  }
  fpRig.visible = false;
  const fpBaseY = fpRig.position.y;

  // ── 연기/눈 퍼프 스프라이트 풀 ──
  const puffTex = puffTexture(64);
  const puffs = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, color: '#c9c2b8' }));
    sp.visible = false; scene.add(sp);
    puffs.push({ sp, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size0: 0.6, size1: 2.2, op: 0.8 });
  }
  let puffIdx = 0;
  function spawnPuff(x, y, z, o = {}) {
    const p = puffs[puffIdx++ % puffs.length];
    p.sp.position.set(x, y, z); p.sp.material.color.set(o.color || '#c9c2b8');
    p.life = p.maxLife = o.life || 0.9;
    p.vx = o.vx || 0; p.vy = o.vy !== undefined ? o.vy : 0.5; p.vz = o.vz || 0;
    p.size0 = o.size0 || 0.5; p.size1 = o.size1 || 2.2; p.op = o.opacity !== undefined ? o.opacity : 0.8;
    p.sp.material.opacity = p.op; p.sp.scale.setScalar(p.size0); p.sp.visible = true;
  }
  const sparks = new SparkPool(scene, 900);

  // 상태
  let placedGift = null, placedPop = 0, walkMoving = false, hasGift = false;
  let view = 'third';
  let fpYaw = 0, fpPitch = 0;
  let landing = null, placeAnim = null, curFov = 46;
  let room = null;
  const third = { fov: 46, pos: new THREE.Vector3(0, 4.7, 9.8), look: new THREE.Vector3(0, 1.45, -0.9) };
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

  // ═══════════════════════════════════════════════════════════════════════
  // 방 만들기 (테마별로 완전히 새로 구성)
  // ═══════════════════════════════════════════════════════════════════════
  function disposeGroup(g) {
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) { if (m.map && m.map.userData && m.map.userData.cloned) { try { m.map.dispose(); } catch (e) { } } m.dispose(); }
      }
    });
  }
  function clearRoom() {
    if (!room) return;
    scene.remove(room.group); disposeGroup(room.group);
    if (placedGift && placedGift.parent) { scene.remove(placedGift); placedGift = null; }
    room = null;
  }
  function cloneMap(tex, rx, ry) { const map = tex.clone(); map.needsUpdate = true; map.repeat.set(rx, ry); map.userData = { cloned: true }; return map; }
  function makeWallMat(def, rx, ry) {
    const map = cloneMap(wallTexture(def), rx, ry);
    return new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  }
  function dotShadow(parent, x, z, sx, sz, op = 0.5, y = 0.012) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: op, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(sx, sz, 1); parent.add(m); return m;
  }
  function fabricMat(def, rx = 1.6, ry = 1.6) {
    const map = cloneMap(fabricTexture(def), rx, ry);
    return new THREE.MeshStandardMaterial({ map, roughness: 0.93 });
  }

  // ── 창문 (rect / arch / round) ──
  function buildWindow(theme, g, refs) {
    const w = theme.window;
    const win = new THREE.Group(); win.position.set(w.x, w.y, -3.95); g.add(win);
    const frameMat = std(w.frame, { roughness: 0.75 });
    const curMat = fabricMat({ base: w.curtain, accent: '#ffffff', kind: 'stripes' }, 1.2, 2.6);
    if (w.style === 'round') {
      const glass = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshBasicMaterial({ map: nightWindowTexture() })); win.add(glass);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.11, 10, 44), frameMat); win.add(ring);
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 0.1), frameMat); win.add(bar1);
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.1), frameMat); win.add(bar2);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 0.42), frameMat); sill.position.set(0, -1.25, 0.12); win.add(sill);
      const snow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 0.44), std('#eef3ff', { roughness: 0.95 })); snow.position.set(0, -1.12, 0.22); win.add(snow);
      for (const sx of [-1.45, 1.45]) { const cur = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.5, 0.12), curMat); cur.position.set(sx, -0.05, 0.2); win.add(cur); }
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), frameMat); rod.rotation.z = Math.PI / 2; rod.position.set(0, 1.3, 0.2); win.add(rod);
    } else if (w.style === 'arch') {
      // 아치 창문: ShapeGeometry(아치) + 반원 프레임
      const shape = new THREE.Shape();
      shape.moveTo(-1.25, -1.15); shape.lineTo(-1.25, 0.45); shape.absarc(0, 0.45, 1.25, Math.PI, 0, true); shape.lineTo(1.25, -1.15); shape.closePath();
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 28), new THREE.MeshBasicMaterial({ map: nightWindowTexture() }));
      // UV 정규화
      glass.geometry.computeBoundingBox(); const bb = glass.geometry.boundingBox;
      const uv = glass.geometry.attributes.uv, pos = glass.geometry.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
      win.add(glass);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.11, 8, 26, Math.PI), frameMat); arch.position.set(0, 0.45, 0.06); win.add(arch);
      for (const sx of [-1.32, 1.32]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.75, 0.18), frameMat); f.position.set(sx, -0.32, 0.06); win.add(f); }
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.24, 0.42), frameMat); sill.position.set(0, -1.18, 0.12); win.add(sill);
      const snow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.46), std('#eef3ff', { roughness: 0.95 })); snow.position.set(0, -1.04, 0.2); win.add(snow);
      const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.1), frameMat); vbar.position.set(0, -0.35, 0.05); win.add(vbar);
      const hbar = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.08, 0.1), frameMat); hbar.position.set(0, -0.05, 0.05); win.add(hbar);
      for (const sx of [-1.85, 1.85]) { const cur = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.75, 0.14), curMat); cur.position.set(sx, -0.05, 0.22); win.add(cur); }
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 8), frameMat); rod.rotation.z = Math.PI / 2; rod.position.set(0, 1.78, 0.22); win.add(rod);
    } else {
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.3), new THREE.MeshBasicMaterial({ map: nightWindowTexture() })); win.add(glass);
      const fT = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 0.2), frameMat); fT.position.set(0, 1.25, 0.08); win.add(fT);
      const fB = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.26, 0.4), frameMat); fB.position.set(0, -1.25, 0.12); win.add(fB);
      for (const sx of [-1.4, 1.4]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.2), frameMat); f.position.set(sx, 0, 0.08); win.add(f); }
      win.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.12), frameMat));
      win.add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 0.12), frameMat));
      const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.46), std('#eef3ff', { roughness: 0.95 })); sillSnow.position.set(0, -1.12, 0.22); win.add(sillSnow);
      const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.7, 0.16), curMat); curtainL.position.set(-1.65, 0.05, 0.25); win.add(curtainL);
      const curtainR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.7, 0.16), curMat); curtainR.position.set(1.65, 0.05, 0.25); win.add(curtainR);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8), frameMat); rod.rotation.z = Math.PI / 2; rod.position.set(0, 1.42, 0.22); win.add(rod);
      // 커튼 주름(진한 세로선)
      for (const sx of [-1.65, 1.65]) for (let k = -1; k <= 1; k++) { const fold = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.64, 0.18), std(w.curtain, { roughness: 0.9 })); fold.position.set(sx + k * 0.18, 0.05, 0.26); win.add(fold); }
    }
    // 창가 달빛 글로우(푸른빛)
    refs.moonGlow = makeGlow('#7fa8ff', 4.4, w.x, w.y, -3.68, 0.24, coolGlowTex, g);
    const snowSpecks = [];
    for (let i = 0; i < 7; i++) { const s = makeGlow('#dbe8ff', 0.16, w.x - 1.0 + Math.random() * 2.0, w.y - 0.9 + Math.random() * 1.8, -3.80, 0.85, coolGlowTex, g); snowSpecks.push({ s, ph: i * 0.9, sp: 0.25 + Math.random() * 0.3, y0: s.position.y }); }
    refs.windowFx = snowSpecks;
    moonLight.position.set(w.x + (w.x < 0 ? 1.4 : -1.4), w.y + 0.2, -2.4);
  }

  // ── 양말·전구 줄 헬퍼 ──
  const SOCK_COLS = ['#c81d2b', '#2e8b57', '#f7f7fb', '#9b5de5', '#4cc9f0', '#ffca3a'];
  function addStockingRow(parent, x0, y, z, n, step, cols = SOCK_COLS) {
    for (let i = 0; i < n; i++) {
      const sx = x0 + i * step, col = cols[i % cols.length];
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.08), std(col, { roughness: 0.88 })); leg.position.set(sx, y, z); parent.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.1), std(col, { roughness: 0.88 })); foot.position.set(sx + 0.05, y - 0.2, z + 0.01); parent.add(foot);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.12), std('#fff7ea', { roughness: 0.95 })); cuff.position.set(sx, y + 0.2, z); parent.add(cuff);
    }
  }
  function addBulbLine(parent, x0, x1, n, y, z, cols, sag = 0.3, refs) {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0.5, x = lerpN(x0, x1, u), yy = y - Math.sin(u * Math.PI) * sag, col = cols[i % cols.length];
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); b.position.set(x, yy, z); parent.add(b);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.65, depthWrite: false })); s.scale.set(0.7, 0.7, 1); s.position.copy(b.position); parent.add(s);
      refs.stringBulbs.push({ s, ph: i * 0.55 });
    }
  }

  // ── 난로/벽난로 (brick / stone / plaster / modern / stove) ──
  function buildFire(theme, g, refs) {
    const F = theme.fire; const fp = new THREE.Group(); fp.position.set(F.x, 0, -3.55); g.add(fp);
    const flames = []; const flameMats = ['#ff7a1a', '#ffd166', '#ff4d1a'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92, toneMapped: false }));
    const addFlames = (fx, fy, fz, sc = 1) => {
      [[-0.22, 0.55, 0.44, 0.34], [0.02, 0.72, 0.58, 0.42], [0.24, 0.5, 0.4, 0.3]].forEach(([x, y, h, r], i) => {
        const f = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62 * sc, h * sc, 8), flameMats[i]); f.position.set(fx + x * sc, fy + y * sc, fz); fp.add(f); flames.push(f);
      });
    };
    const addLogs = (lx, ly, lz, sc = 1) => {
      for (let i = 0; i < 3; i++) { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * sc, 0.1 * sc, 1.0 * sc, 8), std('#5a3418', { roughness: 0.9 })); log.rotation.z = Math.PI / 2; log.position.set(lx + (i - 1) * 0.14 * sc, ly + (i === 1 ? 0.14 * sc : 0), lz); fp.add(log); }
    };
    let fireGlow, cFlame = null, fireY = 1.25, sparkPos = { x: F.x, y: 0.9, z: -3.2 };
    if (F.style === 'brick' || F.style === 'stone') {
      const isBrick = F.style === 'brick';
      const bodyTex = cloneMap(wallTexture(isBrick ? { base: F.color, accent: '#d9cfc2', kind: 'brick' } : { base: F.color, accent: '#e8e4dc', kind: 'brick' }), 1, 2.2);
      const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.92 });
      const stoneMat = std('#7d7268', { roughness: 0.9 });
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 1.05), stoneMat); hearth.position.set(0, 0.12, 0.1); fp.add(hearth);
      for (const sx of [-0.9, 0.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, 0.85), bodyMat); p.position.set(sx, 1.15, 0); fp.add(p); }
      if (!isBrick) { // 강돌 장식
        const sr = mulberry32(44);
        for (const sx of [-0.9, 0.9]) for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.19 + sr() * 0.1, 8, 6), std(['#b8b2a8', '#a39c92', '#c9c4bb', '#8f897f'][k % 4], { roughness: 0.95 })); st.scale.set(1.1, 0.85, 0.5); st.position.set(sx + (sr() - 0.5) * 0.3, 0.35 + k * 0.33, 0.4); fp.add(st); }
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.85), bodyMat); lintel.position.set(0, 2.15, 0); fp.add(lintel);
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.5, 0.3), std('#1a1210', { roughness: 0.95 })); firebox.position.set(0, 0.9, -0.28); fp.add(firebox);
      addLogs(0, 0.34, -0.05); addFlames(0, 0.55, 0.02);
      fireGlow = makeGlow('#ff9a3c', 3.6, 0, 0.95, 0.25, 0.75, glowTex, fp);
      const mantelMat = std(isBrick ? '#6b3e22' : '#8a6a48', { roughness: 0.8 });
      const mantel = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 1.0), mantelMat); mantel.position.set(0, 2.52, 0.05); fp.add(mantel);
      addStockingRow(fp, -0.82, 2.1, 0.52, 5, 0.42, isBrick ? SOCK_COLS : ['#2e8b57', '#e63946', '#f7f7fb', '#ffd166', '#4cc9f0']);
      addBulbLine(fp, -1.5, 1.5, 9, 2.42, 0.56, SOCK_COLS, 0.0, refs);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.34, 10), std('#f7ecd9', { roughness: 0.7 })); candle.position.set(-1.1, 2.8, 0.1); fp.add(candle);
      cFlame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 8), new THREE.MeshBasicMaterial({ color: '#ffd166', toneMapped: false })); cFlame.position.set(-1.1, 3.06, 0.1); fp.add(cFlame);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.55, roughness: 0.2 })); globe.position.set(0.95, 2.82, 0.12); fp.add(globe);
      const globeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.08, 12), std('#ffd166', { metalness: 0.6, roughness: 0.35 })); globeBase.position.set(0.95, 2.66, 0.12); fp.add(globeBase);
      for (const [cx2, col] of [[-0.45, '#e63946'], [-0.05, '#2aa876'], [0.35, '#ffd166']]) { const card = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.04), std(col, { roughness: 0.7 })); card.position.set(cx2, 2.84, 0.28); card.rotation.z = cx2 * 0.3; fp.add(card); }
      if (!isBrick) { // 난로 위 화분
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 10), std('#c97b5a', { roughness: 0.85 })); pot.position.set(-0.9, 2.77, 0.1); fp.add(pot);
        for (let k = 0; k < 4; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), std('#4e9a5f', { roughness: 0.8 })); lf.scale.set(0.6, 1.2, 0.4); lf.position.set(-0.9 + Math.cos(k * 1.57) * 0.1, 3.0, 0.1 + Math.sin(k * 1.57) * 0.08); lf.rotation.z = Math.cos(k * 1.57) * 0.6; fp.add(lf); }
      }
    } else if (F.style === 'plaster') {
      const plasterMat = std(F.color, { roughness: 0.9 });
      const trim = std(theme.trim, { roughness: 0.8 });
      for (const sx of [-0.85, 0.85]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.1, 0.8), plasterMat); p.position.set(sx, 1.05, 0); fp.add(p); }
      const arch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.8), plasterMat); arch.position.set(0, 2.1, 0); fp.add(arch);
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.0), plasterMat); hearth.position.set(0, 0.11, 0.1); fp.add(hearth);
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.35, 0.3), std('#1c1512', { roughness: 0.95 })); firebox.position.set(0, 0.85, -0.26); fp.add(firebox);
      addLogs(0, 0.32, -0.05, 0.9); addFlames(0, 0.55, 0.02, 0.9);
      fireGlow = makeGlow('#ff9a3c', 3.2, 0, 0.9, 0.25, 0.72, glowTex, fp);
      const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.2, 0.92), trim); mantel.position.set(0, 2.46, 0.05); fp.add(mantel);
      addStockingRow(fp, -0.66, 2.06, 0.47, 4, 0.44, ['#ff8fab', '#ffd166', '#c9a7f0', '#ffffff']);
      addBulbLine(fp, -1.25, 1.25, 8, 2.32, 0.5, theme.treeOrn, 0.0, refs);
      for (let k = 0; k < 3; k++) { const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.28, 8), std(['#ffd166', '#ff8fab', '#c9a7f0'][k], { roughness: 0.6 })); fr.position.set(-0.6 + k * 0.6, 2.7, 0.1); fp.add(fr); }
      cFlame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 8), new THREE.MeshBasicMaterial({ color: '#ffd166', toneMapped: false })); cFlame.position.set(0.58, 2.96, 0.1); fp.add(cFlame);
    } else if (F.style === 'modern') {
      const slate = std(F.color, { roughness: 0.6, metalness: 0.15 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 0.7), slate); base.position.set(0, 0.65, 0); fp.add(base);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.12), std('#120e0c', { roughness: 0.9 })); slit.position.set(0, 0.82, 0.34); fp.add(slit);
      for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), flameMats[i % 3]); f.position.set(-0.72 + i * 0.36, 0.82, 0.4); fp.add(f); flames.push(f); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 0.78), std('#8f98b0', { roughness: 0.4, metalness: 0.3 })); top.position.set(0, 1.36, 0); fp.add(top);
      const breast = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 0.5), slate); breast.position.set(0, 2.6, -0.12); fp.add(breast);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 24), std(theme.trim, { metalness: 0.6, roughness: 0.35 })); ring.position.set(0, 3.0, 0.16); fp.add(ring);
      fireGlow = makeGlow('#ff9a3c', 2.8, 0, 0.85, 0.5, 0.7, glowTex, fp);
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.3), slate); ledge.position.set(0, 1.95, 0.24); fp.add(ledge);
      for (let k = 0; k < 3; k++) { const mini = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), std(theme.treeOrn[k % theme.treeOrn.length], { roughness: 0.5 })); mini.position.set(-0.6 + k * 0.6, 2.14, 0.24); fp.add(mini); }
      addBulbLine(fp, -1.05, 1.05, 7, 2.4, 0.3, theme.treeOrn, 0.12, refs);
      fireY = 1.0;
    } else { // stove: 캐스트 아이언 난로
      const iron = std(F.color, { roughness: 0.5, metalness: 0.45 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 1.25, 16), iron); body.position.set(0, 0.98, 0); fp.add(body);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.1, 16), std('#3a3a40', { roughness: 0.4, metalness: 0.5 })); plate.position.set(0, 1.64, 0); fp.add(plate);
      const topRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), std('#1f1f24', { roughness: 0.5, metalness: 0.4 })); topRing.position.set(-0.12, 1.72, 0); fp.add(topRing);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.2, 10), iron); pipe.position.set(0, 3.2, -0.16); fp.add(pipe);
      const elbow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.13, 8, 12, Math.PI / 2), iron); elbow.position.set(0, 1.9, -0.3); elbow.rotation.y = Math.PI / 2; fp.add(elbow);
      for (const [sx, sz] of [[-0.34, -0.3], [0.34, -0.3], [-0.34, 0.3], [0.34, 0.3]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.42, 8), iron); leg.position.set(sx, 0.2, sz); fp.add(leg); }
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.1), std('#1a1614', { roughness: 0.5, metalness: 0.3 })); door.position.set(0, 0.98, 0.42); fp.add(door);
      const glowWin = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.28), new THREE.MeshBasicMaterial({ color: '#ff9a3c', toneMapped: false, transparent: true, opacity: 0.92 })); glowWin.position.set(0, 0.98, 0.475); fp.add(glowWin);
      const glowWin2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 8), flameMats[1]); glowWin2.position.set(0, 0.95, 0.48); fp.add(glowWin2); flames.push(glowWin2);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), std('#ffd166', { metalness: 0.7, roughness: 0.3 })); handle.position.set(0, 1.24, 0.48); fp.add(handle);
      // 주전자
      const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), std('#b5532c', { roughness: 0.45, metalness: 0.3 })); kettle.scale.set(1, 0.85, 1); kettle.position.set(0.16, 1.86, 0.02); fp.add(kettle);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.22, 8), std('#b5532c', { roughness: 0.45, metalness: 0.3 })); spout.position.set(0.32, 1.9, 0.02); spout.rotation.z = -0.9; fp.add(spout);
      // 난로 위 벽 선반 + 양말
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.34), std('#6b4a2b', { roughness: 0.85 })); shelf.position.set(0, 2.5, -0.28); fp.add(shelf);
      addStockingRow(fp, -0.62, 2.14, -0.1, 4, 0.42, theme.treeOrn.slice(0, 4).map((c, i) => ['#e63946', '#f7f7fb', '#2e8b57', '#ffd166'][i]));
      fireGlow = makeGlow('#ff9a3c', 2.8, 0, 1.0, 0.55, 0.7, glowTex, fp);
      fireY = 1.0; sparkPos = { x: F.x, y: 1.0, z: -3.1 };
    }
    refs.fire = { flames, fireGlow, cFlame, fireY };
    fireLight.position.set(F.x, fireY, -2.8);
    return fp;
  }

  // ── 크리스마스 트리 ──
  function buildTree(theme, g, treeX, treeZ, refs) {
    const tree = new THREE.Group(); tree.position.set(treeX, 0, treeZ); g.add(tree);
    const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.75, 8), std('#4a2f1c')); tTrunk.position.y = 0.38; tree.add(tTrunk);
    const tGreen = std('#155a3b', { roughness: 0.86 });
    [[1.65, 1.9, 1.55], [1.33, 1.7, 2.65], [1.0, 1.5, 3.6], [0.66, 1.25, 4.35]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), tGreen); c.position.y = y; tree.add(c); });
    const tSnow = std('#eef4ff', { roughness: 0.95 });
    [[0.95, 0.5, 2.15], [0.72, 0.45, 3.2], [0.5, 0.4, 4.15], [0.32, 0.32, 4.85]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), tSnow); c.position.y = y; tree.add(c); });
    const trnd = mulberry32(99 + theme.id.length * 7);
    const ornSprites = [];
    for (let i = 0; i < 24; i++) {
      const y = 1.2 + trnd() * 3.4, rr = (5.0 - y) * 0.34 + 0.3, a = trnd() * 6.28, col = theme.treeOrn[i % theme.treeOrn.length];
      const o = new THREE.Mesh(new THREE.SphereGeometry(i % 5 === 0 ? 0.14 : 0.11, 8, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: i % 3 === 0 ? 0.5 : 0.1, emissive: col, emissiveIntensity: 0.35 })); o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); tree.add(o);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false })); s.scale.set(0.8, 0.8, 1); s.position.copy(o.position); tree.add(s);
      ornSprites.push({ s, ph: i * 0.7 });
    }
    // 실버 장식 볼 + 리본 줄
    for (let i = 0; i < 8; i++) {
      const y = 1.5 + i * 0.42, rr = (5.0 - y) * 0.34 + 0.28, a = i * 1.7;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), new THREE.MeshStandardMaterial({ color: theme.treeOrn[(i + 2) % theme.treeOrn.length], roughness: 0.4, metalness: 0.4 })); bow.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); bow.rotation.y = -a; tree.add(bow);
    }
    const tStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb703', emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.5 })); tStar.position.y = 5.2; tStar.scale.set(1, 1.35, 1); tree.add(tStar);
    const tStarGlow = makeGlow('#ffe9a0', 4.4, 0, 5.2, 0, 0.9, glowTex, tree);
    // 트리 밑 선물 상자들 (테마 포장지)
    const baseGiftDefs = [[theme.treeOrn[0], theme.treeOrn[1]], [theme.treeOrn[2], theme.treeOrn[3]], [theme.treeOrn[4], theme.treeOrn[5]]];
    baseGiftDefs.forEach(([bc, rc], i) => {
      const a = -0.7 + i * 0.72, r = 1.05;
      const gft = createPatternGift((i + theme.id.length) % 6, rc, 0.42); gft.position.set(Math.cos(a) * r + 0.1, 0.02, -Math.sin(a) * r + 0.35); gft.rotation.y = i * 0.8; tree.add(gft);
      const box = gft.userData.body; if (box && box.material && box.material.map) { box.material.color.set('#ffffff'); }
      void bc;
    });
    dotShadow(g, treeX, treeZ + 0.1, 3.6, 3.6, 0.5);
    refs.tree = { tree, tStar, tStarGlow, ornSprites };
    treeLight.position.set(treeX + (treeX < 0 ? 0.5 : -0.5), 1.9, treeZ + 0.6);
    return tree;
  }

  // ── 러그 ──
  function buildRug(theme, g) {
    const R = theme.rug;
    const tex = rugTexture(R);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96 });
    let m;
    if (R.shape === 'rect') {
      m = new THREE.Mesh(new THREE.BoxGeometry(R.w, 0.035, R.d), mat); m.position.set(R.x, 0.022, R.z);
      const fr = std(theme.rug.cols[1], { roughness: 0.95 });
      for (const s of [1, -1]) { const fringe = new THREE.Mesh(new THREE.BoxGeometry(R.w, 0.02, 0.12), fr); fringe.position.set(R.x, 0.018, R.z + s * (R.d / 2 + 0.05)); g.add(fringe); }
    } else if (R.shape === 'oval') {
      const geo = new THREE.CylinderGeometry(1, 1, 0.035, 44); m = new THREE.Mesh(geo, mat); m.scale.set(R.w / 2, 1, R.d / 2); m.position.set(R.x, 0.022, R.z);
    } else {
      m = new THREE.Mesh(new THREE.CylinderGeometry(R.w / 2, R.w / 2, 0.035, 44), mat); m.position.set(R.x, 0.022, R.z);
    }
    g.add(m); return m;
  }

  // ── 소파 (천 직조 + 쿠션 + 담요) ──
  function buildSofa(theme, g) {
    const S = theme.sofa; const sofa = new THREE.Group(); sofa.position.set(S.x, 0, S.z); sofa.rotation.y = S.ry; g.add(sofa);
    const map = cloneMap(sofaFabricTexture(S.color), 2.2, 1.4);
    const sofaMat = new THREE.MeshStandardMaterial({ map, roughness: 0.94 });
    const cmap = cloneMap(sofaFabricTexture(S.cushion), 1.4, 1);
    const cushionMat = new THREE.MeshStandardMaterial({ map: cmap, roughness: 0.94 });
    const woodMat = std('#7a4a26', { roughness: 0.82 });
    for (const sx of [-1.15, 1.15]) for (const sz of [-0.36, 0.36]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.2, 8), woodMat); leg.position.set(sx, 0.1, sz); sofa.add(leg); }
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.52, 1.0), sofaMat); sBase.position.y = 0.44; sofa.add(sBase);
    const sBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.86, 0.3), sofaMat); sBack.position.set(0, 1.02, 0.38); sBack.rotation.x = -0.08; sofa.add(sBack);
    for (const sx of [-1.3, 1.3]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.82, 1.0), sofaMat); a.position.set(sx, 0.72, 0); a.rotation.z = sx > 0 ? -0.05 : 0.05; sofa.add(a); }
    for (const sx of [-0.6, 0.6]) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.82), cushionMat); c.position.set(sx, 0.82, -0.06); c.rotation.x = 0.03; sofa.add(c); }
    for (const sx of [-0.68, 0.68]) { const bp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.16), cushionMat); bp.position.set(sx, 1.12, 0.2); bp.rotation.x = -0.22; bp.rotation.z = sx * 0.12; sofa.add(bp); }
    const throwB = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.98), fabricMat({ base: S.throw, accent: '#ffffff', kind: 'stripes' }, 1, 1.4)); throwB.position.set(-1.1, 0.96, 0.0); throwB.rotation.z = 0.04; sofa.add(throwB);
    const throwSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.9), fabricMat({ base: S.throw, accent: '#ffffff', kind: 'plaid' }, 1, 1)); throwSide.position.set(-1.34, 0.72, 0.0); sofa.add(throwSide);
    dotShadow(g, S.x, S.z + 0.05, 3.3, 1.6, 0.5);
    return sofa;
  }

  // ── 탁자 + 우유·쿠키 ──
  function buildTable(theme, g) {
    const T = theme.table; const woodMat = std(theme.trim === '#ffffff' ? '#d9c2a0' : '#7a4a26', { roughness: 0.8 });
    const table = new THREE.Group(); table.position.set(T.x, 0, T.z); g.add(table);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), woodMat); top.position.y = 0.64; table.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.62, 10), woodMat); leg.position.y = 0.3; table.add(leg);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.012, 20), std(theme.rug.cols[1], { roughness: 0.95 })); cloth.position.y = 0.672; table.add(cloth);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.26, 12), new THREE.MeshStandardMaterial({ color: '#eaf2ff', transparent: true, opacity: 0.55, roughness: 0.2 })); glass.position.set(-0.16, 0.81, 0.05); table.add(glass);
    const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.16, 12), std('#fffdf5', { roughness: 0.5 })); milk.position.set(-0.16, 0.77, 0.05); table.add(milk);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.028, 18), std('#f7f7fb', { roughness: 0.5 })); plate.position.set(0.16, 0.69, 0.04); table.add(plate);
    for (const [cx, cz] of [[0.1, 0.08], [0.22, -0.02], [0.19, 0.13]]) { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 12), std('#b5763a', { roughness: 0.8 })); ck.position.set(cx, 0.72, cz); table.add(ck); }
    dotShadow(g, T.x, T.z, 1.2, 1.2, 0.45);
    return table;
  }

  // ── 아이 (다양한 피부톤·머리·잠옷·인형) ──
  function buildChild(child) {
    const grp = new THREE.Group();
    const skinMat = std(child.skin || '#f6c9a4', { roughness: 0.75 });
    const hairMat = std(child.hair || '#3b2a20', { roughness: 0.85 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), skinMat); head.position.set(0, 1.14, 0); grp.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 14), hairMat); hair.scale.set(1.03, 0.98, 1.02); hair.position.set(0, 1.2, -0.045); grp.add(hair);
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), hairMat); fringe.scale.set(1.15, 0.42, 0.55); fringe.position.set(0, 1.36, 0.1); grp.add(fringe);
    const style = child.hairStyle || 'bob';
    if (style === 'bob') {
      for (const sx of [-0.235, 0.235]) { const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), hairMat); lobe.scale.set(0.62, 1.18, 0.9); lobe.position.set(sx, 1.1, -0.02); grp.add(lobe); }
    } else if (style === 'pigtails') {
      for (const sx of [-0.36, 0.36]) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), hairMat); bun.scale.set(0.9, 1.15, 0.9); bun.position.set(sx, 1.22, -0.07); grp.add(bun);
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 6, 12), std(['#ff5fa2', '#ffd166', '#5ad1ff', '#8ac926'][child.name ? 0 : 0], { roughness: 0.5 })); tie.position.set(sx * 0.8, 1.3, -0.06); tie.rotation.y = Math.PI / 2; grp.add(tie);
      }
    } else if (style === 'curly') {
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hairMat); c.position.set(Math.cos(a) * 0.21, 1.36 + Math.sin(a * 2) * 0.05, Math.sin(a) * 0.17 - 0.04); grp.add(c); }
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), hairMat); top.position.set(0, 1.46, -0.06); grp.add(top);
    } else if (style === 'buns') {
      for (const sx of [-0.18, 0.18]) { const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), hairMat); bun.position.set(sx, 1.48, -0.1); grp.add(bun); }
    } else if (style === 'cap') {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.56, 12), fabricMat({ base: child.pajama || '#3a86ff', accent: '#ffffff', kind: 'dots' }, 1.2, 1.2)); cap.position.set(0, 1.62, -0.1); cap.rotation.x = -0.35; grp.add(cap);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std('#fff7ea')); pom.position.set(0, 1.88, -0.28); grp.add(pom);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 16), std('#fff7ea', { roughness: 0.95 })); cuff.position.set(0, 1.38, -0.04); cuff.rotation.x = Math.PI / 2 - 0.3; grp.add(cuff);
    } else { // short
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), hairMat); tuft.position.set(0.03, 1.45, 0.02); tuft.rotation.z = 0.4; grp.add(tuft);
    }
    const lidMat = std('#2a1c16', { roughness: 0.5 });
    for (const sx of [-0.095, 0.095]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), lidMat); eye.scale.set(1.5, 0.4, 0.7); eye.position.set(sx, 1.365, 0.115); grp.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.016, 0.02), hairMat); brow.position.set(sx, 1.43, 0.2); brow.rotation.z = sx > 0 ? -0.15 : 0.15; grp.add(brow);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), std('#ff9db0', { roughness: 0.7, transparent: true, opacity: 0.7 })); cheek.scale.set(1, 0.4, 0.8); cheek.position.set(sx * 1.65, 1.32, 0.12); grp.add(cheek);
    }
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), std('#a3524f')); mouth.scale.set(1.2, 0.5, 0.6); mouth.position.set(0, 1.3, 0.2); grp.add(mouth);
    const cNose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std(child.skin ? '#e8a787' : '#e8a787')); cNose.position.set(0, 1.36, 0.18); grp.add(cNose);
    // 잠옷 어깨(깃) — 이불 위로 살짝 보임
    const pj = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), fabricMat({ base: child.pajama || '#5b8def', accent: '#fff7ea', kind: child.pajamaKind || 'stars' }, 1.3, 1.3)); pj.scale.set(1.35, 0.5, 0.85); pj.position.set(0, 1.0, 0.06); grp.add(pj);
    return { grp, head, hairMat, hair };
  }
  function buildPlush(kind) {
    const g = new THREE.Group();
    if (kind === 'bunny') {
      const m = std('#f7f1e8', { roughness: 0.95 }), pink = std('#ffb3c6', { roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), m); g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), m); head.position.set(0, 0.19, 0.02); g.add(head);
      for (const sx of [-0.06, 0.06]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), m); ear.scale.set(0.7, 2.4, 0.7); ear.position.set(sx, 0.36, 0.0); ear.rotation.z = sx * 3; g.add(ear); const inn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), pink); inn.scale.set(0.6, 2.2, 0.6); inn.position.set(sx, 0.36, 0.02); inn.rotation.z = sx * 3; g.add(inn); }
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), m); tail.position.set(0, -0.02, -0.15); g.add(tail);
    } else if (kind === 'star') {
      const m = std('#ffd166', { roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), m); body.scale.set(1.15, 1.15, 0.7); g.add(body); body.position.y = 0.1;
      const eyeM = std('#3b2a20'); for (const sx of [-0.055, 0.055]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), eyeM); e.position.set(sx, 0.14, 0.12); g.add(e); }
    } else if (kind === 'cat') {
      const m = std('#9aa5b5', { roughness: 0.95 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), m); g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), m); head.position.set(0, 0.18, 0.02); g.add(head);
      for (const sx of [-0.07, 0.07]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 6), m); ear.position.set(sx, 0.28, 0.02); g.add(ear); }
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI * 1.2), m); tail.position.set(0.12, 0.0, 0.02); tail.rotation.x = Math.PI / 2; g.add(tail);
    } else { // bear
      const m = std('#b98354', { roughness: 0.92 }), m2 = std('#e9c9a0', { roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), m); g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), m); head.position.set(0, 0.19, 0.02); g.add(head);
      for (const sx of [-0.08, 0.08]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), m); ear.position.set(sx, 0.28, 0.02); g.add(ear); }
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), m2); muzzle.position.set(0, 0.17, 0.1); g.add(muzzle);
      for (const sx of [-0.12, 0.12]) { const arm = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), m); arm.scale.set(1, 1, 0.8); arm.position.set(sx, 0.04, 0.05); g.add(arm); }
    }
    return g;
  }

  // ── 침대 + 아이 세트 (7가지 디자인) ──
  function buildBed(theme, g, child, opts, refs) {
    const B = theme.bed; const bed = new THREE.Group(); bed.position.set(B.x, 0, B.z); bed.rotation.y = B.ry || 0; g.add(bed);
    const frameMat = std(B.frame || '#7a4a26', B.design === 'retro' || B.design === 'iron' ? { roughness: 0.45, metalness: 0.55 } : { roughness: 0.82 });
    const woodMat = std(B.frame || '#7a4a26', { roughness: 0.82 });
    const whiteMat = std('#f5efe2', { roughness: 0.9 });
    const accent = B.accent || '#c9a7f0';
    // 공통 매트리스
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.3, 2.98), whiteMat); mattress.position.y = 0.72; bed.add(mattress);
    const sheetMat = std('#fffaf0', { roughness: 0.95 });
    const design = B.design || 'chalet';
    if (design === 'chalet') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 3.2), woodMat); frame.position.y = 0.32; bed.add(frame);
      for (const sx of [-0.98, 0.98]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.9, 8), woodMat); post.position.set(sx, 0.95, -1.6); bed.add(post); const postF = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.25, 8), woodMat); postF.position.set(sx, 0.62, 1.6); bed.add(postF); }
      for (const y of [0.95, 1.28, 1.6]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.06, 8), woodMat); rail.rotation.z = Math.PI / 2; rail.position.set(0, y, -1.62); bed.add(rail); }
      const foot = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.56, 0.16), woodMat); foot.position.set(0, 0.5, 1.6); bed.add(foot);
      const footRail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.06, 8), woodMat); footRail.rotation.z = Math.PI / 2; footRail.position.set(0, 0.86, 1.6); bed.add(footRail);
    } else if (design === 'canopy') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 3.2), frameMat); frame.position.y = 0.32; bed.add(frame);
      for (const sx of [-1.0, 1.0]) for (const sz of [-1.62, 1.62]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 8), frameMat); post.position.set(sx, 1.65, sz); bed.add(post); }
      for (const sx of [-1.0, 1.0]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.3, 8), frameMat); rail.rotation.x = Math.PI / 2; rail.position.set(sx, 2.98, 0); bed.add(rail); }
      for (const sz of [-1.62, 1.62]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), frameMat); rail.rotation.z = Math.PI / 2; rail.position.set(0, 2.98, sz); bed.add(rail); }
      // 캐노피 커튼 (머리맡 좌우 드레이프 + 윗 발랑스)
      const cMat = fabricMat({ base: B.canopy || '#c9a7f0', accent: '#f3e8ff', kind: 'stripes' }, 1, 2.2);
      for (const sx of [-0.98, 0.98]) for (const k of [0, 1]) { const dr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.34), cMat); dr.position.set(sx, 1.68, -1.45 + k * 0.36 + (sx > 0 ? 0.05 : 0)); dr.rotation.y = 0.25; bed.add(dr); }
      const val = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.3, 0.14), cMat); val.position.set(0, 2.82, -1.64); bed.add(val);
      const valS = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.3, 0.14), cMat); valS.position.set(0, 2.82, 1.64); bed.add(valS);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.12), fabricMat({ base: B.canopy || '#c9a7f0', accent: '#f3e8ff', kind: 'quilt' }, 1.2, 1)); back.position.set(0, 1.05, -1.66); bed.add(back);
    } else if (design === 'modern') {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.36, 3.34), frameMat); platform.position.y = 0.22; bed.add(platform);
      const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.05, 0.16), frameMat); headboard.position.set(0, 0.86, -1.68); bed.add(headboard);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.08, 0.18), std(accent, { roughness: 0.5, metalness: 0.3 })); strip.position.set(0, 1.34, -1.68); bed.add(strip);
      const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.5), fabricMat({ base: accent, accent: '#ffffff', kind: 'stripes' }, 1, 1)); pillow2.position.set(0.05, 1.02, -1.1); pillow2.rotation.x = 0.08; bed.add(pillow2);
    } else if (design === 'retro') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 3.16), std('#3a3330', { roughness: 0.7 })); frame.position.y = 0.46; bed.add(frame);
      for (const sx of [-0.96, 0.96]) for (const sz of [-1.58, 1.58]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 8), frameMat); post.position.set(sx, 1.1, sz); bed.add(post); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), frameMat); knob.position.set(sx, 1.86, sz); bed.add(knob); }
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.05, 8, 22, Math.PI), frameMat); arc.position.set(0, 1.35, -1.58); bed.add(arc);
      const arcF = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.045, 8, 22, Math.PI), frameMat); arcF.position.set(0, 0.98, 1.58); bed.add(arcF);
      for (const y of [1.42, 1.62]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 6), frameMat); bar.rotation.z = Math.PI / 2; bar.position.set(0, y, -1.58); bed.add(bar); }
      const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.5), fabricMat({ base: accent, accent: '#f3d9a4', kind: 'plaid' }, 1, 1)); pillow2.position.set(0.05, 1.02, -1.08); pillow2.rotation.x = 0.07; bed.add(pillow2);
    } else if (design === 'rattan') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.48, 3.2), woodMat); frame.position.y = 0.32; bed.add(frame);
      const headArch = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.11, 8, 24, Math.PI), std(B.frame || '#c9a26b', { roughness: 0.9 })); headArch.position.set(0, 0.86, -1.6); bed.add(headArch);
      const weave = new THREE.Mesh(new THREE.CircleGeometry(0.86, 26), new THREE.MeshStandardMaterial({ map: fabricTexture({ base: '#e3c48f', accent: '#a87c4f', kind: 'plaid' }), roughness: 0.95, side: THREE.DoubleSide })); weave.position.set(0, 0.88, -1.6); bed.add(weave);
      const footArch = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.09, 8, 24, Math.PI), std(B.frame || '#c9a26b', { roughness: 0.9 })); footArch.position.set(0, 0.62, 1.58); bed.add(footArch);
      for (const sx of [-0.97, 0.97]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), woodMat); post.position.set(sx, 1.18, -1.6); bed.add(post); }
      const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.5), fabricMat({ base: accent, accent: '#f3eddc', kind: 'stripes' }, 1, 1)); pillow2.position.set(0.05, 1.02, -1.08); pillow2.rotation.x = 0.07; bed.add(pillow2);
    } else if (design === 'iron') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 3.2), frameMat); frame.position.y = 0.4; bed.add(frame);
      for (const sx of [-0.96, 0.96]) for (const sz of [-1.58, 1.58]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 8), frameMat); post.position.set(sx, 1.1, sz); bed.add(post); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), frameMat); ball.position.set(sx, 1.9, sz); bed.add(ball); }
      const headArch = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.045, 8, 24, Math.PI), frameMat); headArch.position.set(0, 1.28, -1.58); bed.add(headArch);
      const headArch2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 20, Math.PI), frameMat); headArch2.position.set(0, 1.28, -1.58); bed.add(headArch2);
      for (let k = -2; k <= 2; k++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), frameMat); bar.position.set(k * 0.28, 1.32, -1.58); bed.add(bar); }
      const footArch = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.045, 8, 24, Math.PI), frameMat); footArch.position.set(0, 0.86, 1.58); bed.add(footArch);
      const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.5), fabricMat({ base: accent, accent: '#ffffff', kind: 'dots' }, 1, 1)); pillow2.position.set(0.05, 1.02, -1.08); pillow2.rotation.x = 0.07; bed.add(pillow2);
    } else { // mattress: 바닥 매트리스 + 쿠션 + 요정 전구
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.34, 3.4), fabricMat({ base: '#f1e4cc', accent: '#d9c3a0', kind: 'quilt' }, 2, 2.4)); base.position.y = 0.19; bed.add(base);
      for (const sx of [-1.2, 1.24]) { const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 1.1), fabricMat({ base: B.accent || '#d98c4a', accent: '#fff7ea', kind: 'stripes' }, 1, 1)); cushion.position.set(sx, 0.5, 0.3); bed.add(cushion); }
      const headCushion = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 0.22), fabricMat({ base: B.accent || '#d98c4a', accent: '#fff7ea', kind: 'plaid' }, 1.4, 1)); headCushion.position.set(0, 0.86, -1.64); bed.add(headCushion);
      const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.5), fabricMat({ base: accent, accent: '#fff3c4', kind: 'dots' }, 1, 1)); pillow2.position.set(0.05, 1.02, -1.08); pillow2.rotation.x = 0.07; bed.add(pillow2);
      // 머리맡 요정 전구 줄
      for (let i = 0; i < 9; i++) { const x = -0.95 + i * 0.2375, y = 1.62 - Math.sin(i / 8 * Math.PI) * 0.2, col = theme.treeOrn[i % theme.treeOrn.length]; const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); b.position.set(x, y, -1.7); bed.add(b); const s = makeGlow(col, 0.4, x, y, -1.68, 0.8, glowTex, bed); refs.stringBulbs.push({ s, ph: i * 0.7 }); }
    }
    // 베개 + 아이 + 이불 + 인형
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 0.62), sheetMat); pillow.position.set(-0.05, 0.98, -1.06); pillow.rotation.x = 0.06; bed.add(pillow);
    const cb = buildChild(child);
    const childGroup = new THREE.Group(); childGroup.position.set(0.02, 0, -0.72); bed.add(childGroup); childGroup.add(cb.grp);
    const blanketMat = fabricMat({ base: child.blanket || '#5b8def', accent: child.blanketAccent || '#ffe9a8', kind: child.blanketKind || 'knit' }, 1.6, 1.8);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.3, 1.95), blanketMat); blanket.position.set(0, 0.95, 0.36); bed.add(blanket);
    // 이불 주름 느낌: 둥근 주름 3줄 + 접힌 시트
    for (let i = 0; i < 3; i++) { const wr = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 1.5, 4, 8), blanketMat); wr.rotation.z = Math.PI / 2; wr.rotation.y = (i - 1) * 0.12; wr.position.set(0, 1.1 - i * 0.005, 0.05 + i * 0.55); wr.scale.set(1, 1, 0.9); bed.add(wr); }
    const fold = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.33, 0.2), sheetMat); fold.position.set(0, 0.96, -0.58); bed.add(fold);
    // 인형
    const plush = buildPlush(child.plush); plush.position.set(0.68, 1.02, -0.5); plush.scale.setScalar(1.05); bed.add(plush);
    // 접지 그림자
    dotShadow(g, B.x, B.z + 0.05, 3.2, 4.4, 0.55);
    // Zzz 기준점 (아이 머리 위)
    const zzzAnchor = new THREE.Object3D(); zzzAnchor.position.set(0.05, 1.55, -0.72); bed.add(zzzAnchor);
    refs.bed = { bed, blanket, blanketMat, fold, childGroup, plush, zzzAnchor, cb };
    return bed;
  }

  // ── 반려동물 (고양이/강아지) ──
  function buildPet(kind, x, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const parts = { ears: [], tail: null, head: null, body: null, g, kind, y0: 0 };
    if (kind === 'cat') {
      const col = ['#8f97a8', '#e0b27a', '#4a4a55', '#f2ead8'][Math.floor(Math.random() * 4)];
      const m = std(col, { roughness: 0.92 }), dark = std('#e8d9c2', { roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), m); body.scale.set(1.55, 0.78, 0.98); body.position.y = 0.2; g.add(body);
      if (col !== '#f2ead8') for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.2 - i * 0.02, 0.02, 6, 12, Math.PI), dark); st.rotation.y = Math.PI / 2; st.position.set(-0.14 + i * 0.16, 0.33, 0); g.add(st); }
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), m); head.position.set(0.32, 0.36, 0.12); g.add(head);
      for (const sx of [-0.09, 0.09]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 6), m); ear.position.set(0.32 + sx, 0.52, 0.12); ear.rotation.x = sx > 0 ? -0.2 : -0.2; g.add(ear); parts.ears.push(ear); }
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), std('#ff9db0')); nose.position.set(0.47, 0.34, 0.24); g.add(nose);
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 16, Math.PI * 1.1), m); tail.rotation.x = Math.PI / 2; tail.rotation.z = 0.4; tail.position.set(-0.02, 0.12, -0.1); g.add(tail); parts.tail = tail;
      parts.head = head; parts.body = body;
    } else {
      const col = ['#c98a4a', '#8a5a34', '#e8d0a8'][Math.floor(Math.random() * 3)];
      const m = std(col, { roughness: 0.92 }), light = std('#f3e2c7', { roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), m); body.scale.set(1.5, 0.8, 0.95); body.position.y = 0.22; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m); head.position.set(0.34, 0.4, 0.14); g.add(head);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), light); snout.scale.set(1, 0.8, 1.2); snout.position.set(0.5, 0.34, 0.2); g.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), std('#2a1c16')); nose.position.set(0.6, 0.36, 0.24); g.add(nose);
      for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), std('#7a4a26', { roughness: 0.9 })); ear.scale.set(0.45, 1.1, 0.75); ear.position.set(0.3, 0.4, 0.14 + sx * 0.17); ear.rotation.x = sx * 0.2; g.add(ear); parts.ears.push(ear); }
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m); tail.scale.set(1.3, 0.55, 0.55); tail.position.set(-0.42, 0.3, 0); tail.rotation.z = 0.7; g.add(tail); parts.tail = tail;
      parts.head = head; parts.body = body;
    }
    dotShadow(g, 0, 0.05, 1.1, 0.7, 0.5, 0.012);
    return parts;
  }

  // ── 소파에 앉아 있는 가족 실루엣 (부모님) ──
  function buildFamily(theme, g, sofa, refs) {
    const fam = new THREE.Group(); sofa.add(fam);
    const col = theme.id === 'space' ? '#3b4a8a' : theme.id === 'lavender' ? '#7a6aa8' : '#5a4a6a';
    const m = std(col, { roughness: 0.9 }), skin = std('#c98b6a', { roughness: 0.85 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.7, 12), m); torso.position.set(0.5, 1.25, 0.05); fam.add(torso);
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), m); shoulders.scale.set(1.15, 0.55, 0.6); shoulders.position.set(0.5, 1.58, 0.05); fam.add(shoulders);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), skin); head.position.set(0.5, 1.86, 0.02); fam.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 10), std('#3b2a20', { roughness: 0.9 })); hair.scale.set(1.03, 1.0, 1.03); hair.position.set(0.5, 1.9, -0.03); fam.add(hair);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), std('#3b2a20', { roughness: 0.9 })); bun.position.set(0.5, 2.1, -0.14); fam.add(bun);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.6, 8), m); arm.rotation.z = -1.2; arm.position.set(0.08, 1.3, 0.15); fam.add(arm);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.11, 10), std('#f7f7fb', { roughness: 0.5 })); mug.position.set(-0.22, 1.42, 0.22); fam.add(mug);
    refs.family = { fam, head, arm, mug };
    return fam;
  }

  // ── 벽 액자 ──
  function buildFrames(theme, g) {
    for (const f of theme.frames) {
      const frameMat = std(theme.id === 'space' ? '#c9d4ff' : theme.id === 'brick' ? '#3a241c' : '#f6c14b', { metalness: 0.45, roughness: 0.4 });
      const w = f.kind === 'family' ? 0.72 : 0.6, h = f.kind === 'family' ? 0.62 : 0.76;
      const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), frameMat); fr.position.set(f.x, f.y, -3.94); g.add(fr);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: artPictureTexture(f.kind, f.seed), roughness: 0.7 })); pic.position.set(f.x, f.y, -3.905); g.add(pic);
    }
  }

  // ── 소품 데코 ──
  function buildDecor(theme, g, refs, sofa) {
    const list = theme.decor || [];
    const addPlant = (x, z, sc = 1, seed = 1) => {
      const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(sc); g.add(p);
      const potCol = ['#c97b5a', '#e9e2cf', '#8fa9c9', '#d9b45a'][seed % 4];
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 12), std(potCol, { roughness: 0.85 })); pot.position.y = 0.21; p.add(pot);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 12), std(potCol, { roughness: 0.85 })); rim.position.y = 0.42; p.add(rim);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12), std('#4a3424', { roughness: 0.95 })); soil.position.y = 0.44; p.add(soil);
      const rnd = mulberry32(100 + seed * 31);
      const leafCols = ['#2f8f5b', '#3fa86e', '#4e9a5f', '#2a7a4d'];
      const stems = 5 + Math.floor(rnd() * 3);
      for (let i = 0; i < stems; i++) {
        const a = i / stems * 6.28 + rnd(), h = 0.55 + rnd() * 0.55;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, h, 6), std('#3a7a4f', { roughness: 0.8 })); stem.position.set(Math.cos(a) * 0.08, 0.44 + h / 2, Math.sin(a) * 0.08); stem.rotation.z = Math.cos(a) * 0.35; stem.rotation.x = -Math.sin(a) * 0.35; p.add(stem);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16 + rnd() * 0.08, 8, 6), std(leafCols[i % 4], { roughness: 0.8 })); leaf.scale.set(1, 0.35, 0.7); leaf.position.set(Math.cos(a) * 0.3, 0.44 + h, Math.sin(a) * 0.3); leaf.rotation.y = a; leaf.rotation.z = 0.4; p.add(leaf);
      }
      dotShadow(g, x, z, 1.0 * sc, 0.9 * sc, 0.5);
      return p;
    };
    const addShelf = (x, y, z, toys = true) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.5), std(theme.trim === '#ffffff' ? '#c9a26b' : '#7a4a26', { roughness: 0.85 })); shelf.position.set(x, y, z); g.add(shelf);
      const rnd = mulberry32(7 + x * 3);
      const cols = ['#e63946', '#2aa876', '#3a86ff', '#9b5de5', '#ff8c1a', '#ffd166'];
      for (let i = 0; i < 5; i++) {
        const w = 0.22 + rnd() * 0.14, h = 0.3 + rnd() * 0.28;
        const isBox = toys && rnd() > 0.4;
        const obj = isBox ? new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.26), std(cols[i % 6], { roughness: 0.7 })) : new THREE.Mesh(new THREE.SphereGeometry(w * 0.7, 8, 6), std(cols[(i + 2) % 6], { roughness: 0.7 }));
        obj.position.set(x - 0.95 + i * 0.47, y + 0.09 + h * 0.5, z + 0.02); g.add(obj);
      }
    };
    let pi = 0;
    for (const d of list) {
      if (d === 'plant') {
        const ts = theme.treeSide === 'left' ? 1 : -1;
        const spots = [[-4.8, 3.05], [4.8, 3.05], [-0.15, -3.45], [ts * 2.55, 3.0], [ts * 1.0, -2.3], [-ts * 2.6, 2.95]];
        const s = spots[pi++ % spots.length]; addPlant(s[0], s[1], 0.85 + (pi % 3) * 0.12, pi);
      } else if (d === 'plantBig') {
        addPlant(theme.treeSide === 'left' ? 4.85 : -4.85, -1.2, 1.5, 41);
      } else if (d === 'plantHang') {
        const hx = theme.treeSide === 'left' ? 0.5 : -0.5; const p = new THREE.Group(); p.position.set(hx, 4.5, 0.4); g.add(p);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.3, 4), std('#c9b48a')); rope.position.y = 0.65; p.add(rope);
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.26, 10), std('#e9e2cf', { roughness: 0.8 })); p.add(pot);
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), std('#3fa86e', { roughness: 0.8 })); leaf.scale.set(0.7, 1.3, 0.45); leaf.position.set(Math.cos(a) * 0.2, -0.1 - (i % 3) * 0.12, Math.sin(a) * 0.2); p.add(leaf); }
      } else if (d === 'shelf') {
        addShelf(theme.treeSide === 'left' ? 4.2 : -4.2, 3.1, -3.8, true);
      } else if (d === 'shelfVinyl') {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.5), std('#3a241c', { roughness: 0.85 })); shelf.position.set(-3.6, 2.7, -3.8); g.add(shelf);
        for (let i = 0; i < 6; i++) { const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), std(['#e63946', '#2a9d8f', '#ffd166', '#c77dff', '#f4a261', '#457b9d'][i], { roughness: 0.6 })); rec.position.set(-4.6 + i * 0.4, 2.99, -3.8); rec.rotation.x = 0.12; g.add(rec); }
      } else if (d === 'bookshelf') {
        const bx = 0.55; const bs = new THREE.Group(); bs.position.set(bx, 0, -3.82); g.add(bs);
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.9, 0.42), std('#8a5a34', { roughness: 0.85 })); body.position.y = 1.45; bs.add(body);
        const rnd = mulberry32(88);
        for (let r = 0; r < 4; r++) {
          const sy = 0.55 + r * 0.68;
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.07, 0.4), std('#5a3a1e', { roughness: 0.85 })); shelf.position.set(0, sy, 0.05); bs.add(shelf);
          let cx = -0.9;
          while (cx < 0.85) { const bw = 0.07 + rnd() * 0.07, bh = 0.32 + rnd() * 0.2; const col = ['#e63946', '#2aa876', '#3a86ff', '#9b5de5', '#ff8c1a', '#ffd166', '#f7f7fb', '#2ec4b6'][Math.floor(rnd() * 8)]; const bk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.28), std(col, { roughness: 0.75 })); bk.position.set(cx + bw / 2, sy + 0.04 + bh / 2, 0.1); bs.add(bk); cx += bw + 0.015; }
        }
        dotShadow(g, bx, -3.5, 2.4, 1.0, 0.45);
      } else if (d === 'garland') {
        const cols = theme.treeOrn;
        for (let i = 0; i < 11; i++) { const u = i / 10, x = -4.6 + u * 9.2, y = 4.22 - Math.sin(u * Math.PI) * 0.5; const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], emissive: cols[i % cols.length], emissiveIntensity: 0.5, roughness: 0.4 })); star.position.set(x, y, -3.88); g.add(star); }
      } else if (d === 'rocketModel') {
        const rk = new THREE.Group(); rk.position.set(2.35, 0.9, -3.4); rk.scale.setScalar(1.1); g.add(rk);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.66, 12), std('#f7f7fb', { roughness: 0.45 })); body.position.y = 0.4; rk.add(body);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 12), std('#ff5a4f', { roughness: 0.45 })); nose.position.y = 0.88; rk.add(nose);
        const windowM = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std('#5ad1ff', { roughness: 0.3 })); windowM.position.set(0, 0.5, 0.16); rk.add(windowM);
        for (let i = 0; i < 3; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.2), std('#ff5a4f', { roughness: 0.5 })); const a = i / 3 * 6.28; fin.position.set(Math.cos(a) * 0.2, 0.18, Math.sin(a) * 0.2); fin.rotation.y = -a; rk.add(fin); }
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 14), std('#c9d4ff', { metalness: 0.4, roughness: 0.4 })); stand.position.y = 0.03; rk.add(stand);
      } else if (d === 'planetMobile') {
        const pm = new THREE.Group(); pm.position.set(2.4, 4.4, -2.2); g.add(pm);
        const cols = ['#ff9f6c', '#7bdff2', '#c9a7f0', '#ffd166', '#ff8fab'];
        for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4, y = -0.3 - (i % 2) * 0.4; const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0 + i * 0.14, 4), std('#c9d4ff')); string.position.set(x, 0.5 + (i % 2) * 0.2, 0); pm.add(string); const pl = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.04, 10, 8), std(cols[i], { roughness: 0.55 })); pl.position.set(x, y, 0); pm.add(pl); if (i === 1) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 18), std('#ffe066')); ring.position.copy(pl.position); ring.rotation.x = 1.1; pm.add(ring); } }
      } else if (d === 'clock') {
        const cl = new THREE.Group(); cl.position.set(0.55, 3.35, -3.9); g.add(cl);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 24), std('#3a241c', { roughness: 0.6 })); cl.add(rim);
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), std('#fff7e6', { roughness: 0.7 })); face.position.z = 0.01; cl.add(face);
        const hh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.02), std('#2a1c16')); hh.position.set(0.04, 0.05, 0.03); hh.rotation.z = -0.8; cl.add(hh);
        const mh = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.02), std('#2a1c16')); mh.position.set(-0.04, 0.07, 0.035); mh.rotation.z = 0.5; cl.add(mh); refs.clockHand = mh;
      } else if (d === 'globe') {
        const gl = new THREE.Group(); gl.position.set(2.0, 0, -3.25); g.add(gl);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 12), std('#8a5a34', { roughness: 0.7 })); stand.position.y = 0.05; gl.add(stand);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), std('#c9a26b')); pole.position.y = 0.33; gl.add(pole);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), std('#4e9a8f', { roughness: 0.6 })); ball.position.y = 0.72; gl.add(ball);
        const land = new THREE.Mesh(new THREE.SphereGeometry(0.262, 10, 8), std('#7ed6a5', { roughness: 0.7, transparent: true, opacity: 0.9 })); land.scale.set(0.9, 0.6, 0.7); land.position.set(0.05, 0.76, 0.02); gl.add(land);
      } else if (d === 'beamCeil') {
        // 다락방 경사 천장 들보 느낌 (양옆 벽 위 대각 빔)
        for (const sx of [-1, 1]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 8.2), std('#6b4a2b', { roughness: 0.9 })); beam.position.set(sx * 3.1, 4.55, 0.2); beam.rotation.z = sx * -0.42; g.add(beam); }
        for (let i = 0; i < 4; i++) { const rafter = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.24, 0.26), std('#6b4a2b', { roughness: 0.9 })); rafter.position.set(0, 4.52, -3.2 + i * 2.0); g.add(rafter); }
      }
    }
    return { addPlant };
  }

  // ── 램프 ──
  function buildLamp(theme, g, refs) {
    const L = theme.lamp; const lamp = new THREE.Group(); lamp.position.set(L.x, 0, L.z); g.add(lamp);
    const glowCol = L.color;
    if (L.type === 'table') {
      const woodMat = std(theme.id === 'mint' ? '#d9c2a0' : '#7a4a26', { roughness: 0.82 });
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.54), woodMat); stand.position.set(L.x, 0.31, L.z); g.add(stand);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.22, 10), std('#f6c14b', { metalness: 0.6, roughness: 0.35 })); base.position.set(L.x, 0.73, L.z); g.add(base);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe9c4', emissive: glowCol, emissiveIntensity: 1.6, roughness: 0.6, side: THREE.DoubleSide })); shade.position.set(L.x, 1.0, L.z); g.add(shade);
      refs.lampGlow = makeGlow(glowCol, 2.2, L.x, 1.02, L.z, 0.72, glowTex, g);
      lampLight.position.set(L.x, 1.1, L.z + 0.3); lampLight.color.set(glowCol); lampLight.intensity = 13;
    } else if (L.type === 'floor') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.08, 12), std('#3a3030', { metalness: 0.4, roughness: 0.5 })); base.position.set(L.x, 0.04, L.z); g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 8), std('#b08a4a', { metalness: 0.5, roughness: 0.4 })); pole.position.set(L.x, 0.95, L.z); g.add(pole);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.42, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: glowCol, emissiveIntensity: 1.5, roughness: 0.7, side: THREE.DoubleSide })); shade.position.set(L.x, 2.0, L.z); g.add(shade);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), std('#b08a4a', { roughness: 0.5, metalness: 0.4 })); top.rotation.x = -Math.PI / 2; top.position.set(L.x, 2.21, L.z); g.add(top);
      refs.lampGlow = makeGlow(glowCol, 2.8, L.x, 1.98, L.z, 0.72, glowTex, g);
      dotShadow(g, L.x, L.z, 0.9, 0.9, 0.45);
      lampLight.position.set(L.x, 2.0, L.z); lampLight.color.set(glowCol); lampLight.intensity = 16;
    } else { // lantern: 천장에 매단 종이/유리 랜턴
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 4), std('#c9b48a')); rope.position.set(L.x, 3.95, L.z); g.add(rope);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.14, 12), std(theme.trim === '#ffffff' ? '#c9a26b' : theme.trim, { roughness: 0.6 })); cap.position.set(L.x, 3.22, L.z); g.add(cap);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: glowCol, emissiveIntensity: 1.35, roughness: 0.75, transparent: true, opacity: 0.96 })); body.scale.set(1, 1.1, 1); body.position.set(L.x, 2.95, L.z); g.add(body);
      for (let i = 0; i < 4; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.3 - Math.abs(i - 1.5) * 0.06, 0.012, 6, 18), std(theme.trim === '#ffffff' ? '#c9a26b' : theme.trim, { roughness: 0.6 })); rib.rotation.x = Math.PI / 2; rib.position.set(L.x, 2.75 + i * 0.13, L.z); g.add(rib); }
      refs.lampGlow = makeGlow(glowCol, 2.6, L.x, 2.95, L.z, 0.66, glowTex, g);
      lampLight.position.set(L.x, 2.9, L.z); lampLight.color.set(glowCol); lampLight.intensity = 15;
    }
  }

  // ── 방 전체 구성 ──
  function setTheme(themeIdx, opts) {
    clearRoom();
    const theme = ROOM_THEMES[((themeIdx % ROOM_THEMES.length) + ROOM_THEMES.length) % ROOM_THEMES.length];
    const g = new THREE.Group(); scene.add(g);
    const refs = { stringBulbs: [], theme };
    room = { group: g, theme, refs };

    // 바닥
    const floorTex = cloneMap(woodTexture(theme.floor.base, theme.floor.line, theme.floor.planks, 512), 3, 2.4);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 9.2), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.1); g.add(floor);
    // 벽
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.7, 0.25), makeWallMat(theme.wall, theme.wallRepeat[0], theme.wallRepeat[1])); backWall.position.set(0, 2.35, -4.1); g.add(backWall);
    const wainMat = std(theme.wainscot, { roughness: 0.86 });
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.95, 0.32), wainMat); wainscot.position.set(0, 0.48, -4.0); g.add(wainscot);
    const wainTop = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.1, 0.4), std(theme.trim, { roughness: 0.75 })); wainTop.position.set(0, 0.98, -4.0); g.add(wainTop);
    const sideMat = makeWallMat(theme.wall, theme.wallRepeat[0] * 0.6, theme.wallRepeat[1]);
    for (const sx of [-5.75, 5.75]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.7, 7.2), sideMat); sw.position.set(sx, 2.35, -0.5); g.add(sw); }
    const trimMat = std(theme.trim, { roughness: 0.8 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.22, 0.3), trimMat); beam.position.set(0, 3.95, -3.9); g.add(beam);

    // 러그 · 창문 · 난로 · 트리 · 소파 · 탁자 · 침대 · 램프 · 액자 · 소품
    buildRug(theme, g);
    buildWindow(theme, g, refs);
    buildFire(theme, g, refs);
    const treeX = theme.treeSide === 'left' ? -3.85 : 3.85, treeZ = -2.75;
    buildTree(theme, g, treeX, treeZ, refs);
    zone.x = theme.treeSide === 'left' ? -2.3 : 2.3; zone.z = -1.35;
    zoneGroup.position.set(zone.x, 0.07, zone.z);
    const sofa = buildSofa(theme, g);
    buildTable(theme, g);
    buildBed(theme, g, opts.child || {}, opts, refs);
    buildLamp(theme, g, refs);
    buildFrames(theme, g);
    const decorRes = buildDecor(theme, g, refs, sofa);

    // 벽난로 불씨 위치
    refs.sparkPos = { x: theme.fire.x, y: 0.8, z: -3.2 };
    refs.fireIntensity = 44;
    fireLight.intensity = 44;
    roomLight.color.set(theme.id === 'space' ? '#cfe0ff' : '#ffd9b0');
    roomLight.intensity = theme.id === 'space' ? 24 : 26;

    // 문 + 매트 (침대 반대쪽 벽)
    const doorSide = theme.bed.x > 0 ? -1 : 1;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 1.05), std(theme.id === 'nordic' ? '#f7f4ee' : theme.id === 'lavender' ? '#e9def7' : '#6b3e26', { roughness: 0.8 })); door.position.set(doorSide * 5.6, 1.15, 1.45); g.add(door);
    const doorWreath = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 16), std('#2e8b57', { roughness: 0.8 })); doorWreath.position.set(doorSide * 5.5, 1.6, 1.45); doorWreath.rotation.y = Math.PI / 2; g.add(doorWreath);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), std('#ffd166', { metalness: 0.8, roughness: 0.3 })); doorKnob.position.set(doorSide * 5.5, 1.05, 1.85); g.add(doorKnob);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 0.7), std(theme.rug.cols[0], { roughness: 0.95 })); mat.position.set(doorSide * 4.85, 0.035, 1.45); g.add(mat);

    // 천장 줄전구 (테마 색 조합)
    addBulbLine(g, -5.0, 5.0, 15, 3.72, -3.92, theme.treeOrn, 0.35, refs);

    // 반려동물 (러그/침대 발치에서 웅크려 자는 고양이·강아지)
    refs.pet = null;
    if (opts.pet === 'cat' || opts.pet === 'dog') {
      let px, pz, pry;
      if (Math.random() < 0.55) { px = theme.rug.x + (Math.random() - 0.5) * 0.8; pz = theme.rug.z + 0.9 + Math.random() * 0.3; pry = Math.random() * 1.2 - 0.6; }
      else { px = theme.bed.x + (theme.bed.x > 0 ? -1.35 : 1.35); pz = theme.bed.z + 1.5; pry = theme.bed.x > 0 ? 0.6 : -0.6; }
      if (opts.petX !== undefined) { px = opts.petX; pz = opts.petZ; pry = opts.petRy || 0; }
      const pet = buildPet(opts.pet, px, pz, pry); g.add(pet.g); refs.pet = pet;
    }
    // 소파에 앉아 있는 가족 실루엣
    refs.family = null;
    if (opts.family) buildFamily(theme, g, sofa, refs);

    // 방 안 접지 그림자(방 전체 은은한 비네트)
    dotShadow(g, 0, 0.2, 12.5, 8.6, 0.12, 0.008);
    return theme;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 입장·조작·업데이트
  // ═══════════════════════════════════════════════════════════════════════
  function applyThirdCamera() {
    camera.position.copy(third.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(third.look);
    if (curFov !== third.fov) { camera.fov = third.fov; curFov = third.fov; camera.updateProjectionMatrix(); }
  }
  function setThirdSpec(fov, px, py, pz, lx, ly, lz) { third.fov = fov; third.pos.set(px, py, pz); third.look.set(lx, ly, lz); }

  function burstSoot(x, y, z, n = 8) {
    for (let i = 0; i < n; i++) spawnPuff(x + (Math.random() - 0.5) * 0.9, y + Math.random() * 0.5, z + 0.1 + Math.random() * 0.5, { color: i % 3 === 0 ? '#efe7da' : '#8f8478', opacity: 0.7, life: 0.95 + Math.random() * 0.3, vx: (Math.random() - 0.5) * 1.4, vy: 0.5 + Math.random() * 0.9, vz: 0.5 + Math.random() * 0.9, size0: 0.6, size1: 2.3 });
  }
  function burstSnow(x, y, z, n = 12) {
    for (let i = 0; i < n; i++) sparks.spawn(x + (Math.random() - 0.5) * 1.3, y + (Math.random() - 0.5) * 0.9, z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 1.6, (Math.random() - 0.2) * 2.4, Math.random() < 0.5 ? '#ffffff' : '#cfe6ff', 0.9 + Math.random() * 0.8, 0.9, 2.0, 1.0);
  }

  function enter(opts = {}) {
    const theme = setTheme(opts.themeIdx || 0, opts);
    walkMoving = false; hasGift = true; placedPop = 0;
    if (placedGift) { scene.remove(placedGift); placedGift = null; }
    zoneGroup.visible = true;
    sparks.clear();
    for (const p of puffs) { p.life = 0; p.sp.visible = false; }
    placeAnim = null;
    const paper = opts.paper !== undefined ? opts.paper : 0, ribbon = opts.ribbon || '#ffd166';
    setCarriedGift(paper, ribbon); setFpGift(paper, ribbon);
    if (carriedGift) carriedGift.visible = true;
    if (fpGift) fpGift.visible = true;
    santa.visible = true;
    const u = santa.userData;
    santa.scale.setScalar(0.82); santa.rotation.set(0, 0, 0); santa.position.set(0.5, 0, 2.45); santa.rotation.y = Math.PI;
    u.upper.rotation.x = 0; u.body.position.y = 0; u.body.rotation.x = 0;
    u.legs[0].rotation.x = 0; u.legs[1].rotation.x = 0;
    u.arms[0].rotation.x = -1.12; u.arms[1].rotation.x = -1.12;
    u.hatGrp.rotation.x = 0;
    landing = null;
    if (opts.landing === 'chimney' || opts.landing === 'window') {
      landing = { type: opts.landing, t: 0, dur: opts.landing === 'chimney' ? 0.98 : 1.16, ev: {}, theme };
      if (opts.landing === 'chimney') {
        // 굴뚝 → 벽난로 앞 착지 (난로 위치에 맞춰)
        santa.position.set(theme.fire.x, 3.5, -2.7); santa.rotation.y = 0;
        u.arms[0].rotation.x = -2.5; u.arms[1].rotation.x = -2.5;
      } else {
        santa.position.set(theme.window.x, 1.9, -4.15); santa.rotation.y = 0;
      }
    }
    fpRig.visible = view === 'first' && !landing;
    applyThirdCamera();
    return theme;
  }

  function placeGift(paperIdx, ribbonHex) {
    if (placedGift) { scene.remove(placedGift); placedGift = null; }
    placedGift = createPatternGift(paperIdx, ribbonHex, 0.62);
    placedGift.position.set(zone.x + 0.18, 0.02, zone.z - 0.18);
    placedGift.rotation.y = 0.5; placedGift.scale.setScalar(0.01); placedGift.visible = false;
    scene.add(placedGift); placedPop = 0;
    zoneGroup.visible = false;
    placeAnim = { t: 0, dur: 0.78, burst: false };
    if (carriedGift) carriedGift.visible = true;
    if (fpGift) fpGift.visible = true;
  }

  function updateLanding(dt, t) {
    const L = landing, u = santa.userData;
    const th = L.theme || ROOM_THEMES[0];
    L.t += dt;
    const k = Math.min(1, L.t / L.dur);
    if (L.type === 'chimney') {
      const fx = th.fire.x, fz = th.fire.style === 'stove' ? -2.55 : -2.55;
      if (!L.ev.puffStart) {
        L.ev.puffStart = true;
        burstSoot(fx, 1.4, -3.0, 10); burstSoot(fx, 2.1, -2.9, 6);
        sparks.burst(fx, 1.3, -3.0, { count: 22, colors: ['#ffb347', '#ff7a1a', '#ffd166', '#c9b8a4'], speed: 3.2, up: 3.2, size: 0.9, life: 0.8, gravity: 3 });
      }
      if (k < 0.55) {
        const p = k / 0.55; const e = p * p;
        santa.position.set(fx, lerpN(3.5, 0, e), lerpN(-2.7, fz, p));
        santa.rotation.y = lerpN(0.5, 0.12, p);
        santa.scale.set(0.82 * (1 - 0.14 * p), 0.82 * (1 + 0.1 * p), 0.82 * (1 - 0.14 * p));
        u.arms[0].rotation.x = -2.5 + p * 0.4; u.arms[1].rotation.x = -2.5 + p * 0.4;
        u.upper.rotation.x = -0.15 + p * 0.35;
        u.legs[0].rotation.x = -0.35 * p; u.legs[1].rotation.x = 0.3 * p;
      } else if (k < 0.82) {
        const p = (k - 0.55) / 0.27; const sq = Math.sin(p * Math.PI);
        santa.position.set(fx, Math.sin(p * Math.PI) * 0.22, fz);
        santa.rotation.y = 0.12;
        santa.scale.set(0.82 * (1 + 0.2 * sq), 0.82 * (1 - 0.26 * sq), 0.82 * (1 + 0.2 * sq));
        u.arms[0].rotation.x = -2.1 + p * 1.4; u.arms[1].rotation.x = -2.1 + p * 1.4;
        u.upper.rotation.x = 0.2 * sq; u.hatGrp.rotation.x = -0.3 * sq;
        u.legs[0].rotation.x = 0; u.legs[1].rotation.x = 0;
        if (!L.ev.landPuff) { L.ev.landPuff = true; burstSoot(fx, 0.25, -2.45, 8); sparks.burst(fx, 0.4, -2.5, { count: 26, colors: ['#ffd166', '#fff3b0', '#ff9f1c', '#ffffff'], speed: 4.2, up: 3.2, size: 1.0, life: 0.9, gravity: 3 }); }
      } else {
        const p = (k - 0.82) / 0.18;
        santa.position.set(fx, 0, fz); santa.rotation.y = 0.12;
        santa.scale.setScalar(0.82);
        u.arms[0].rotation.x = lerpN(-0.7, -1.12, p); u.arms[1].rotation.x = lerpN(-0.7, -1.12, p);
        u.upper.rotation.x = lerpN(0.1, 0, p); u.hatGrp.rotation.x = 0;
      }
      if (k >= 1) finishLanding(0.12);
    } else {
      const wx = th.window.x;
      if (k < 0.42) {
        const p = k / 0.42; const e = easeInOutQuad(p);
        santa.position.set(wx, lerpN(1.9, 1.3, e), lerpN(-4.15, -3.25, e));
        santa.rotation.y = 0;
        u.upper.rotation.x = 0.95; u.body.rotation.x = 0;
        const w2 = Math.sin(t * 16) * 0.32;
        u.arms[0].rotation.x = -1.3 + w2; u.arms[1].rotation.x = -1.3 - w2;
        u.legs[0].rotation.x = 0.3 + w2 * 0.7; u.legs[1].rotation.x = 0.3 - w2 * 0.7;
        santa.scale.setScalar(0.82 * (1 - 0.1 * p));
        if (!L.ev.snow) { L.ev.snow = true; burstSnow(wx, 1.55, -3.55, 16); spawnPuff(wx, 1.6, -3.5, { color: '#eef4ff', opacity: 0.55, life: 0.8, vy: 0.4, vz: 0.9, size0: 0.5, size1: 1.8 }); }
      } else if (k < 0.8) {
        const p = (k - 0.42) / 0.38; const e = easeInOutQuad(p);
        santa.position.set(lerpN(wx, wx + 0.15, p), 1.3 * (1 - e) + Math.sin(p * Math.PI) * 0.9, lerpN(-3.25, -2.5, e));
        santa.rotation.y = lerpN(0, 0.3, p);
        santa.scale.setScalar(0.82);
        u.upper.rotation.x = 0.95 * (1 - p);
        const w2 = Math.sin(t * 14) * 0.4 * (1 - p);
        u.arms[0].rotation.x = -1.3 + w2 + p * 0.2; u.arms[1].rotation.x = -1.3 - w2 + p * 0.2;
        u.legs[0].rotation.x = (0.3 + p * 0.4); u.legs[1].rotation.x = 0.3 * (1 - p);
      } else {
        const p = (k - 0.8) / 0.2; const sq = Math.sin(p * Math.PI);
        santa.position.set(wx + 0.15, 0, -2.5); santa.rotation.y = 0.3;
        santa.scale.set(0.82 * (1 + 0.14 * sq), 0.82 * (1 - 0.18 * sq), 0.82 * (1 + 0.14 * sq));
        u.upper.rotation.x = 0.1 * sq; u.hatGrp.rotation.x = -0.2 * sq;
        u.arms[0].rotation.x = -1.1; u.arms[1].rotation.x = -1.1;
        u.legs[0].rotation.x = 0; u.legs[1].rotation.x = 0;
        if (!L.ev.landPuff) { L.ev.landPuff = true; burstSnow(wx + 0.15, 0.3, -2.5, 12); spawnPuff(wx + 0.15, 0.2, -2.45, { color: '#eef4ff', opacity: 0.5, life: 0.8, vy: 0.5, vx: 0.4, size0: 0.5, size1: 2.0 }); sparks.burst(wx + 0.15, 0.4, -2.5, { count: 16, colors: ['#ffd166', '#fff3b0', '#ffffff'], speed: 3.2, up: 2.4, size: 0.9, life: 0.8, gravity: 2.6 }); }
      }
      if (k >= 1) finishLanding(0.3);
    }
  }
  function finishLanding(finalYaw) {
    landing = null;
    const u = santa.userData;
    santa.scale.setScalar(0.82);
    santa.rotation.set(0, finalYaw, 0);
    u.upper.rotation.x = 0; u.body.rotation.x = 0; u.body.position.y = 0;
    u.legs[0].rotation.x = 0; u.legs[1].rotation.x = 0;
    u.arms[0].rotation.x = -1.12; u.arms[1].rotation.x = -1.12;
    u.hatGrp.rotation.x = 0;
    fpRig.visible = view === 'first';
    santa.visible = !(view === 'first');
  }

  function update(dt, t) {
    const R = room; const refs = R ? R.refs : null;
    // 불꽃 일렁임
    const fl = 0.82 + Math.sin(t * 9.3) * 0.12 + Math.sin(t * 15.7) * 0.06;
    if (refs && refs.fire) {
      fireLight.intensity = refs.fireIntensity * fl;
      const fg = refs.fire.fireGlow;
      if (fg) { fg.material.opacity = 0.55 + fl * 0.24; fg.scale.setScalar(3.4 + Math.sin(t * 8) * 0.18); }
      refs.fire.flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 11 + i * 2) * 0.12, 0.86 + Math.sin(t * 9 + i * 1.7) * 0.2, 1 + Math.cos(t * 10 + i) * 0.12); f.rotation.z = Math.sin(t * 7 + i) * 0.1; });
      if (refs.fire.cFlame) refs.fire.cFlame.scale.set(1, 0.85 + Math.sin(t * 12) * 0.2, 1);
    }
    if (refs && refs.tree) {
      refs.tree.tStar.rotation.y = t * 0.9; refs.tree.tStarGlow.material.opacity = 0.75 + Math.sin(t * 2.4) * 0.18;
      for (const o of refs.tree.ornSprites) o.s.material.opacity = 0.5 + 0.32 * Math.sin(t * 2.8 + o.ph);
    }
    if (refs) for (const sb of refs.stringBulbs) sb.s.material.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.6 + sb.ph));
    if (refs && refs.lampGlow) refs.lampGlow.material.opacity = 0.66 + Math.sin(t * 2.1) * 0.05;
    if (refs && refs.moonGlow) refs.moonGlow.material.opacity = 0.2 + Math.sin(t * 1.3) * 0.045;
    if (refs && refs.windowFx) for (const fx of refs.windowFx) { const p = (t * fx.sp + fx.ph) % 1; fx.s.position.y = fx.y0 + 0.25 - p * 1.6; fx.s.material.opacity = Math.sin(p * Math.PI) * 0.9; }
    if (zoneGroup.visible) {
      const pulse = 1 + Math.sin(t * 4.5) * 0.07; zoneRing.scale.setScalar(pulse); zoneRing2.scale.setScalar(2 - pulse);
      zoneIcon.position.y = 1.25 + Math.sin(t * 2.6) * 0.12;
      zoneGlow.material.opacity = 0.45 + Math.sin(t * 4.5) * 0.14;
    }
    // 자고 있는 아이: 숨쉬는 이불·머리 + 가끔 따뜻하게 뒤척임
    if (refs && refs.bed) {
      const B = refs.bed;
      const br = Math.sin(t * 1.25) * 0.5 + 0.5;
      const turn = (() => { const p = (t % 8.2) / 1.5; if (p > 1) return 0; return Math.sin(p * Math.PI); })();
      B.blanket.scale.y = 1 + br * 0.22; B.blanket.position.y = 0.95 + br * 0.028 + turn * 0.012;
      B.blanket.scale.x = 1 + turn * 0.035;
      B.fold.position.y = 0.96 + br * 0.03; B.fold.position.x = turn * 0.05;
      B.childGroup.position.y = br * 0.012; B.childGroup.rotation.z = Math.sin(t * 0.45) * 0.025 + turn * 0.06;
      B.childGroup.rotation.y = Math.sin(t * 0.31) * 0.04;
      B.plush.rotation.z = Math.sin(t * 1.1) * 0.05 + turn * 0.08;
      // Zzz
      B.zzzAnchor.getWorldPosition(tmpV);
      for (let i = 0; i < zzz.length; i++) {
        const ph = ((t * 0.34 + i * 0.25) % 1);
        const s = zzz[i];
        s.position.set(tmpV.x + 0.05 + Math.sin(ph * 6.28 + i) * 0.22 + ph * 0.35, tmpV.y + 0.02 + ph * 1.25, tmpV.z + 0.3);
        const sc = 0.28 + ph * 0.42; s.scale.set(sc, sc, 1);
        s.material.opacity = Math.sin(Math.PI * ph) * 0.92;
      }
    } else for (const s of zzz) s.material.opacity = 0;
    // 반려동물 숨쉬기
    if (refs && refs.pet) {
      const p = refs.pet; const br = Math.sin(t * 1.5 + 0.5);
      p.g.scale.set(1 - br * 0.012, 1 + br * 0.05, 1 + br * 0.02);
      if (p.head) { p.head.rotation.z = Math.sin(t * 0.7) * 0.05; p.head.position.y = (p.kind === 'cat' ? 0.36 : 0.4) + br * 0.012; }
      p.ears.forEach((e, i) => { const tw = Math.max(0, Math.sin(t * 0.9 + i * 2.1)) ** 12; e.rotation.z = (i ? 1 : -1) * tw * 0.35; });
      if (p.tail) p.tail.rotation.y = Math.sin(t * 0.9) * 0.12;
    }
    // 가족 실루엣 살짝 움직임
    if (refs && refs.family) { const f = refs.family; f.head.rotation.z = Math.sin(t * 0.6) * 0.05; f.head.position.y = 1.86 + Math.sin(t * 1.1) * 0.01; f.arm.rotation.z = -1.2 + Math.sin(t * 0.8) * 0.04; }
    if (refs && refs.clockHand) refs.clockHand.rotation.z = 0.5 + t * 0.05;
    // 놓은 선물 팝
    if (placedGift && placedPop < 1) { placedPop = Math.min(1, placedPop + dt * 3.4); placedGift.scale.setScalar(Math.max(0.01, easeOutBack(placedPop))); }
    // 퍼프
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt; if (p.life <= 0) { p.sp.visible = false; continue; }
      const f = 1 - p.life / p.maxLife;
      p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
      p.sp.scale.setScalar(p.size0 + (p.size1 - p.size0) * f);
      p.sp.material.opacity = p.op * Math.min(1, (1 - f) * 1.6) * Math.min(1, f * 6 + 0.25);
    }

    // 산타 애니메이션
    const u = santa.userData;
    if (landing) updateLanding(dt, t);
    else if (walkMoving) {
      const sw = Math.sin(t * 10.5);
      u.legs[0].rotation.x = sw * 0.62; u.legs[1].rotation.x = -sw * 0.62;
      if (hasGift && !placeAnim) { u.arms[0].rotation.x = -1.12 + sw * 0.08; u.arms[1].rotation.x = -1.12 - sw * 0.08; }
      else { u.arms[0].rotation.x = -sw * 0.5; u.arms[1].rotation.x = sw * 0.5; }
      u.body.position.y = Math.abs(Math.sin(t * 10.5)) * 0.05;
      u.body.rotation.z = Math.sin(t * 10.5) * 0.028;
      u.hatGrp.rotation.x = Math.sin(t * 10.5 - 0.7) * 0.07 + 0.02;
      u.hatGrp.rotation.z = Math.sin(t * 5.2) * 0.05;
      u.upper.rotation.x = 0.05;
    } else {
      const k = Math.min(1, dt * 8);
      u.legs[0].rotation.x += (0 - u.legs[0].rotation.x) * k; u.legs[1].rotation.x += (0 - u.legs[1].rotation.x) * k;
      const armT = hasGift && !placeAnim ? -1.12 : 0;
      u.arms[0].rotation.x += (armT - u.arms[0].rotation.x) * k; u.arms[1].rotation.x += (armT - u.arms[1].rotation.x) * k;
      u.body.position.y = Math.sin(t * 2.2) * 0.02;
      u.body.rotation.z += (0 - u.body.rotation.z) * k;
      u.hatGrp.rotation.x += (Math.sin(t * 1.6) * 0.03 - u.hatGrp.rotation.x) * k;
      u.hatGrp.rotation.z *= (1 - k);
    }
    if (placeAnim) {
      const pa = placeAnim; pa.t += dt; const k = Math.min(1, pa.t / pa.dur);
      const deep = k < 0.45 ? easeOutCubic(k / 0.45) : 1 - easeOutCubic((k - 0.45) / 0.55);
      u.upper.rotation.x = 0.62 * deep; u.body.position.y = -0.2 * deep;
      u.legs[0].rotation.x = -0.34 * deep; u.legs[1].rotation.x = 0.16 * deep;
      u.arms[0].rotation.x = -1.12 + 0.55 * deep; u.arms[1].rotation.x = -1.12 + 0.55 * deep;
      u.hatGrp.rotation.x = 0.22 * deep;
      if (carriedGift) { carriedGift.visible = k < 0.42; carriedGift.scale.setScalar(Math.max(0.01, 1 - k * 1.6)); }
      if (fpGift) fpGift.visible = k < 0.42;
      if (!pa.burst && k >= 0.42) {
        pa.burst = true;
        if (placedGift) placedGift.visible = true;
        sparks.burst(placedGift ? placedGift.position.x : zone.x, 0.75, placedGift ? placedGift.position.z : zone.z, { count: 54, colors: ['#ffd166', '#fff3b0', '#ff9f1c', '#ffffff'], speed: 5.4, up: 4.4, size: 1.05, life: 1.2, gravity: 2.4 });
      }
      if (k >= 1) {
        placeAnim = null; hasGift = false;
        if (carriedGift) carriedGift.visible = false;
        if (fpGift) fpGift.visible = false;
        u.upper.rotation.x = 0; u.body.position.y = 0;
      }
    }
    // 1인칭 손·선물 리그
    fpRig.visible = view === 'first' && !landing;
    if (fpRig.visible) {
      const bob = walkMoving ? Math.abs(Math.sin(t * 10.5)) * 0.016 : Math.sin(t * 2) * 0.006;
      fpRig.position.y = fpBaseY - bob * 0.6;
      fpRig.position.x = 0.32 + (walkMoving ? Math.sin(t * 10.5) * 0.01 : 0);
    }
    // 벽난로 불씨 + 먼지/눈가루
    if (refs && refs.sparkPos && Math.random() < 0.55) sparks.spawn(refs.sparkPos.x + (Math.random() - 0.5) * 0.5, refs.sparkPos.y, refs.sparkPos.z, (Math.random() - 0.5) * 0.5, 1.0 + Math.random() * 1.0, (Math.random() - 0.5) * 0.4, Math.random() < 0.5 ? '#ffb347' : '#ff7a1a', 0.35, 0.8, -0.3, 0.6);
    sparks.update(dt);
    // 먼지 입자 둥둥
    for (let i = 0; i < DUST_N; i++) {
      dustPos[i * 3 + 1] -= dustSp[i] * dt;
      dustPos[i * 3] += Math.sin(t * 0.4 + dustPh[i]) * 0.06 * dt;
      dustPos[i * 3 + 2] += Math.cos(t * 0.3 + dustPh[i]) * 0.05 * dt;
      if (dustPos[i * 3 + 1] < 0.15) dustPos[i * 3 + 1] = 4.2;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.42 + Math.sin(t * 1.1) * 0.1;

    // 카메라
    santa.visible = !(view === 'first' && !landing);
    // 산타 접지 그림자
    santaShadow.position.x = santa.position.x; santaShadow.position.z = santa.position.z;
    santaShadow.visible = santa.visible;
    if (landing) applyThirdCamera();
    else if (view === 'first') {
      const eye = tmpV2.copy(santa.position); eye.y += 1.44;
      if (walkMoving) eye.y += Math.abs(Math.sin(t * 10.5)) * 0.025;
      camera.position.copy(eye);
      camera.up.set(0, 1, 0);
      camera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
      if (curFov !== 68) { camera.fov = 68; curFov = 68; camera.updateProjectionMatrix(); }
    } else applyThirdCamera();
  }

  return {
    scene, camera, santa, sparks, zone, zoneGroup,
    get theme() { return room ? room.theme : ROOM_THEMES[0]; },
    get walkMoving() { return walkMoving; }, set walkMoving(v) { walkMoving = v; },
    get view() { return view; },
    get landingActive() { return !!landing; },
    get landingType() { return landing ? landing.type : null; },
    get placing() { return !!placeAnim; },
    get fpYaw() { return fpYaw; }, get fpPitch() { return fpPitch; },
    setView(mode) {
      view = mode === 'first' ? 'first' : 'third';
      if (view === 'first') {
        const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
        fpYaw = Math.atan2(-dir.x, -dir.z); fpPitch = -0.08;
      } else applyThirdCamera();
      fpRig.visible = view === 'first' && !landing;
    },
    turnFp(dyaw) { fpYaw += dyaw; },
    lookBy(dx, dy) { fpYaw -= dx * 0.0042; fpPitch = Math.max(-0.85, Math.min(0.7, fpPitch - dy * 0.0034)); },
    faceFpTo(x, z) {
      const dx = x - santa.position.x, dz = z - santa.position.z;
      fpYaw = Math.atan2(-dx, -dz); fpPitch = -0.06;
    },
    resize(aspect) {
      camera.aspect = aspect;
      if (aspect < 1.05) setThirdSpec(46, 0, 8.4, 21.5, 0, 0.9, -0.6);
      else if (aspect > 1.6) setThirdSpec(46, 0, 4.7, 9.8, 0, 1.45, -0.9);
      else setThirdSpec(48, 0, 5.4, 11.6, 0, 1.4, -0.8);
      if (view === 'third' && !landing) applyThirdCamera();
      else { camera.fov = third.fov; curFov = third.fov; camera.updateProjectionMatrix(); }
    },
    enter, placeGift, update
  };
}
