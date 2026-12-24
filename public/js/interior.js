// v2: 따뜻한 집 안(거실) 무대 — 벽난로 · 크리스마스 트리 · 자고 있는 아이 · 걸어 다니는 산타
import * as THREE from 'three';
import { createSantaWalker, createPatternGift, SparkPool } from './models.js';
import { glowTexture, giftSpriteTexture, nightWindowTexture, woodTexture, zzzTexture, easeOutBack, mulberry32 } from './util.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });

export function createInterior() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120b08);
  scene.fog = new THREE.Fog(0x1a100b, 26, 55);
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 90);
  camera.position.set(0, 4.7, 9.8); camera.lookAt(0, 1.45, -0.9);

  scene.add(new THREE.AmbientLight(0xffe4c4, 0.62));
  scene.add(new THREE.HemisphereLight(0xffd9b0, 0x4a2f22, 0.85));
  const roomLight = new THREE.PointLight(0xffd9b0, 46, 20, 1.7); roomLight.position.set(0, 4.2, 1.8); scene.add(roomLight);
  const fireLight = new THREE.PointLight(0xff8a3c, 40, 13, 1.8); fireLight.position.set(1.6, 1.25, -2.9); scene.add(fireLight);
  const treeLight = new THREE.PointLight(0xffd28a, 26, 10, 1.8); treeLight.position.set(-3.4, 1.8, -2.2); scene.add(treeLight);
  const lampLight = new THREE.PointLight(0xffc27a, 12, 6, 1.8); lampLight.position.set(2.55, 1.1, -0.75); scene.add(lampLight);

  const glowTex = glowTexture('rgba(255,235,180,1)', 'rgba(255,190,90,0.5)');
  const softGlow = (color, scale, x, y, z, op = 0.7) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, transparent: true, opacity: op, depthWrite: false }));
    s.scale.set(scale, scale, 1); s.position.set(x, y, z); scene.add(s); return s;
  };

  // ── 방: 바닥·벽 ──
  const floorTex = woodTexture('#8a5a34', '#59321a', 9, 512); floorTex.repeat.set(3, 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 9.2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.1); scene.add(floor);
  const wallMat = std('#efd9c2', { roughness: 0.9 });
  const wainMat = std('#c9a27e', { roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.7, 0.25), wallMat); backWall.position.set(0, 2.35, -4.1); scene.add(backWall);
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.95, 0.32), wainMat); wainscot.position.set(0, 0.48, -4.0); scene.add(wainscot);
  const sideMat = std('#e6cbb1', { roughness: 0.9 });
  for (const sx of [-5.75, 5.75]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.7, 7.2), sideMat); sw.position.set(sx, 2.35, -0.5); scene.add(sw); }
  const trimMat = std('#7a4a26', { roughness: 0.8 });
  for (const sy of [3.95]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.22, 0.3), trimMat); beam.position.set(0, sy, -3.9); scene.add(beam); }

  // 러그
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.035, 32), std('#a51c2b', { roughness: 0.95 })); rug.scale.set(1.32, 1, 0.82); rug.position.set(0.1, 0.035, 0.55); scene.add(rug);
  const rugIn = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.04, 32), std('#f3e2c7', { roughness: 0.95 })); rugIn.scale.set(1.32, 1, 0.82); rugIn.position.set(0.1, 0.04, 0.55); scene.add(rugIn);
  const rugC = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.045, 32), std('#2e6b4f', { roughness: 0.95 })); rugC.scale.set(1.32, 1, 0.82); rugC.position.set(0.1, 0.045, 0.55); scene.add(rugC);

  // ── 창밖 눈 내리는 밤 ──
  const win = new THREE.Group(); win.position.set(-3.15, 2.6, -3.95); scene.add(win);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.3), new THREE.MeshBasicMaterial({ map: nightWindowTexture() })); win.add(winGlass);
  const wfMat = std('#f3e7cf', { roughness: 0.8 });
  const wfT = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 0.2), wfMat); wfT.position.set(0, 1.25, 0.08); win.add(wfT);
  const wfB = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.26, 0.4), wfMat); wfB.position.set(0, -1.25, 0.12); win.add(wfB);
  for (const sx of [-1.4, 1.4]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.2), wfMat); f.position.set(sx, 0, 0.08); win.add(f); }
  win.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.12), wfMat));
  win.add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 0.12), wfMat));
  const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.46), std('#eef3ff', { roughness: 0.95 })); sillSnow.position.set(0, -1.12, 0.22); win.add(sillSnow);
  for (const sx of [-1.65, 1.65]) { const cur = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.7, 0.16), std('#a31b28', { roughness: 0.88 })); cur.position.set(sx, 0.05, 0.25); win.add(cur); }
  softGlow('#7fa8ff', 4.0, -3.15, 2.6, -3.7, 0.22);

  // ── 벽난로 ──
  const brick = std('#8b4a3a', { roughness: 0.9 });
  const fp = new THREE.Group(); fp.position.set(1.6, 0, -3.55); scene.add(fp);
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 1.05), std('#7d7268', { roughness: 0.9 })); hearth.position.set(0, 0.12, 0.1); fp.add(hearth);
  for (const sx of [-0.9, 0.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, 0.85), brick); p.position.set(sx, 1.15, 0); fp.add(p); }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.85), brick); lintel.position.set(0, 2.15, 0); fp.add(lintel);
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.5, 0.3), std('#1a1210', { roughness: 0.95 })); firebox.position.set(0, 0.9, -0.28); fp.add(firebox);
  for (let i = 0; i < 3; i++) { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 8), std('#5a3418', { roughness: 0.9 })); log.rotation.z = Math.PI / 2; log.position.set((i - 1) * 0.14, 0.34 + (i === 1 ? 0.14 : 0), -0.05); fp.add(log); }
  const flameMats = ['#ff7a1a', '#ffd166', '#ff4d1a'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92, toneMapped: false }));
  const flames = [];
  [[-0.22, 0.55, 0.44, 0.34], [0.02, 0.72, 0.58, 0.42], [0.24, 0.5, 0.4, 0.3]].forEach(([fx, fy, fh, fr], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(fr * 0.62, fh, 8), flameMats[i]); f.position.set(fx, fy + 0.22, 0.02); fp.add(f); flames.push(f);
  });
  const fireGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9a3c', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.75, depthWrite: false }));
  fireGlow.scale.set(3.6, 3.6, 1); fireGlow.position.set(0, 0.95, 0.25); fp.add(fireGlow);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 1.0), std('#6b3e22', { roughness: 0.8 })); mantel.position.set(0, 2.52, 0.05); fp.add(mantel);
  // 선반 위 소품: 촛불 · 눈사람 스노우볼 · 카드
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.34, 10), std('#f7ecd9', { roughness: 0.7 })); candle.position.set(-1.1, 2.8, 0.1); fp.add(candle);
  const cFlame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 8), new THREE.MeshBasicMaterial({ color: '#ffd166', toneMapped: false })); cFlame.position.set(-1.1, 3.06, 0.1); fp.add(cFlame);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.55, roughness: 0.2 })); globe.position.set(0.95, 2.82, 0.12); fp.add(globe);
  const globeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.08, 12), std('#ffd166', { metalness: 0.6, roughness: 0.35 })); globeBase.position.set(0.95, 2.66, 0.12); fp.add(globeBase);
  for (const [cx2, col] of [[-0.45, '#e63946'], [-0.05, '#2aa876'], [0.35, '#ffd166']]) { const card = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.04), std(col, { roughness: 0.7 })); card.position.set(cx2, 2.84, 0.28); card.rotation.z = (cx2) * 0.3; fp.add(card); }
  // 양말 5개
  const sockCols = ['#c81d2b', '#2e8b57', '#f7f7fb', '#9b5de5', '#4cc9f0'];
  sockCols.forEach((col, i) => {
    const sx = -0.82 + i * 0.42;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.08), std(col, { roughness: 0.85 })); leg.position.set(sx, 2.1, 0.52); fp.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.1), std(col, { roughness: 0.85 })); foot.position.set(sx + 0.06, 1.88, 0.53); fp.add(foot);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.12), std('#fff7ea')); cuff.position.set(sx, 2.3, 0.52); fp.add(cuff);
  });
  // 벽난로 위 줄전구
  const stringBulbs = [];
  for (let i = 0; i < 9; i++) {
    const x = -1.5 + i * 0.375, col = sockCols[i % sockCols.length];
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: col })); b.position.set(x, 2.42, 0.56); fp.add(b);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false })); s.scale.set(0.6, 0.6, 1); s.position.copy(b.position); fp.add(s);
    stringBulbs.push({ s, ph: i * 0.8 });
  }

  // ── 크리스마스 트리 ──
  const tree = new THREE.Group(); tree.position.set(-3.85, 0, -2.75); scene.add(tree);
  const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.75, 8), std('#4a2f1c')); tTrunk.position.y = 0.38; tree.add(tTrunk);
  const tGreen = std('#155a3b', { roughness: 0.86 });
  [[1.65, 1.9, 1.55], [1.33, 1.7, 2.65], [1.0, 1.5, 3.6], [0.66, 1.25, 4.35]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), tGreen); c.position.y = y; tree.add(c); });
  const tSnow = std('#eef4ff', { roughness: 0.95 });
  [[0.95, 0.5, 2.15], [0.72, 0.45, 3.2], [0.5, 0.4, 4.15], [0.32, 0.32, 4.85]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), tSnow); c.position.y = y; tree.add(c); });
  const ornCols = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#ff924c', '#c77dff'];
  const trnd = mulberry32(99);
  for (let i = 0; i < 22; i++) {
    const y = 1.2 + trnd() * 3.4, rr = (5.0 - y) * 0.34 + 0.3, a = trnd() * 6.28, col = ornCols[i % ornCols.length];
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); tree.add(o);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false })); s.scale.set(0.75, 0.75, 1); s.position.copy(o.position); tree.add(s);
  }
  const tStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb703', emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.5 })); tStar.position.y = 5.2; tStar.scale.set(1, 1.35, 1); tree.add(tStar);
  const tStarGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.9, depthWrite: false })); tStarGlow.scale.set(4.4, 4.4, 1); tStarGlow.position.y = 5.2; tree.add(tStarGlow);
  // 트리 아래 선물 더미 (배경용 작은 선물들)
  const baseGiftCols = [['#e63946', '#ffd166'], ['#2aa876', '#f5f7ff'], ['#3a86ff', '#ff5fa2']];
  baseGiftCols.forEach(([bc, rc], i) => {
    const a = -0.7 + i * 0.72, r = 1.05;
    const gft = createPatternGift(i, rc, 0.42); gft.position.set(Math.cos(a) * r + 0.1, 0.02, -Math.sin(a) * r + 0.35); gft.rotation.y = i * 0.8; tree.add(gft);
  });

  // ── 놓기 존 (트리 앞 빛나는 자리) ──
  const zoneGroup = new THREE.Group(); zoneGroup.position.set(-2.3, 0.07, -1.35); scene.add(zoneGroup);
  const zoneMat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const zoneRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.065, 8, 36), zoneMat); zoneRing.rotation.x = Math.PI / 2; zoneGroup.add(zoneRing);
  const zoneRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 8, 30), zoneMat); zoneRing2.rotation.x = Math.PI / 2; zoneGroup.add(zoneRing2);
  const zoneGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false })); zoneGlow.scale.set(2.8, 1.6, 1); zoneGroup.add(zoneGlow);
  const zoneIcon = new THREE.Sprite(new THREE.SpriteMaterial({ map: giftSpriteTexture('#e63946', '#ffd166'), transparent: true, depthWrite: false })); zoneIcon.scale.set(1.05, 1.05, 1); zoneIcon.position.y = 1.25; zoneGroup.add(zoneIcon);

  // ── 침대 + 자고 있는 아이 ──
  const bed = new THREE.Group(); bed.position.set(4.1, 0, 0.55); scene.add(bed);
  const woodMat = std('#7a4a26', { roughness: 0.82 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 3.2), woodMat); frame.position.y = 0.32; bed.add(frame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.3, 2.98), std('#f5efe2', { roughness: 0.9 })); mattress.position.y = 0.72; bed.add(mattress);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.2, 0.2), woodMat); headboard.position.set(0, 0.85, -1.6); bed.add(headboard);
  const footboard = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.72, 0.18), woodMat); footboard.position.set(0, 0.6, 1.6); bed.add(footboard);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 0.62), std('#fffaf0', { roughness: 0.95 })); pillow.position.set(-0.05, 0.98, -1.06); pillow.rotation.x = 0.06; bed.add(pillow);
  // 아이 머리
  const childGroup = new THREE.Group(); childGroup.position.set(0.02, 0, -0.72); bed.add(childGroup);
  const skin = std('#f6c9a4', { roughness: 0.75 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), skin); head.position.set(0, 1.14, 0); childGroup.add(head);
  const hairMat = std('#3b2a20', { roughness: 0.85 });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 14), hairMat); hair.scale.set(1.03, 0.98, 1.02); hair.position.set(0, 1.2, -0.045); childGroup.add(hair);
  const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), hairMat); fringe.scale.set(1.15, 0.42, 0.55); fringe.position.set(0, 1.36, 0.1); childGroup.add(fringe);
  // 감은 눈 · 발그레 볼 · 입
  const lidMat = std('#2a1c16', { roughness: 0.5 });
  for (const sx of [-0.095, 0.095]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), lidMat); eye.scale.set(1.5, 0.4, 0.7); eye.position.set(sx, 1.365, 0.115); childGroup.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), std('#ff9db0', { roughness: 0.7, transparent: true, opacity: 0.7 })); cheek.scale.set(1, 0.4, 0.8); cheek.position.set(sx * 1.65, 1.32, 0.12); childGroup.add(cheek);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), std('#a3524f')); mouth.scale.set(1.2, 0.5, 0.6); mouth.position.set(0, 1.335, 0.2); childGroup.add(mouth);
  const cNose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std('#e8a787')); cNose.position.set(0, 1.36, 0.18); childGroup.add(cNose);
  // 이불 (숨쉬듯 오르내림)
  const blanketMat = std('#5b8def', { roughness: 0.92 });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.3, 1.95), blanketMat); blanket.position.set(0, 0.95, 0.36); bed.add(blanket);
  const fold = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.33, 0.2), std('#fdf6e9', { roughness: 0.95 })); fold.position.set(0, 0.96, -0.58); bed.add(fold);
  const blanketDotMat = std('#ffe9a8', { roughness: 0.9 }); blanketDotMat.color.set('#ffe9a8');
  for (const [dx, dz] of [[-0.5, 0.15], [0.45, 0.5], [-0.2, 1.0], [0.55, 1.25]]) { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), blanketDotMat); dot.scale.set(1, 0.35, 1); dot.position.set(dx, 1.11, dz); bed.add(dot); }
  // 옆에 둔 곰인형
  const plush = new THREE.Group(); plush.position.set(0.68, 1.05, -0.5); bed.add(plush);
  const pMat = std('#b98354', { roughness: 0.9 });
  const pBody = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), pMat); plush.add(pBody);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), pMat); pHead.position.set(0, 0.19, 0.02); plush.add(pHead);
  for (const sx of [-0.08, 0.08]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), pMat); ear.position.set(sx, 0.28, 0.02); plush.add(ear); }
  // 협탁 + 수면등
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.54), woodMat); stand.position.set(2.55, 0.31, -0.78); scene.add(stand);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.22, 10), std('#f6c14b', { metalness: 0.6, roughness: 0.35 })); lampBase.position.set(2.55, 0.73, -0.78); scene.add(lampBase);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe9c4', emissive: '#ffbe6b', emissiveIntensity: 1.5, roughness: 0.6, side: THREE.DoubleSide })); lampShade.position.set(2.55, 1.0, -0.78); scene.add(lampShade);
  const lampGlow = softGlow('#ffcf8a', 2.2, 2.55, 1.02, -0.78, 0.75);
  // Zzz 스프라이트
  const zzzTex = zzzTexture();
  const zzz = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zzzTex, transparent: true, depthWrite: false, opacity: 0 })); s.scale.set(0.3, 0.3, 1); scene.add(s); zzz.push(s);
  }

  // ── 소파 · 탁자(우유와 쿠키) ──
  const sofa = new THREE.Group(); sofa.position.set(-2.55, 0, 2.75); sofa.rotation.y = 0.42; scene.add(sofa);
  const sofaMat = std('#2f6b4f', { roughness: 0.92 });
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 1.0), sofaMat); sBase.position.y = 0.42; sofa.add(sBase);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 0.28), sofaMat); sBack.position.set(0, 1.0, 0.38); sofa.add(sBack);
  for (const sx of [-1.32, 1.32]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.78, 1.0), sofaMat); a.position.set(sx, 0.68, 0); sofa.add(a); }
  for (const sx of [-0.58, 0.58]) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.2, 0.78), std('#3d8563', { roughness: 0.92 })); c.position.set(sx, 0.8, -0.06); sofa.add(c); }
  const throwB = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.95), std('#e63946', { roughness: 0.9 })); throwB.position.set(-1.1, 0.94, 0.0); sofa.add(throwB);
  // 쿠키 탁자
  const table = new THREE.Group(); table.position.set(-0.15, 0, 1.45); scene.add(table);
  const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), woodMat); tTop.position.y = 0.64; table.add(tTop);
  const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.62, 10), woodMat); tLeg.position.y = 0.3; table.add(tLeg);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.26, 12), new THREE.MeshStandardMaterial({ color: '#eaf2ff', transparent: true, opacity: 0.55, roughness: 0.2 })); glass.position.set(-0.16, 0.8, 0.05); table.add(glass);
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.16, 12), std('#fffdf5', { roughness: 0.5 })); milk.position.set(-0.16, 0.76, 0.05); table.add(milk);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.028, 18), std('#f7f7fb', { roughness: 0.5 })); plate.position.set(0.16, 0.68, 0.04); table.add(plate);
  for (const [cx, cz] of [[0.1, 0.08], [0.22, -0.02], [0.19, 0.13]]) { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 12), std('#b5763a', { roughness: 0.8 })); ck.position.set(cx, 0.71, cz); table.add(ck); }

  // ── 벽 액자 · 문 · 매트 · 줄전구 ──
  for (const [fx, fy, col] of [[-0.7, 2.95, '#c81d2b'], [0.15, 3.05, '#2e8b57'], [4.1, 2.8, '#3a5fcd']]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.06), std('#f6c14b', { metalness: 0.5, roughness: 0.4 })); fr.position.set(fx, fy, -3.94); scene.add(fr);
    const pic = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.07), std(col, { roughness: 0.7 })); pic.position.set(fx, fy, -3.94); scene.add(pic);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 1.05), std('#6b3e26', { roughness: 0.8 })); door.position.set(-5.6, 1.15, 1.45); scene.add(door);
  const doorWreath = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 16), std('#2e8b57', { roughness: 0.8 })); doorWreath.position.set(-5.5, 1.6, 1.45); doorWreath.rotation.y = Math.PI / 2; scene.add(doorWreath);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), std('#ffd166', { metalness: 0.8, roughness: 0.3 })); doorKnob.position.set(-5.5, 1.05, 1.85); scene.add(doorKnob);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 0.7), std('#a51c2b', { roughness: 0.95 })); mat.position.set(-4.85, 0.035, 1.45); scene.add(mat);
  // 벽 상단 줄전구
  for (let i = 0; i < 15; i++) {
    const u = i / 14, x = -5.0 + u * 10.0, y = 3.72 - Math.sin(u * Math.PI) * 0.35, col = sockCols[i % sockCols.length];
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); b.position.set(x, y, -3.92); scene.add(b);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.65, depthWrite: false })); s.scale.set(0.75, 0.75, 1); s.position.copy(b.position); scene.add(s);
    stringBulbs.push({ s, ph: i * 0.55 });
  }

  // ── 산타 (걸어 다니는 캐릭터) ──
  const santa = createSantaWalker(); santa.scale.setScalar(0.82); santa.rotation.y = Math.PI; scene.add(santa);

  const sparks = new SparkPool(scene, 800);

  // 상태
  let placedGift = null, placedPop = 0, walkMoving = false, hasGift = false;
  const zone = { x: -2.3, z: -1.35, r: 1.95 };

  return {
    scene, camera, santa, sparks, zone, zoneGroup, blanket, blanketMat, wallMat, hairMat,
    get walkMoving() { return walkMoving; }, set walkMoving(v) { walkMoving = v; },
    resize(aspect) {
      camera.aspect = aspect;
      if (aspect < 1.05) { camera.fov = 46; camera.position.set(0, 8.4, 21.5); camera.lookAt(0, 0.9, -0.6); }
      else if (aspect > 1.6) { camera.fov = 46; camera.position.set(0, 4.7, 9.8); camera.lookAt(0, 1.45, -0.9); }
      else { camera.fov = 48; camera.position.set(0, 5.4, 11.6); camera.lookAt(0, 1.4, -0.8); }
      camera.updateProjectionMatrix();
    },
    enter(opts) {
      wallMat.color.set(opts.wall || '#efd9c2');
      blanketMat.color.set(opts.blanket || '#5b8def');
      hairMat.color.set(opts.hair || '#3b2a20');
      santa.position.set(0.5, 0, 2.45); santa.rotation.set(0, Math.PI, 0);
      walkMoving = false; hasGift = true; placedPop = 0;
      if (placedGift) { scene.remove(placedGift); placedGift = null; }
      zoneGroup.visible = true;
      sparks.clear();
    },
    placeGift(paperIdx, ribbonHex) {
      if (placedGift) { scene.remove(placedGift); placedGift = null; }
      placedGift = createPatternGift(paperIdx, ribbonHex, 0.62);
      placedGift.position.set(zone.x + 0.18, 0.02, zone.z - 0.18);
      placedGift.rotation.y = 0.5; placedGift.scale.setScalar(0.01);
      scene.add(placedGift); placedPop = 0;
      zoneGroup.visible = false;
      sparks.burst(placedGift.position.x, 0.75, placedGift.position.z, { count: 46, colors: ['#ffd166', '#fff3b0', '#ff9f1c', '#ffffff'], speed: 5.2, up: 4.2, size: 1.0, life: 1.15, gravity: 2.4 });
    },
    update(dt, t) {
      // 불꽃 일렁임
      const fl = 0.82 + Math.sin(t * 9.3) * 0.12 + Math.sin(t * 15.7) * 0.06;
      fireLight.intensity = 40 * fl; fireGlow.material.opacity = 0.55 + fl * 0.24; fireGlow.scale.setScalar(3.4 + Math.sin(t * 8) * 0.18);
      flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 11 + i * 2) * 0.12, 0.86 + Math.sin(t * 9 + i * 1.7) * 0.2, 1 + Math.cos(t * 10 + i) * 0.12); f.rotation.z = Math.sin(t * 7 + i) * 0.1; });
      // 촛불
      cFlame.scale.set(1, 0.85 + Math.sin(t * 12) * 0.2, 1);
      // 트리 별
      tStar.rotation.y = t * 0.9; tStarGlow.material.opacity = 0.75 + Math.sin(t * 2.4) * 0.18;
      // 전구 반짝임
      for (const sb of stringBulbs) sb.s.material.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.6 + sb.ph));
      // 빛나는 놓기 존
      if (zoneGroup.visible) {
        const pulse = 1 + Math.sin(t * 4.5) * 0.07; zoneRing.scale.setScalar(pulse); zoneRing2.scale.setScalar(2 - pulse);
        zoneIcon.position.y = 1.25 + Math.sin(t * 2.6) * 0.12;
        zoneGlow.material.opacity = 0.45 + Math.sin(t * 4.5) * 0.14;
      }
      // 자고 있는 아이: 숨쉬듯 이불·머리가 천천히 오르내림
      const br = Math.sin(t * 1.25) * 0.5 + 0.5;
      blanket.scale.y = 1 + br * 0.22; blanket.position.y = 0.95 + br * 0.028;
      fold.position.y = 0.96 + br * 0.03;
      childGroup.position.y = br * 0.012;
      // Zzz
      for (let i = 0; i < zzz.length; i++) {
        const ph = ((t * 0.34 + i * 0.25) % 1);
        const s = zzz[i];
        s.position.set(4.12 + Math.sin(ph * 6.28 + i) * 0.22 + ph * 0.35, 1.52 + ph * 1.25, -0.45);
        const sc = 0.28 + ph * 0.42; s.scale.set(sc, sc, 1);
        s.material.opacity = Math.sin(Math.PI * ph) * 0.92;
      }
      // 놓은 선물 팝
      if (placedGift && placedPop < 1) {
        placedPop = Math.min(1, placedPop + dt * 3.4);
        placedGift.scale.setScalar(Math.max(0.01, easeOutBack(placedPop)));
      }
      // 산타 걷기 애니메이션
      const u = santa.userData;
      if (walkMoving) {
        const sw = Math.sin(t * 10);
        u.legs[0].rotation.x = sw * 0.55; u.legs[1].rotation.x = -sw * 0.55;
        u.arms[0].rotation.x = -sw * 0.45; u.arms[1].rotation.x = sw * 0.45;
        u.body.position.y = Math.abs(Math.sin(t * 10)) * 0.045;
      } else {
        u.legs[0].rotation.x += (0 - u.legs[0].rotation.x) * Math.min(1, dt * 8); u.legs[1].rotation.x += (0 - u.legs[1].rotation.x) * Math.min(1, dt * 8);
        u.arms[0].rotation.x += (0 - u.arms[0].rotation.x) * Math.min(1, dt * 8); u.arms[1].rotation.x += (0 - u.arms[1].rotation.x) * Math.min(1, dt * 8);
        u.body.position.y = Math.sin(t * 2.2) * 0.018;
      }
      // 벽난로 불씨
      if (Math.random() < 0.55) sparks.spawn(1.6 + (Math.random() - 0.5) * 0.5, 0.8, -3.2, (Math.random() - 0.5) * 0.5, 1.0 + Math.random() * 1.0, (Math.random() - 0.5) * 0.4, Math.random() < 0.5 ? '#ffb347' : '#ff7a1a', 0.35, 0.8, -0.3, 0.6);
      sparks.update(dt);
    }
  };
}
