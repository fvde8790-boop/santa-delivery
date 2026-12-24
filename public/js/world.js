// 두 개의 3D 무대: 겨울 밤 마을(village), 산타 공방(workshop)
import * as THREE from 'three';
import { createHouse, createSleigh, createLamppost, SparkPool, animateReindeer } from './models.js';
import { mulberry32, glowTexture, softDotTexture, starTexture, moonTexture, snowGroundTexture, woodTexture, nightWindowTexture, beamTexture, lerp, clamp, asphaltTexture } from './util.js';

// 마을 집 12채 (이름·색 조합이 모두 달라요)
export const HOUSE_DEFS = [
  { name: '별빛 언덕', wall: '#f6ead2', roof: '#c0392b', trim: '#ffd166', base: '#8d6e5a', door: '#6b3e26', w: 6.6, d: 5.8, h: 3.5, rh: 2.7, chimneySide: 1, iconBox: '#e63946', iconRibbon: '#ffd166' },
  { name: '루돌프 골목', wall: '#e7f0e4', roof: '#2f6b4f', trim: '#f4d35e', base: '#6f7a6a', door: '#4b3b2a', w: 6.2, d: 5.4, h: 3.2, rh: 2.5, chimneySide: -1, iconBox: '#2aa876', iconRibbon: '#ffe066' },
  { name: '종소리 광장', wall: '#f3e3e9', roof: '#3a5fcd', trim: '#ffd166', base: '#8a7a86', door: '#5b2d3a', w: 6.8, d: 5.6, h: 3.6, rh: 2.8, chimneySide: 1, iconBox: '#3a86ff', iconRibbon: '#ff5fa2' },
  { name: '눈사람 마을', wall: '#fdf6e3', roof: '#7b2cbf', trim: '#ffe066', base: '#8f8275', door: '#5d4037', w: 6.0, d: 5.8, h: 3.4, rh: 2.4, chimneySide: -1, iconBox: '#9b5de5', iconRibbon: '#f5f7ff' },
  { name: '촛불 거리', wall: '#f7ecd9', roof: '#d97706', trim: '#ffd166', base: '#8d7054', door: '#6b3e26', w: 6.6, d: 5.2, h: 3.3, rh: 2.6, chimneySide: 1, iconBox: '#ff8c1a', iconRibbon: '#5ad1ff' },
  { name: '구스베리 동네', wall: '#e8f1f8', roof: '#b5179e', trim: '#ffd166', base: '#75808d', door: '#4a3550', w: 6.4, d: 5.6, h: 3.6, rh: 2.6, chimneySide: -1, iconBox: '#e63946', iconRibbon: '#ffe066' },
  { name: '스노우볼 언덕', wall: '#f4e8d6', roof: '#0f766e', trim: '#ffe066', base: '#7f7a6c', door: '#493628', w: 6.2, d: 5.6, h: 3.4, rh: 2.9, chimneySide: 1, iconBox: '#2aa876', iconRibbon: '#ff5fa2' },
  { name: '진저브레드 집', wall: '#f0d9b5', roof: '#9d4edd', trim: '#ffd166', base: '#8d6e5a', door: '#5d4037', w: 6.4, d: 5.4, h: 3.2, rh: 2.5, chimneySide: 1, iconBox: '#3a86ff', iconRibbon: '#ffe066' },
  { name: '메리 골목', wall: '#efe6f6', roof: '#c9184a', trim: '#ffd166', base: '#857a8e', door: '#5b2d3a', w: 6.6, d: 5.6, h: 3.5, rh: 2.7, chimneySide: -1, iconBox: '#9b5de5', iconRibbon: '#5ad1ff' },
  { name: '반짝별 집', wall: '#f8f1df', roof: '#e07a1f', trim: '#ffe066', base: '#8b7b66', door: '#6b3e26', w: 6.0, d: 5.4, h: 3.3, rh: 2.6, chimneySide: -1, iconBox: '#ff8c1a', iconRibbon: '#f5f7ff' },
  { name: '겨울 숲 가장자리', wall: '#e4efe9', roof: '#1d4ed8', trim: '#ffd166', base: '#6d7d76', door: '#3f4a3a', w: 6.8, d: 5.8, h: 3.4, rh: 2.8, chimneySide: 1, iconBox: '#e63946', iconRibbon: '#5ad1ff' },
  { name: '마지막 굴뚝', wall: '#fbeedd', roof: '#166534', trim: '#ffe066', base: '#8a7c69', door: '#4b3b2a', w: 6.4, d: 5.6, h: 3.6, rh: 2.7, chimneySide: -1, iconBox: '#3a86ff', iconRibbon: '#ff5fa2' }
];

// ---------------------------------------------------------------------------
// 하늘: 그라데이션 돔 + 별 + 달 + 오로라
// ---------------------------------------------------------------------------
function buildSky(scene) {
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vPos; uniform float time;
      void main(){
        float h = normalize(vPos).y;
        vec3 zenith = vec3(0.010, 0.020, 0.070);
        vec3 mid = vec3(0.035, 0.070, 0.190);
        vec3 horizon = vec3(0.070, 0.130, 0.300);
        vec3 col = mix(horizon, mid, smoothstep(-0.02, 0.32, h));
        col = mix(col, zenith, smoothstep(0.25, 0.85, h));
        // 수평선 근처 보랏빛 잔광
        float glow = exp(-abs(h - 0.06) * 9.0);
        col += vec3(0.10, 0.05, 0.16) * glow * (0.6 + 0.25 * sin(time * 0.2 + vPos.x * 0.01));
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMat);
  sky.frustumCulled = false; scene.add(sky);

  // 별
  const rnd = mulberry32(20241224);
  const N = 1500;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2;
    const y = Math.abs(u) * 0.95 + 0.03;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    pos[i * 3] = Math.cos(th) * r * 285; pos[i * 3 + 1] = y * 285; pos[i * 3 + 2] = Math.sin(th) * r * 285;
    const warm = rnd();
    col[i * 3] = 0.85 + warm * 0.15; col[i * 3 + 1] = 0.88 + rnd() * 0.12; col[i * 3 + 2] = 1.0;
    size[i] = 1.1 + rnd() * rnd() * 4.2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, map: { value: starTexture(64) } },
    vertexShader: `attribute float aSize; attribute vec3 color; uniform float time; varying vec3 vColor; varying float vTw;
      void main(){ vColor = color; vTw = 0.72 + 0.28 * sin(time * 2.2 + position.x * 0.35 + position.z * 0.23);
        vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * (260.0 / max(1.0, -mv.z)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vColor; varying float vTw; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vColor,1.0) * t * vTw; }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
  });
  const stars = new THREE.Points(geo, starMat); stars.frustumCulled = false; scene.add(stars);

  // 달
  const moonDir = new THREE.Vector3(-0.42, 0.52, -0.74).normalize();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(13, 28, 20), new THREE.MeshBasicMaterial({ map: moonTexture(), fog: false }));
  moon.position.copy(moonDir).multiplyScalar(255); scene.add(moon);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,248,220,1)', 'rgba(255,235,180,0.5)'), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  moonGlow.scale.set(110, 110, 1); moonGlow.position.copy(moon.position); scene.add(moonGlow);

  // 오로라 커튼 (하늘을 감싸는 곡면 띠)
  const auroras = [];
  const mkAurora = (side, azCenter, azSpan, elevBase, elevHeight, colA, colB, phase) => {
    const seg = 72, vSeg = 5, R = 228;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, az = azCenter - azSpan / 2 + u * azSpan;
      for (let j = 0; j <= vSeg; j++) {
        const v = j / vSeg, elev = elevBase + v * elevHeight;
        const ce = Math.cos(elev), se = Math.sin(elev);
        const dx = Math.sin(az) * ce, dz = (side < 0 ? -Math.cos(az) : Math.cos(az)) * ce;
        pos.push(dx * R, se * R, dz * R);
        uv.push(u, v);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < vSeg; j++) {
      const a = i * (vSeg + 1) + j, b = a + 1, c = a + (vSeg + 1), d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { time: { value: 0 }, colA: { value: new THREE.Color(colA) }, colB: { value: new THREE.Color(colB) }, phase: { value: phase } },
      vertexShader: `varying vec2 vUv; uniform float time; uniform float phase;
        void main(){
          vUv = uv; vec3 p = position;
          float w = sin(uv.x * 13.0 + time * 0.45 + phase) * 0.018 + sin(uv.x * 5.0 + time * 0.28 + phase * 1.7) * 0.028;
          p.y += w * 228.0 * (0.25 + uv.y * 0.9);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying vec2 vUv; uniform float time; uniform vec3 colA; uniform vec3 colB; uniform float phase;
        void main(){
          float vert = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
          float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float curtain = 0.5 + 0.5 * sin(vUv.x * 95.0 + sin(vUv.x * 19.0 + time * 0.6 + phase) * 3.0 + time * 0.4);
          curtain = pow(curtain, 2.2);
          float band = 0.62 + 0.38 * sin(vUv.x * 9.0 + time * 0.22 + phase * 1.3);
          vec3 col = mix(colA, colB, smoothstep(0.05, 0.85, vUv.y + 0.12 * sin(vUv.x * 24.0 + time * 0.5 + phase)));
          float a = vert * edge * (0.16 + 0.46 * curtain * band);
          gl_FragColor = vec4(col * (0.75 + 0.5 * curtain), a * 0.92);
        }`
    });
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    scene.add(m); auroras.push(m);
  };
  mkAurora(-1, 0, 1.75, 0.30, 0.24, '#35f0a8', '#7b6cff', 0.0);
  mkAurora(-1, 0.45, 1.25, 0.42, 0.22, '#35d6ff', '#b06cff', 2.1);
  mkAurora(1, 0, 1.8, 0.31, 0.25, '#37f0a8', '#6a8cff', 1.2);
  mkAurora(1, -0.4, 1.3, 0.44, 0.22, '#35d6ff', '#a06cff', 3.4);
  mkAurora(1, 0.75, 1.0, 0.3, 0.2, '#4dffb8', '#ff9f6c', 5.1);

  return { skyMat, starMat, moon, moonGlow, auroras, moonDir };
}

// ---------------------------------------------------------------------------
// 눈 내리는 파티클
// ---------------------------------------------------------------------------
function buildSnow(scene, count = 1700) {
  const rnd = mulberry32(555);
  const pos = new Float32Array(count * 3), spd = new Float32Array(count), phase = new Float32Array(count), sz = new Float32Array(count);
  const RANGE_XZ = 85, RANGE_Y = 52;
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rnd() * 2 - 1) * RANGE_XZ; pos[i * 3 + 1] = rnd() * RANGE_Y; pos[i * 3 + 2] = (rnd() * 2 - 1) * RANGE_XZ;
    spd[i] = 2.2 + rnd() * 4.2; phase[i] = rnd() * 6.28; sz[i] = 0.45 + rnd() * 0.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softDotTexture(64) }, pixelRatio: { value: 1 } },
    vertexShader: `attribute float aSize; uniform float pixelRatio; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * 110.0 * pixelRatio / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(0.92,0.96,1.0, t.a * 0.85); }`,
    transparent: true, depthWrite: false
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
  return {
    points, pos, spd, phase, count, RANGE_XZ, RANGE_Y, geo, mat,
    update(dt, t, cam) {
      for (let i = 0; i < count; i++) {
        let y = pos[i * 3 + 1] - spd[i] * dt;
        pos[i * 3] += (Math.sin(t * 0.7 + phase[i]) * 1.3 + 0.5) * dt;
        pos[i * 3 + 2] += Math.cos(t * 0.5 + phase[i]) * 0.7 * dt;
        // 카메라 주위로 감싸며 계속 내리게
        const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
        let x = pos[i * 3], z = pos[i * 3 + 2];
        if (x - cx > RANGE_XZ) x -= RANGE_XZ * 2; else if (x - cx < -RANGE_XZ) x += RANGE_XZ * 2;
        if (z - cz > RANGE_XZ) z -= RANGE_XZ * 2; else if (z - cz < -RANGE_XZ) z += RANGE_XZ * 2;
        if (y < cy - 26) y += RANGE_Y; else if (y > cy + 26) y -= RANGE_Y;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

// ---------------------------------------------------------------------------
// 소나무 숲 (InstancedMesh)
// ---------------------------------------------------------------------------
function buildForest(scene, housesXZ, city = false) {
  const rnd = mulberry32(31415);
  const spots = [];
  let tries = 0;
  while (spots.length < (city ? 130 : 150) && tries < 7000) {
    tries++;
    const a = rnd() * Math.PI * 2, r = (city ? 21 : 14) + Math.pow(rnd(), city ? 0.72 : 0.7) * (city ? 122 : 106);
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (r < (city ? 23 : 30)) continue;
    let bad = false;
    if (city) {
      if (Math.abs(r - 86.15) < 5.6) bad = true;
      const rx = Math.abs((((x % 30) + 30) % 30) - 15), rz = Math.abs((((z % 30) + 30) % 30) - 15);
      if (rx < 4.2 || rz < 4.2) bad = true;
    }
    if (!bad) for (const h of housesXZ) { const dx = x - h.x, dz = z - h.z; const lim = city ? 10.5 : 13; if (dx * dx + dz * dz < lim * lim) { bad = true; break; } }
    if (bad) continue;
    for (const s of spots) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < 5.5 * 5.5) { bad = true; break; } }
    if (bad) continue;
    spots.push({ x, z, s: 0.72 + rnd() * 0.9, ry: rnd() * 6.28 });
  }
  const n = spots.length;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.3, 6); trunkGeo.translate(0, 0.65, 0);
  const c1 = new THREE.ConeGeometry(1.9, 2.6, 9); c1.translate(0, 2.25, 0);
  const c2 = new THREE.ConeGeometry(1.45, 2.2, 9); c2.translate(0, 3.85, 0);
  const c3 = new THREE.ConeGeometry(0.98, 1.9, 9); c3.translate(0, 5.25, 0);
  const snowGeo = new THREE.ConeGeometry(0.62, 1.0, 9); snowGeo.translate(0, 6.15, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a2f1c', roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#1f5a3d', roughness: 0.9 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: '#2a6b48', roughness: 0.9 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#eaf1ff', roughness: 0.95 });
  const dummy = new THREE.Object3D();
  const mk = (geo, mat, yOffset = 0) => {
    const im = new THREE.InstancedMesh(geo, mat, n);
    spots.forEach((p, i) => {
      dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.ry, 0); dummy.scale.setScalar(p.s); dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (yOffset) { im.matrix; }
    });
    im.instanceMatrix.needsUpdate = true; scene.add(im); return im;
  };
  mk(trunkGeo, trunkMat); mk(c1, leafMat); mk(c2, leafMat2); mk(c3, leafMat); mk(snowGeo, snowMat);
  return spots;
}

// ---------------------------------------------------------------------------
// 겨울 도시 무대 (v2) — 단독주택·상가·아파트 36채 + 도로·가로등·중앙 광장
// ---------------------------------------------------------------------------
export const HOUSE_NAMES = ['별빛 언덕', '루돌프 골목', '종소리 광장', '눈사람 마을', '촛불 거리', '구스베리 동네', '스노우볼 언덕', '진저브레드 집', '메리 골목', '반짝별 집', '겨울 숲 가장자리', '마지막 굴뚝', '호랑가시 길', '산타의 옛집', '눈꽃 내린 골목', '겨울나무 거리'];
export const SHOP_NAMES = ['산타 베이커리', '루돌프 카페', '눈꽃 문구점', '진저 쿠키하우스', '별빛 장난감가게', '겨울꽃 집', '초코 마을 상회', '종소리 서점', '크리스마스 마트', '메리 세탁소', '반짝 찻집', '호두까기 공방'];
export const APT_NAMES = ['별빛 아파트 A동', '달빛 아파트 B동', '눈꽃 아파트 C동', '겨울나무 아파트 D동', '종소리 아파트 E동', '촛불 아파트 F동', '반짝별 아파트 G동', '산타 아파트 H동'];

export function createVillage(canvas) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c1736, 0.0042);
  scene.background = new THREE.Color(0x050a1c);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.5, 800);
  camera.position.set(0, 40, 100);

  const hemi = new THREE.HemisphereLight(0x8fa8ff, 0x2a3355, 1.0); scene.add(hemi);
  const amb = new THREE.AmbientLight(0x30406a, 1.0); scene.add(amb);
  const sky = buildSky(scene);
  const moonLight = new THREE.DirectionalLight(0xbcd2ff, 1.9);
  moonLight.position.copy(sky.moonDir).multiplyScalar(110); scene.add(moonLight);

  // ── 눈 덮인 땅 ──
  const groundMat = new THREE.MeshStandardMaterial({ map: snowGroundTexture(), color: 0xc2d0ee, roughness: 0.92, metalness: 0.0 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(320, 72), groundMat);
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0xa2b4df, roughness: 0.95 });
  const hillRnd = mulberry32(606);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + hillRnd() * 0.25, r = 178 + hillRnd() * 50;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), hillMat);
    hill.position.set(Math.sin(a) * r, -2, Math.cos(a) * r);
    hill.scale.set(30 + hillRnd() * 26, 5 + hillRnd() * 6, 25 + hillRnd() * 20);
    hill.rotation.y = hillRnd() * 3; scene.add(hill);
  }

  // ── 도시 도로 (격자 도로 + 순환도로) — v4 아스팔트 질감 ──
  const asphaltH = asphaltTexture().clone(); asphaltH.needsUpdate = true; asphaltH.repeat.set(14, 1);
  const asphaltV = asphaltTexture().clone(); asphaltV.needsUpdate = true; asphaltV.repeat.set(1, 14);
  const asphaltR = asphaltTexture().clone(); asphaltR.needsUpdate = true; asphaltR.repeat.set(14, 14);
  const roadMatH = new THREE.MeshStandardMaterial({ map: asphaltH, color: 0xb8c4e6, roughness: 0.85 });
  const roadMatV = new THREE.MeshStandardMaterial({ map: asphaltV, color: 0xb8c4e6, roughness: 0.85 });
  const roadMatR = new THREE.MeshStandardMaterial({ map: asphaltR, color: 0xb8c4e6, roughness: 0.85 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xdde6f8, roughness: 0.95 });
  const ROAD_LINES = [-75, -45, -15, 15, 45, 75];
  for (const p of ROAD_LINES) {
    const hr = new THREE.Mesh(new THREE.BoxGeometry(168, 0.08, 5.4), roadMatH); hr.position.set(0, 0.06, p); scene.add(hr);
    const vr = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 168), roadMatV); vr.position.set(p, 0.06, 0); scene.add(vr);
    // 중앙선 점선
    for (let k = -7; k <= 7; k++) {
      const hdash = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.02, 0.22), new THREE.MeshBasicMaterial({ color: 0xf3d58a, transparent: true, opacity: 0.55 })); hdash.position.set(k * 10.5, 0.105, p); scene.add(hdash);
      const vdash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 4.2), new THREE.MeshBasicMaterial({ color: 0xf3d58a, transparent: true, opacity: 0.55 })); vdash.position.set(p, 0.105, k * 10.5); scene.add(vdash);
    }
    for (const side of [-1, 1]) {
      const hc = new THREE.Mesh(new THREE.BoxGeometry(168, 0.14, 0.55), curbMat); hc.position.set(0, 0.07, p + side * 3.0); scene.add(hc);
      const vc = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 168), curbMat); vc.position.set(p + side * 3.0, 0.07, 0); scene.add(vc);
    }
  }
  const ringRoad = new THREE.Mesh(new THREE.RingGeometry(83.5, 88.8, 72), roadMatR); ringRoad.rotation.x = -Math.PI / 2; ringRoad.position.y = 0.062; scene.add(ringRoad);
  const ringCurbIn = new THREE.Mesh(new THREE.RingGeometry(82.9, 83.6, 72), curbMat); ringCurbIn.rotation.x = -Math.PI / 2; ringCurbIn.position.y = 0.07; scene.add(ringCurbIn);
  const ringCurbOut = new THREE.Mesh(new THREE.RingGeometry(88.7, 89.4, 72), curbMat); ringCurbOut.rotation.x = -Math.PI / 2; ringCurbOut.position.y = 0.07; scene.add(ringCurbOut);
  // 중앙 광장
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(20, 48), new THREE.MeshStandardMaterial({ color: 0xdbe6fb, roughness: 0.85 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.04; scene.add(plaza);
  const plazaRing = new THREE.Mesh(new THREE.RingGeometry(19.4, 20.6, 64), new THREE.MeshBasicMaterial({ color: 0x9fc0ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
  plazaRing.rotation.x = -Math.PI / 2; plazaRing.position.y = 0.06; scene.add(plazaRing);

  // ── 건물 36채 (단독주택 16 · 상가 12 · 아파트 8) ──
  const wallPal = ['#f6ead2', '#e7f0e4', '#f3e3e9', '#fdf6e3', '#f7ecd9', '#e8f1f8', '#f4e8d6', '#f0d9b5', '#efe6f6', '#f8f1df', '#e4efe9', '#fbeedd'];
  const roofPal = ['#c0392b', '#2f6b4f', '#3a5fcd', '#7b2cbf', '#d97706', '#b5179e', '#0f766e', '#9d4edd', '#c9184a', '#e07a1f', '#1d4ed8', '#166534'];
  const trimPal = ['#ffd166', '#f4d35e', '#ffe066'];
  const doorPal = ['#6b3e26', '#5d4037', '#4b3b2a', '#5b2d3a', '#493628'];
  const basePal = ['#8d6e5a', '#6f7a6a', '#8a7a86', '#75808d', '#7f7a6c'];
  const iconBoxPal = ['#e63946', '#2aa876', '#3a86ff', '#9b5de5', '#ff8c1a'];
  const iconRibPal = ['#ffd166', '#ffe066', '#ff5fa2', '#5ad1ff', '#f5f7ff'];
  const rnd = mulberry32(2412);
  let houseN = 0, shopN = 0, aptN = 0;
  const defs = [];
  const baseDef = (kind, x, z, ry) => {
    const d = {
      style: kind, x, z, ry,
      wall: wallPal[Math.floor(rnd() * wallPal.length)], roof: roofPal[Math.floor(rnd() * roofPal.length)],
      trim: trimPal[Math.floor(rnd() * trimPal.length)], door: doorPal[Math.floor(rnd() * doorPal.length)],
      base: basePal[Math.floor(rnd() * basePal.length)], chimneySide: rnd() < 0.5 ? 1 : -1,
      iconBox: iconBoxPal[Math.floor(rnd() * iconBoxPal.length)], iconRibbon: iconRibPal[Math.floor(rnd() * iconRibPal.length)]
    };
    if (kind === 'house') { d.name = HOUSE_NAMES[houseN++ % HOUSE_NAMES.length]; d.w = 6.0 + rnd() * 0.9; d.d = 5.2 + rnd() * 0.6; d.h = 3.1 + rnd() * 0.6; d.rh = 2.2 + rnd() * 0.5; }
    else if (kind === 'shop') { d.name = SHOP_NAMES[shopN++ % SHOP_NAMES.length]; d.w = 5.2 + rnd() * 0.7; d.d = 4.4 + rnd() * 0.5; d.h = 3.4 + rnd() * 0.5; d.rh = 1.5 + rnd() * 0.3; }
    else { d.name = APT_NAMES[aptN++ % APT_NAMES.length]; d.w = 8.2 + rnd() * 1.2; d.d = 6.4 + rnd() * 0.9; d.h = 8.0 + rnd() * 4.6; d.rh = 0; d.flatRoof = true; }
    return d;
  };
  // 격자 블록 24곳: 안쪽 8곳은 단독주택, 바깥 16곳은 상가 8 + 단독주택 8
  for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) {
    if (gx === 0 && gz === 0) continue;
    const x = gx * 30 + (rnd() - 0.5) * 3.5, z = gz * 30 + (rnd() - 0.5) * 3.5;
    let kind;
    if (Math.abs(gx) + Math.abs(gz) <= 2) kind = 'house';
    else kind = rnd() < 0.5 ? 'shop' : 'house';
    const ry = Math.atan2(-x, -z) + (rnd() - 0.5) * 0.18;
    defs.push(baseDef(kind, x, z, ry));
  }
  // 바깥 순환도로 옆 12곳: 아파트 8 + 상가 4
  const outerKinds = ['apartment', 'shop', 'apartment', 'apartment', 'shop', 'apartment', 'apartment', 'shop', 'apartment', 'apartment', 'shop', 'apartment'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26 + (rnd() - 0.5) * 0.06;
    const R = 101 + rnd() * 4;
    const x = Math.sin(a) * R, z = Math.cos(a) * R;
    defs.push(baseDef(outerKinds[i], x, z, a + Math.PI + (rnd() - 0.5) * 0.12));
  }

  const houses = [];
  defs.forEach((def, i) => {
    const g = createHouse(def, i);
    g.position.set(def.x, 0, def.z); g.rotation.y = def.ry;
    scene.add(g);
    houses.push({ group: g, def, index: i, name: def.name, kind: def.style, done: false, isTarget: false, x: def.x, z: def.z });
  });
  scene.updateMatrixWorld(true);
  const glowTex = glowTexture('rgba(255,230,160,1)', 'rgba(255,180,70,0.5)');
  for (const h of houses) {
    const u = h.group.userData;
    h.chimney = h.group.localToWorld(u.chimneyLocal.clone());
    h.center = new THREE.Vector3(h.x, 0, h.z);
    u.chimneyWorld.copy(h.chimney); u.centerWorld.copy(h.center);
    h.glowFactor = 1;
    // v3: 입장 컷신용 창문(앞면 첫 번째 창) 월드 좌표와 바깥 방향
    h.window = h.group.localToWorld(u.windowLocal.clone());
    h.windowNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(h.group.quaternion).normalize();
    h.windowInfo = u.windows && u.windows[0] ? u.windows[0] : null;
  }

  // 가로등: 순환도로 16개 + 광장 8개
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const lp = createLamppost(glowTex); lp.position.set(Math.sin(a) * 85.5, 0, Math.cos(a) * 85.5); lp.rotation.y = a + Math.PI; scene.add(lp);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const lp = createLamppost(glowTex); lp.position.set(Math.sin(a) * 20.5, 0, Math.cos(a) * 20.5); lp.rotation.y = a + Math.PI; scene.add(lp);
  }

  // ── 중앙 광장: 거대한 크리스마스 트리 ──
  const bigTree = new THREE.Group(); scene.add(bigTree);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.4, 3, 12), new THREE.MeshStandardMaterial({ color: '#4a2f1c', roughness: 0.95 })); trunk.position.y = 1.5; bigTree.add(trunk);
  const layers = [[5.8, 5.8, 5.8], [4.7, 5.1, 9.6], [3.8, 4.6, 13.0], [2.8, 4.0, 16.0], [1.9, 3.5, 18.6]];
  const treeGreen = new THREE.MeshStandardMaterial({ color: '#14563a', roughness: 0.88 });
  const treeSnow = new THREE.MeshStandardMaterial({ color: '#eef4ff', roughness: 0.95 });
  layers.forEach(([r, h, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 16), treeGreen); cone.position.y = y; bigTree.add(cone);
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.42, 16), treeSnow); snowCap.position.y = y + h * 0.3; bigTree.add(snowCap);
  });
  const ornCols = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#ff924c', '#c77dff', '#ffffff'];
  const ornRnd = mulberry32(88);
  const ornGlow = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.45)');
  for (let i = 0; i < 56; i++) {
    const y = 4 + ornRnd() * 14.5, rr = (20.5 - y) * 0.27 + 0.4, a = ornRnd() * 6.28, col = ornCols[i % ornCols.length];
    const orn = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshBasicMaterial({ color: col })); orn.position.set(Math.cos(a) * rr * (0.7 + ornRnd() * 0.3), y, Math.sin(a) * rr * (0.7 + ornRnd() * 0.3)); bigTree.add(orn);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ornGlow, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false })); s.scale.set(1.6, 1.6, 1); s.position.copy(orn.position); bigTree.add(s);
  }
  const starMat = new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb703', emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.25 });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), starMat); star.position.y = 21.8; star.scale.set(1, 1.35, 1); bigTree.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95, depthWrite: false })); starGlow.scale.set(14, 14, 1); starGlow.position.y = 21.8; bigTree.add(starGlow);
  const plazaLight = new THREE.PointLight(0xffc978, 900, 95, 1.7); plazaLight.position.set(0, 17, 0); scene.add(plazaLight);
  const giftCols = ['#e63946', '#2aa876', '#3a86ff', '#9b5de5', '#ff8c1a'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.28 + ornRnd() * 0.3, r = 4.6 + ornRnd() * 2.0, s = 1.0 + ornRnd() * 0.8;
    const bx = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), new THREE.MeshStandardMaterial({ color: giftCols[i % giftCols.length], roughness: 0.6 }));
    const rib = new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, s * 0.82, s * 1.02), new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.5, roughness: 0.35 }));
    const gg = new THREE.Group(); gg.add(bx, rib); bx.position.y = s * 0.4; rib.position.y = s * 0.4;
    gg.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); gg.rotation.y = ornRnd() * 3; scene.add(gg);
  }
  // 눈사람
  const snowman = new THREE.Group(); const smMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 });
  const sm1 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), smMat); sm1.position.y = 1.2; snowman.add(sm1);
  const sm2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), smMat); sm2.position.y = 3.0; snowman.add(sm2);
  const sm3 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), smMat); sm3.position.y = 4.3; snowman.add(sm3);
  const smNose = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 8), new THREE.MeshStandardMaterial({ color: '#ff8c1a' })); smNose.rotation.x = Math.PI / 2; smNose.position.set(0, 4.3, 0.95); snowman.add(smNose);
  for (const sx of [-0.24, 0.24]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#111' })); e.position.set(sx, 4.5, 0.62); snowman.add(e); }
  const smHat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 12), new THREE.MeshStandardMaterial({ color: '#1b1b24' })); smHat.position.y = 5.08; snowman.add(smHat);
  const smBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#1b1b24' })); smBrim.position.y = 4.9; snowman.add(smBrim);
  const smScarf = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 8, 18), new THREE.MeshStandardMaterial({ color: '#c81d2b' })); smScarf.rotation.x = Math.PI / 2; smScarf.position.y = 3.75; snowman.add(smScarf);
  snowman.position.set(-10.5, 0, 13.5); snowman.rotation.y = 0.5; scene.add(snowman);

  // 소나무: 건물·도로를 피해 공원 자리와 도시 바깥에
  const trees = buildForest(scene, houses.map(h => ({ x: h.x, z: h.z })), true);

  const snow = buildSnow(scene, 1700);
  const sparks = new SparkPool(scene, 2800);

  // 조준(입장) 링
  const ringGroup = new THREE.Group(); ringGroup.visible = false; scene.add(ringGroup);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 10, 48), ringMat); ring.rotation.x = Math.PI / 2; ringGroup.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 8, 40), ringMat); ring2.rotation.x = Math.PI / 2; ringGroup.add(ring2);
  const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.5, depthWrite: false })); ringGlow.scale.set(9, 9, 1); ringGroup.add(ringGlow);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const markerCone = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.8, 12, 1, true), coneMat); markerCone.position.y = 3.2; markerCone.rotation.x = Math.PI; ringGroup.add(markerCone);

  // 타이틀용 배회 썰매
  const titleSleigh = createSleigh(1.3); titleSleigh.visible = false; scene.add(titleSleigh);

  let camMode = 'title';
  const camLook = new THREE.Vector3(0, 10, 0);
  const chaseTarget = new THREE.Vector3(); const chaseLook = new THREE.Vector3();
  const tmpV = new THREE.Vector3();

  const village = {
    scene, camera, houses, sparks, snow, sky, titleSleigh, ringGroup,
    get mode() { return camMode; },
    setMode(m) { camMode = m; },
    // 배달 대상 지정: 대상만 빛기둥/마커/환한 창문, 나머지는 잔잔한 배경 도시
    setTargets(idxList) {
      const set = new Set(idxList);
      for (const h of houses) {
        h.isTarget = set.has(h.index);
        h.done = false;
        const u = h.group.userData;
        u.marker.visible = h.isTarget; u.done.visible = false;
        h.glowFactor = h.isTarget ? 1 : 0.45;
        u.winMat.emissiveIntensity = h.isTarget ? 1.9 : 0.82;
        for (const wg of u.windowGlows) wg.visible = h.isTarget && !h.done;
        u.icon.scale.set(3.0, 3.0, 1);
        u.check.scale.set(2.4, 2.4, 1);
      }
      ringGroup.visible = false;
    },
    reset(idxList) {
      this.setTargets(idxList || houses.filter(h => h.isTarget).map(h => h.index));
      sparks.clear();
    },
    markDone(i) {
      const h = houses[i]; if (!h || h.done) return;
      h.done = true;
      const u = h.group.userData;
      u.marker.visible = false; u.done.visible = true;
      for (const wg of u.windowGlows) wg.visible = false;
      u.check.scale.set(0.01, 0.01, 1); u.check.userData.popT = 0;
    },
    setRing(target, inRange) {
      if (!target) { ringGroup.visible = false; return; }
      ringGroup.visible = true;
      ringGroup.position.set(target.chimney.x, target.chimney.y + 0.4, target.chimney.z);
      const col = inRange ? '#22ff88' : '#ffcc33';
      ringMat.color.set(col); coneMat.color.set(col); ringGlow.material.color.set(col);
    },
    snapChase(sleighPos, forward) {
      const want = tmpV.copy(sleighPos).addScaledVector(forward, -15.5).add({ x: 0, y: 8.0, z: 0 });
      camera.position.copy(want);
      chaseTarget.copy(sleighPos); chaseLook.copy(sleighPos).addScaledVector(forward, 8).add({ x: 0, y: 0.3, z: 0 });
      camera.lookAt(chaseLook);
    },
    updateCamera(dt, t, sleighPos, forward) {
      if (camMode === 'title') {
        const a = t * 0.05;
        const rad = 108;
        camera.position.set(Math.sin(a) * rad, 42 + Math.sin(t * 0.13) * 5, Math.cos(a) * rad);
        camLook.set(0, 10, 0); camera.lookAt(camLook);
      } else if (camMode === 'chase') {
        const want = tmpV.copy(sleighPos).addScaledVector(forward, -15.5).add({ x: 0, y: 8.0, z: 0 });
        const k = 1 - Math.exp(-dt * 5.5);
        camera.position.lerp(want, k);
        chaseTarget.lerp(sleighPos, 1 - Math.exp(-dt * 8));
        const look = new THREE.Vector3().copy(sleighPos).addScaledVector(forward, 8).add({ x: 0, y: 0.3, z: 0 });
        chaseLook.lerp(look, 1 - Math.exp(-dt * 7));
        camera.lookAt(chaseLook);
      }
    },
    update(dt, t, cam) {
      sky.skyMat.uniforms.time.value = t; sky.starMat.uniforms.time.value = t;
      for (const a of sky.auroras) a.material.uniforms.time.value = t;
      sky.moonGlow.material.opacity = 0.78 + Math.sin(t * 0.8) * 0.06;
      for (let i = 0; i < houses.length; i++) {
        const h = houses[i], u = h.group.userData;
        if (h.isTarget && !h.done) {
          const ph = t * 1.6 + i * 0.9;
          u.icon.position.y = u.roofTopY + 5.4 + Math.sin(ph) * 0.55;
          u.iconGlow.position.y = u.icon.position.y;
          const s = 3.0 + Math.sin(ph * 1.3) * 0.28; u.icon.scale.set(s, s, 1);
          u.ring.scale.setScalar(1 + Math.sin(ph * 1.4) * 0.12);
          u.halo.material.opacity = 0.6 + Math.sin(ph) * 0.22;
          u.beam.material.opacity = 0.62 + Math.sin(ph * 0.8) * 0.16;
          u.beam.rotation.y = t * 0.4 + i;
        } else if (h.isTarget && h.done) {
          u.emberGlow.material.opacity = 0.55 + Math.sin(t * 5 + i) * 0.2;
          if (u.check.userData.popT !== undefined) {
            u.check.userData.popT += dt * 3.2;
            const p = Math.min(1, u.check.userData.popT);
            const sc = (1 - Math.pow(1 - p, 3)) * 2.4 * (1 + Math.sin(p * Math.PI) * 0.25);
            u.check.scale.set(sc, sc, 1);
            if (p >= 1) { u.check.scale.set(2.4, 2.4, 1); delete u.check.userData.popT; }
          }
        }
        const gf = h.glowFactor;
        for (let k = 0; k < u.windowGlows.length; k++) u.windowGlows[k].material.opacity = (0.42 + Math.sin(t * 2.2 + k * 1.7 + i) * 0.1) * gf;
        for (let k = 0; k < u.bulbs.length; k++) { const tw = 0.65 + 0.35 * Math.sin(t * 3 + k * 1.1 + i * 0.6); u.bulbs[k].scale.setScalar((0.85 + tw * 0.4) * (0.55 + 0.45 * gf)); }
      }
      star.rotation.y = t * 0.8; starGlow.material.opacity = 0.8 + Math.sin(t * 2.4) * 0.15;
      plazaLight.intensity = 850 + Math.sin(t * 1.8) * 120;
      snow.update(dt, t, cam);
      sparks.update(dt);
    }
  };
  return village;
}

// ---------------------------------------------------------------------------
// 산타 공방 무대 (1단계 선물 포장)
// ---------------------------------------------------------------------------
export function createWorkshop() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a0f0a);
  scene.fog = new THREE.Fog(0x2a160d, 26, 60);
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 120);
  camera.position.set(0.8, 3.3, 10.2); camera.lookAt(0.8, 1.5, -0.6);

  scene.add(new THREE.AmbientLight(0xffd9b0, 0.85));
  const hemi = new THREE.HemisphereLight(0xffd7a8, 0x4a2a1a, 0.9); scene.add(hemi);
  const keyLight = new THREE.PointLight(0xffc27a, 260, 34, 1.8); keyLight.position.set(1.5, 8.5, 5.5); scene.add(keyLight);
  const warmLeft = new THREE.PointLight(0xff9a4d, 120, 24, 1.8); warmLeft.position.set(-7.5, 4.5, 0.5); scene.add(warmLeft);
  const warmRight = new THREE.PointLight(0xffb066, 110, 26, 1.8); warmRight.position.set(8.0, 5.0, -2.5); scene.add(warmRight);
  const coolWin = new THREE.PointLight(0x7fa8ff, 60, 18, 1.8); coolWin.position.set(-4.5, 6.2, -7.5); scene.add(coolWin);

  // 바닥 & 벽
  const floorTex = woodTexture('#86552f', '#59321a', 10, 512); floorTex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wallTex = woodTexture('#6d4427', '#482a15', 12, 512); wallTex.repeat.set(3, 2);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 })); backWall.position.set(0, 9, -9); scene.add(backWall);
  const sideL = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ map: wallTex.clone(), roughness: 0.9 })); sideL.material.map.repeat.set(2, 1.6); sideL.position.set(-14, 9, 0); sideL.rotation.y = Math.PI / 2; scene.add(sideL);
  const sideR = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ map: wallTex.clone(), roughness: 0.9 })); sideR.material.map.repeat.set(2, 1.6); sideR.position.set(14, 9, 0); sideR.rotation.y = -Math.PI / 2; scene.add(sideR);
  // 천장 나무 들보
  for (let i = 0; i < 4; i++) { const beam = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 0.7), new THREE.MeshStandardMaterial({ color: '#3d2312', roughness: 0.9 })); beam.position.set(0, 10.4 + (i % 2) * 0.1, -8 + i * 4); scene.add(beam); }

  // 창문 (밤하늘 마을이 보이는)
  const windowG = new THREE.Group(); windowG.position.set(-4.6, 6.3, -8.85); scene.add(windowG);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.0), new THREE.MeshBasicMaterial({ map: nightWindowTexture() })); windowG.add(winGlass);
  const winFrameMat = new THREE.MeshStandardMaterial({ color: '#f3e7cf', roughness: 0.8 });
  const fT = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.3, 0.25), winFrameMat); fT.position.set(0, 2.15, 0.1); windowG.add(fT);
  const fB = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.34, 0.45), winFrameMat); fB.position.set(0, -2.1, 0.15); windowG.add(fB);
  for (const sx of [-2.35, 2.35]) { const fS = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 0.25), winFrameMat); fS.position.set(sx, 0, 0.1); windowG.add(fS); }
  const fV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.0, 0.14), winFrameMat); windowG.add(fV);
  const fH = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 0.14), winFrameMat); windowG.add(fH);
  const snowSill = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 0.5), new THREE.MeshStandardMaterial({ color: '#eef3ff', roughness: 0.95 })); snowSill.position.set(0, -1.95, 0.3); windowG.add(snowSill);
  // 커튼
  for (const sx of [-2.65, 2.65]) { const cur = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.2), new THREE.MeshStandardMaterial({ color: '#a31b28', roughness: 0.85 })); cur.position.set(sx, 0, 0.3); windowG.add(cur); }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.4, 8), new THREE.MeshStandardMaterial({ color: '#f6c14b', metalness: 0.7, roughness: 0.3 })); rod.rotation.z = Math.PI / 2; rod.position.set(0, 2.45, 0.3); windowG.add(rod);

  // 선반 & 장난감 (오른쪽 벽)
  const shelfMat = new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.85 });
  for (let s = 0; s < 2; s++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 1.1), shelfMat); shelf.position.set(5.2, 4.6 + s * 2.6, -8.3); scene.add(shelf);
    const rndT = mulberry32(50 + s);
    for (let i = 0; i < 6; i++) {
      const cols = ['#e63946', '#2aa876', '#3a86ff', '#9b5de5', '#ff8c1a', '#ffd166'];
      const w = 0.5 + rndT() * 0.5, h = 0.5 + rndT() * 0.7;
      const toy = new THREE.Mesh(rndT() > 0.5 ? new THREE.BoxGeometry(w, h, 0.6) : new THREE.SphereGeometry(w * 0.55, 10, 8), new THREE.MeshStandardMaterial({ color: cols[(i + s) % cols.length], roughness: 0.6 }));
      toy.position.set(2.6 + i * 1.02, 4.72 + s * 2.6 + h * 0.4, -8.0); scene.add(toy);
    }
  }
  // 벽 선반 위 작은 인형들 (테디베어)
  const teddy = new THREE.Group();
  const tbMat = new THREE.MeshStandardMaterial({ color: '#a9713f', roughness: 0.85 });
  const tbBody = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), tbMat); tbBody.position.y = 0.55; teddy.add(tbBody);
  const tbHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), tbMat); tbHead.position.y = 1.2; teddy.add(tbHead);
  for (const sx of [-0.26, 0.26]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), tbMat); ear.position.set(sx, 1.5, 0); teddy.add(ear); const arm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), tbMat); arm.position.set(sx * 1.6, 0.7, 0.2); teddy.add(arm); }
  teddy.position.set(3.0, 4.72, -8.05); teddy.scale.setScalar(0.62); scene.add(teddy);

  // 천장 전구 줄 (두 줄)
  const glowTex = glowTexture('rgba(255,235,180,1)', 'rgba(255,190,90,0.5)');
  const bulbCols = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#ff924c', '#c77dff'];
  const stringBulbs = [];
  for (let line = 0; line < 2; line++) {
    const z = line === 0 ? -7.2 : -3.4;
    const n = 17;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const x = -11 + u * 22;
      const y = 9.4 - Math.sin(u * Math.PI) * 1.3;
      const col = bulbCols[(i + line * 3) % bulbCols.length];
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: col })); b.position.set(x, y, z); scene.add(b);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false })); s.scale.set(1.5, 1.5, 1); s.position.copy(b.position); scene.add(s);
      stringBulbs.push({ b, s, ph: i * 0.7 + line * 1.9 });
    }
  }

  // 왼쪽 구석 크리스마스 트리
  const tree = new THREE.Group(); tree.position.set(-8.4, 0, -4.6); scene.add(tree);
  const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 8), new THREE.MeshStandardMaterial({ color: '#4a2f1c' })); tTrunk.position.y = 0.6; tree.add(tTrunk);
  const tMat = new THREE.MeshStandardMaterial({ color: '#155a3b', roughness: 0.86 });
  [[2.5, 2.8, 2.2], [2.0, 2.4, 3.7], [1.5, 2.1, 4.9], [1.0, 1.7, 5.9]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), tMat); c.position.y = y; tree.add(c); });
  const tStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb703', emissiveIntensity: 2.0 })); tStar.position.y = 7.0; tree.add(tStar);
  const tStarGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.9, depthWrite: false })); tStarGlow.scale.set(4.5, 4.5, 1); tStarGlow.position.y = 7.0; tree.add(tStarGlow);
  const trnd = mulberry32(61);
  for (let i = 0; i < 26; i++) {
    const y = 1.6 + trnd() * 5.0, a = trnd() * 6.28, rr = (7.2 - y) * 0.33 + 0.2;
    const col = bulbCols[i % bulbCols.length];
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: col })); o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); tree.add(o);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.65, depthWrite: false })); s.scale.set(1.1, 1.1, 1); s.position.copy(o.position); tree.add(s);
  }

  // 작업대
  const benchTex = woodTexture('#b07a45', '#7a5228', 8, 512); benchTex.repeat.set(3, 1.2);
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(16, 0.36, 5.6), new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.75 }));
  benchTop.position.set(0, 1.05, 0.6); scene.add(benchTop);
  const frontTex = woodTexture('#7d4d24', '#4e2d12', 5, 512); frontTex.repeat.set(3, 1);
  const benchFront = new THREE.Mesh(new THREE.BoxGeometry(16, 1.0, 0.3), new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.85 })); benchFront.position.set(0, 0.5, 3.3); scene.add(benchFront);
  const runner = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.04, 2.3), new THREE.MeshStandardMaterial({ color: '#a51c2b', roughness: 0.8 })); runner.position.set(0, 1.25, 0.55); scene.add(runner);
  const runnerTrim = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.05, 0.18), new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.5, roughness: 0.4 })); runnerTrim.position.set(0, 1.26, 1.74); scene.add(runnerTrim.clone());
  const runnerTrim2 = runnerTrim.clone(); runnerTrim2.position.z = -0.64; scene.add(runnerTrim2);
  // 작업대 위 소품: 리본 롤, 가위, 초, 머그컵
  const rollCols = ['#ffd166', '#ff5fa2', '#5ad1ff', '#f5f7ff'];
  rollCols.forEach((c, i) => {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
    roll.position.set(-6.9 + i * 0.55, 1.52, 1.9); roll.rotation.z = Math.PI / 2; roll.rotation.y = 0.4; scene.add(roll);
  });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.42, 14), new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.5 })); mug.position.set(6.9, 1.46, 2.0); scene.add(mug);
  const coco = new THREE.Mesh(new THREE.CircleGeometry(0.21, 14), new THREE.MeshStandardMaterial({ color: '#5a3418', roughness: 0.4 })); coco.rotation.x = -Math.PI / 2; coco.position.set(6.9, 1.68, 2.0); scene.add(coco);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 12), new THREE.MeshStandardMaterial({ color: '#f7ecd9', roughness: 0.7 })); candle.position.set(-6.6, 1.52, -1.4); scene.add(candle);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), new THREE.MeshBasicMaterial({ color: '#ffd166' })); flame.position.set(-6.6, 1.96, -1.4); scene.add(flame);
  const flameGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.85, depthWrite: false })); flameGlow.scale.set(1.8, 1.8, 1); flameGlow.position.copy(flame.position); scene.add(flameGlow);
  const candleLight = new THREE.PointLight(0xffb347, 30, 9, 1.8); candleLight.position.copy(flame.position); scene.add(candleLight);

  // 썰매 전시대 (작업실 오른쪽, 살짝 높은 나무 단상 위)
  const riserTex = woodTexture('#6b4022', '#3f2412', 4, 256); riserTex.repeat.set(2, 1);
  const riser = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.9, 4.4), new THREE.MeshStandardMaterial({ map: riserTex, roughness: 0.85 })); riser.position.set(6.7, 0.45, -4.5); scene.add(riser);
  const riserCloth = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.06, 4.1), new THREE.MeshStandardMaterial({ color: '#a51c2b', roughness: 0.8 })); riserCloth.position.set(6.7, 0.92, -4.5); scene.add(riserCloth);
  const riserTrim = new THREE.Mesh(new THREE.BoxGeometry(8.66, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: '#f6c14b', metalness: 0.6, roughness: 0.35 })); riserTrim.position.set(6.7, 0.72, -2.32); scene.add(riserTrim);
  // 썰매 (앞쪽이 -X 를 향하게)
  const sleigh = createSleigh(1.25);
  const SLEIGH_HOME = { x: 6.9, y: 0.9, z: -4.4, ry: -Math.PI / 2 + 0.3 };
  sleigh.position.set(SLEIGH_HOME.x, SLEIGH_HOME.y, SLEIGH_HOME.z);
  sleigh.rotation.y = SLEIGH_HOME.ry;
  scene.add(sleigh);
  // v3: 선물이 쏙 적재될 때 출렁이는 스프링 바운스
  const spring = { y: 0, v: 0 };
  const bounceSleigh = (v = -1.1) => { spring.v += v; };
  const sleighHomeX = SLEIGH_HOME.x, sleighHomeZ = SLEIGH_HOME.z;
  const stackAnchor = sleigh.userData.stackAnchor;
  sleigh.updateMatrixWorld(true);
  const stackOrigin = sleigh.userData.stackAnchor.getWorldPosition(new THREE.Vector3());
  const stackYaw = sleigh.rotation.y;
  // 적재 슬롯 (선물 12개가 2층으로 차곡차곡: 3열 x 2줄 x 2층)
  const slotLocal = [];
  for (let layer = 0; layer < 2; layer++) for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
    slotLocal.push(new THREE.Vector3((col - 1) * 0.52, layer * 0.44, 0.34 - row * 0.5));
  }

  const cameraSpec = { portrait: false };
  function resize(aspect) {
    camera.aspect = aspect;
    const portrait = aspect < 1.05;
    cameraSpec.portrait = portrait;
    if (portrait) {
      camera.fov = 50; camera.position.set(0.0, 4.2, 13.5); camera.lookAt(0.0, 1.9, -0.4);
    } else if (aspect > 1.6) {
      camera.fov = 48; camera.position.set(0.9, 3.4, 9.2); camera.lookAt(1.0, 1.5, -0.6);
    } else {
      camera.fov = 50; camera.position.set(0.6, 3.5, 10.4); camera.lookAt(0.6, 1.55, -0.6);
    }
    camera.updateProjectionMatrix();
  }
  // v2: 포장 상자 자리(작업대 가운데) · 포장지/리본 선택지 자리 3곳(앞쪽)
  function getBoxHome() {
    if (cameraSpec.portrait) return new THREE.Vector3(0, 1.24, -0.65);
    return new THREE.Vector3(0, 1.24, -0.55);
  }
  function getTrayHomes() {
    if (cameraSpec.portrait) {
      return [new THREE.Vector3(-1.42, 1.24, 2.5), new THREE.Vector3(0, 1.24, 2.7), new THREE.Vector3(1.42, 1.24, 2.5)];
    }
    return [new THREE.Vector3(-2.75, 1.24, 3.45), new THREE.Vector3(0, 1.24, 3.7), new THREE.Vector3(2.75, 1.24, 3.45)];
  }
  // 화면 비율에 맞는 선물 상자 자리 3곳 (v1 호환)
  function getBoxHomes() {
    if (cameraSpec.portrait) {
      return [new THREE.Vector3(-1.45, 1.24, 0.9), new THREE.Vector3(1.45, 1.24, 0.55), new THREE.Vector3(0, 1.24, -0.65)];
    }
    const s = camera.aspect > 1.6 ? 1 : 1.12;
    return [new THREE.Vector3(-3.3 * s, 1.24, 0.5), new THREE.Vector3(0, 1.24, 0.95), new THREE.Vector3(3.3 * s, 1.24, 0.5)];
  }

  return {
    scene, camera, sleigh, stackAnchor, stackOrigin, stackYaw, slotLocal, resize, getBoxHomes, getBoxHome, getTrayHomes, cameraSpec, SLEIGH_HOME,
    bounceSleigh, spring,
    update(dt, t) {
      keyLight.intensity = 250 + Math.sin(t * 7.1) * 12 + Math.sin(t * 13.3) * 6;
      for (const sb of stringBulbs) { const tw = 0.55 + 0.45 * Math.sin(t * 2.6 + sb.ph); sb.s.material.opacity = 0.35 + tw * 0.5; sb.b.scale.setScalar(0.85 + tw * 0.3); }
      tStar.rotation.y = t * 0.9; tStarGlow.material.opacity = 0.75 + Math.sin(t * 2.2) * 0.18;
      flame.scale.set(1, 0.9 + Math.sin(t * 12) * 0.15, 1); flameGlow.material.opacity = 0.75 + Math.sin(t * 10) * 0.12;
      candleLight.intensity = 26 + Math.sin(t * 11) * 4;
      // 스프링 바운스(선물 적재 시 출렁)
      spring.v += (-spring.y * 130 - spring.v * 7.5) * dt; spring.y += spring.v * dt;
      // 썰매 살랑살랑 (전시대 위에서)
      sleigh.position.y = SLEIGH_HOME.y + 0.04 + Math.sin(t * 1.7) * 0.04 + spring.y;
      sleigh.rotation.z = Math.sin(t * 1.3) * 0.015 + spring.y * 0.25;
      sleigh.rotation.x = spring.v * -0.01;
      // 루돌프 다리 살랑·코 반짝임
      animateReindeer(sleigh, t, 0.32);
    }
  };
}
