// 3D 모델 빌더: 선물 상자, 산타 썰매+루돌프, 집, 나무, 가로등, 큰 트리, 반짝이 파티클
import * as THREE from 'three';
import { glowTexture, softDotTexture, giftSpriteTexture, roundIconTexture, beamTexture, paperTexture, litWindowTexture, mulberry32 } from './util.js';

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04, ...opts });

function shadowed(m) { m.castShadow = false; m.receiveShadow = false; return m; }

// ---------------------------------------------------------------------------
// 선물 상자 (포장지 + 리본 + 나비 매듭)
// ---------------------------------------------------------------------------
export function createGiftBox(boxColor, ribbonColor, size = 1.3) {
  const g = new THREE.Group();
  const mBox = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.52, metalness: 0.08, emissive: boxColor, emissiveIntensity: 0.06 });
  const mRib = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.28, metalness: 0.55, emissive: ribbonColor, emissiveIntensity: 0.22 });
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(size * 0.94, size * 0.78, size * 0.94), mBox));
  body.position.y = size * 0.39;
  const lid = shadowed(new THREE.Mesh(new THREE.BoxGeometry(size * 1.03, size * 0.16, size * 1.03), mBox));
  lid.position.y = size * 0.84;
  // 포장지 위 얇은 장식 줄
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, transparent: true, opacity: 0.28 });
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.95, size * 0.045, size * 0.95), stripeMat); s1.position.y = size * 0.38;
  // 리본 띠
  const rw = size * 0.15;
  const r1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(rw, size * 0.81, size * 0.985), mRib)); r1.position.y = size * 0.41;
  const r2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(size * 0.985, size * 0.81, rw), mRib)); r2.position.y = size * 0.41;
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(rw, size * 0.05, size * 1.05), mRib); t1.position.y = size * 0.945;
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.05, size * 0.05, rw), mRib); t2.position.y = size * 0.945;
  // 나비 매듭
  const loopGeo = new THREE.TorusGeometry(size * 0.17, size * 0.052, 8, 18);
  const loopL = new THREE.Mesh(loopGeo, mRib); loopL.position.set(-size * 0.17, size * 1.02, 0); loopL.rotation.set(Math.PI / 2, 0, 0.5); loopL.scale.set(1, 0.75, 1);
  const loopR = new THREE.Mesh(loopGeo, mRib); loopR.position.set(size * 0.17, size * 1.02, 0); loopR.rotation.set(Math.PI / 2, 0, -0.5); loopR.scale.set(1, 0.75, 1);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.085, 10, 8), mRib); knot.position.y = size * 1.0;
  // 리본 끝자락
  const tailGeo = new THREE.BoxGeometry(size * 0.1, size * 0.03, size * 0.34);
  const tailL = new THREE.Mesh(tailGeo, mRib); tailL.position.set(-size * 0.22, size * 0.99, size * 0.16); tailL.rotation.y = 0.6;
  const tailR = new THREE.Mesh(tailGeo, mRib); tailR.position.set(size * 0.22, size * 0.99, size * 0.16); tailR.rotation.y = -0.6;
  g.add(body, lid, s1, r1, r2, t1, t2, loopL, loopR, knot, tailL, tailR);
  // 넓은 클릭 판정용 투명 히트박스
  const hit = new THREE.Mesh(new THREE.BoxGeometry(size * 1.5, size * 1.55, size * 1.5), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = size * 0.5;
  g.add(hit);
  g.userData = { size, boxColor, ribbonColor, hit, mBox, mRib, loopL, loopR, body, lid };
  return g;
}

// ---------------------------------------------------------------------------
// 산타 썰매 + 루돌프 (앞쪽 = +Z)
// ---------------------------------------------------------------------------
export function createSleigh(scale = 1) {
  const root = new THREE.Group();
  const model = new THREE.Group();
  root.add(model);
  root.scale.setScalar(scale);
  root.userData.model = model;

  const red = new THREE.MeshStandardMaterial({ color: '#c81d2b', roughness: 0.42, metalness: 0.18 });
  const redDark = new THREE.MeshStandardMaterial({ color: '#94131f', roughness: 0.5, metalness: 0.12 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f6c14b', roughness: 0.28, metalness: 0.8, emissive: '#7a5410', emissiveIntensity: 0.25 });
  const wood = new THREE.MeshStandardMaterial({ color: '#6e3f1f', roughness: 0.75 });
  const brown = new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 0.8 });
  const brownLight = new THREE.MeshStandardMaterial({ color: '#b07b4a', roughness: 0.8 });
  const white = new THREE.MeshStandardMaterial({ color: '#f7f7fb', roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: '#f2c09a', roughness: 0.7 });
  const black = new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.6 });

  // ---- 썰매 몸체 ----
  const sled = new THREE.Group(); model.add(sled);
  // 활강 날(러너)
  for (const sx of [-0.72, 0.72]) {
    const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.0), gold)); r.position.set(sx, 0.1, -0.05); sled.add(r);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 14, Math.PI * 0.62), gold);
    curl.position.set(sx, 0.48, 1.42); curl.rotation.set(0, Math.PI / 2, -0.95); sled.add(curl);
    const postF = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), gold)); postF.position.set(sx, 0.4, 0.85); sled.add(postF);
    const postB = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), gold)); postB.position.set(sx, 0.4, -0.85); sled.add(postB);
  }
  // 바닥판
  const floor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 2.6), redDark)); floor.position.set(0, 0.66, -0.05); sled.add(floor);
  // 옆판 (앞이 살짝 들린 곡선 느낌)
  for (const sx of [-0.8, 0.8]) {
    const side = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 2.45), red)); side.position.set(sx, 1.0, -0.12); sled.add(side);
    const trim = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 2.55), gold)); trim.position.set(sx, 1.38, -0.12); sled.add(trim);
  }
  // 앞판(높이 솟은 뱃머리)
  const front1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.5, 0.14), red)); front1.position.set(0, 1.16, 1.12); sled.add(front1);
  const frontTrim = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.1, 0.18), gold)); frontTrim.position.set(0, 1.44, 1.12); sled.add(frontTrim);
  const curl2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 8, 14, Math.PI * 0.9), gold); curl2.position.set(0, 1.62, 1.2); curl2.rotation.set(0, 0, 0.25); sled.add(curl2);
  // 뒷판(높은 등받이)
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.0, 0.16), red)); back.position.set(0, 1.16, -1.32); sled.add(back);
  const backTrim = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.1, 0.2), gold)); backTrim.position.set(0, 1.68, -1.32); sled.add(backTrim);
  const backCurl = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 14, Math.PI * 0.85), gold); backCurl.position.set(0, 1.86, -1.34); backCurl.rotation.set(0, 0, 0.4); sled.add(backCurl);
  // 좌석
  const seat = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.14, 1.55), wood)); seat.position.set(0, 1.2, 0.25); sled.add(seat);

  // ---- 선물 자루 ----
  const sack = new THREE.Group(); sack.position.set(0, 1.55, -1.02); sled.add(sack);
  const sackBall = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), new THREE.MeshStandardMaterial({ color: '#9a6b3f', roughness: 0.95 })));
  sackBall.scale.set(1.05, 0.92, 0.8); sack.add(sackBall);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 16), gold); rope.position.set(0, 0.46, 0.05); rope.rotation.x = Math.PI / 2; sack.add(rope);
  const sackTop = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: '#a97a4a', roughness: 0.95 })));
  sackTop.scale.set(1, 0.55, 0.9); sackTop.position.set(0, 0.62, 0.03); sack.add(sackTop);

  // ---- 산타 ----
  const santa = new THREE.Group(); santa.position.set(0, 1.25, 0.55); sled.add(santa);
  const torso = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.43, 0.8, 14), red)); torso.position.y = 0.55; santa.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.13, 14), black); belt.position.y = 0.46; santa.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), gold); buckle.position.set(0, 0.46, 0.4); santa.add(buckle);
  // 다리
  for (const sx of [-0.18, 0.18]) { const leg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 10), redDark)); leg.rotation.x = Math.PI / 2.1; leg.position.set(sx, 0.14, 0.2); santa.add(leg); const boot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), black); boot.scale.set(1, 0.75, 1.3); boot.position.set(sx, 0.12, 0.48); santa.add(boot); }
  // 머리
  const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), skin)); head.position.y = 1.16; santa.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: '#e89a7a', roughness: 0.6 })); nose.position.set(0, 1.13, 0.255); santa.add(nose);
  for (const sx of [-0.09, 0.09]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), black); eye.position.set(sx, 1.21, 0.235); santa.add(eye); }
  // 수염
  const beard = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), white)); beard.scale.set(1.02, 1.25, 0.72); beard.position.set(0, 0.94, 0.16); santa.add(beard);
  for (const sx of [-0.09, 0.09]) { const mo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), white); mo.scale.set(1.35, 0.6, 0.7); mo.position.set(sx, 1.05, 0.25); santa.add(mo); }
  // 모자
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.66, 14), red); hat.position.set(0, 1.62, -0.06); hat.rotation.x = -0.3; santa.add(hat);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.085, 8, 18), white); brim.position.set(0, 1.36, 0.0); brim.rotation.x = Math.PI / 2 - 0.12; santa.add(brim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), white); pom.position.set(0, 1.93, -0.24); santa.add(pom);
  // 팔 (고삐를 잡은 자세)
  const handPos = [];
  for (const sx of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.62, 10), red);
    arm.position.set(sx, 0.78, 0.26); arm.rotation.x = 1.05; santa.add(arm);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), white); mitt.position.set(sx * 0.86, 0.62, 0.55); santa.add(mitt);
    handPos.push(new THREE.Vector3(sx * 0.86, 1.25 + 0.62, 0.55 + 0.55));
  }

  // ---- 루돌프 ----
  const deer = new THREE.Group(); deer.position.set(0, 0.55, 3.75); model.add(deer);
  const dbody = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), brown)); dbody.scale.set(0.82, 0.82, 1.55); dbody.position.y = 0.42; deer.add(dbody);
  const dchest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), brownLight); dchest.scale.set(0.86, 0.9, 0.8); dchest.position.set(0, 0.42, 0.48); deer.add(dchest);
  const neck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.72, 12), brown)); neck.position.set(0, 0.82, 0.78); neck.rotation.x = 0.62; deer.add(neck);
  const dhead = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.33, 16, 12), brown)); dhead.scale.set(0.92, 0.95, 1.05); dhead.position.set(0, 1.2, 1.06); deer.add(dhead);
  const snout = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), brownLight)); snout.scale.set(0.85, 0.78, 1.25); snout.position.set(0, 1.1, 1.38); deer.add(snout);
  const noseMat = new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff1a1a', emissiveIntensity: 2.4, roughness: 0.3 });
  const dnose = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), noseMat); dnose.position.set(0, 1.13, 1.64); deer.add(dnose);
  const noseGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,120,110,1)', 'rgba(255,40,40,0.6)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  noseGlow.scale.set(1.6, 1.6, 1); noseGlow.position.copy(dnose.position); deer.add(noseGlow);
  const noseLight = new THREE.PointLight(0xff3322, 4.5, 14, 2); noseLight.position.copy(dnose.position); deer.add(noseLight);
  for (const sx of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), black); eye.position.set(sx, 1.28, 1.3); deer.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), brown); ear.position.set(sx * 1.5, 1.47, 0.96); ear.rotation.set(-0.3, 0, sx * -1.6); deer.add(ear);
  }
  // 뿔 (가지가 있는 사슴뿔)
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#6f4c29', roughness: 0.7 });
  for (const sx of [-1, 1]) {
    const ag = new THREE.Group(); ag.position.set(sx * 0.15, 1.45, 0.98); deer.add(ag);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.55, 7), antlerMat); beam.position.set(sx * 0.12, 0.2, -0.06); beam.rotation.z = sx * -0.5; beam.rotation.x = -0.25; ag.add(beam);
    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.34, 7), antlerMat); tine1.position.set(sx * 0.24, 0.28, 0.12); tine1.rotation.x = 0.7; tine1.rotation.z = sx * -0.25; ag.add(tine1);
    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 7), antlerMat); tine2.position.set(sx * 0.34, 0.46, -0.14); tine2.rotation.z = sx * -0.9; ag.add(tine2);
  }
  // 다리(공중에서 달리는 자세)
  const legs = [];
  const legDefs = [
    [-0.26, 0.28, 0.62, -0.95], [0.26, 0.28, 0.62, -0.95],
    [-0.26, 0.28, -0.62, 0.95], [0.26, 0.28, -0.62, 0.95]
  ];
  for (const [lx, ly, lz, rot] of legDefs) {
    const leg = new THREE.Group(); leg.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.5, 8), brown); upper.position.y = -0.22; leg.add(upper);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.46, 8), brown); lower.position.set(0, -0.58, 0.12); lower.rotation.x = 0.9; leg.add(lower);
    const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), dark); hoof.position.set(0, -0.76, 0.32); leg.add(hoof);
    leg.rotation.x = rot * 0.75;
    leg.userData.baseRot = rot * 0.75;
    deer.add(leg); legs.push(leg);
  }
  // 꼬리
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), white); tail.scale.set(0.9, 0.9, 1.1); tail.position.set(0, 0.72, -0.86); deer.add(tail);
  // 하네스 + 방울
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.055, 8, 20), red); harness.position.set(0, 0.45, 0.42); deer.add(harness);
  for (const sx of [-0.3, 0, 0.3]) { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold); bell.position.set(sx, 0.03 + Math.abs(sx) * 0.25, 0.5); deer.add(bell); }
  // 고삐
  const reinMat = new THREE.LineBasicMaterial({ color: '#3b2414' });
  for (const sx of [-1, 1]) {
    const pts = [new THREE.Vector3(sx * 0.31, 1.87, 1.1), new THREE.Vector3(sx * 0.3, 1.55, 2.4), new THREE.Vector3(sx * 0.26, 1.72, 3.55), new THREE.Vector3(sx * 0.2, 1.05, 4.3)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    sled.add(new THREE.Line(geo, reinMat));
  }

  // 반짝이 꼬리 기준점, 선물 적재 기준점
  const trailAnchor = new THREE.Object3D(); trailAnchor.position.set(0, 1.3, -1.5); sled.add(trailAnchor);
  const stackAnchor = new THREE.Object3D(); stackAnchor.position.set(0, 1.32, -0.42); sled.add(stackAnchor);
  root.userData.deer = deer; root.userData.legs = legs; root.userData.noseMat = noseMat; root.userData.noseGlow = noseGlow; root.userData.noseLight = noseLight;
  root.userData.head = dhead; root.userData.neck = neck; root.userData.deerBody = dbody; root.userData.deerBaseY = deer.position.y;
  root.userData.trailAnchor = trailAnchor; root.userData.stackAnchor = stackAnchor; root.userData.sled = sled; root.userData.santa = santa;
  return root;
}

// v3: 루돌프·썰매 비행 애니메이션 (갤럽 다리 질주·머리 끄덕임·빨간 코 맥동)
export function animateReindeer(root, t, pace = 1, opts = {}) {
  const u = root && root.userData; if (!u || !u.legs) return;
  const sp = opts.speed || 1;
  const ph = t * 10.5 * pace * sp;
  for (let i = 0; i < u.legs.length; i++) {
    const leg = u.legs[i];
    // 앞다리(0,1)가 먼저 들리고 뒷다리(2,3)가 따라오는 갤럽
    const p = ph + (i < 2 ? 0 : 1.7) + (i % 2) * 0.35;
    leg.rotation.x = leg.userData.baseRot + Math.sin(p) * 0.62 * Math.min(1, 0.35 + pace);
  }
  if (u.deer) {
    u.deer.position.y = (u.deerBaseY || 0.55) + Math.sin(ph * 0.5) * 0.12 * pace;
    u.deer.rotation.x = Math.sin(ph * 0.5 + 0.6) * 0.06 * pace;
  }
  if (u.head) u.head.rotation.x = Math.sin(ph * 0.5 + 1.1) * 0.12 * pace;
  if (u.neck) u.neck.rotation.x = 0.62 + Math.sin(ph * 0.5) * 0.08 * pace;
  const pulse = 0.5 + 0.5 * Math.sin(t * 6.2);
  if (u.noseMat) u.noseMat.emissiveIntensity = 1.9 + pulse * 1.6;
  if (u.noseGlow) { const sc = 1.5 + pulse * 0.5; u.noseGlow.scale.set(sc, sc, 1); u.noseGlow.material.opacity = 0.65 + pulse * 0.35; }
  if (u.noseLight) u.noseLight.intensity = 3.4 + pulse * 3.0;
}

// 이등변 삼각기둥 지붕 지오메트리 (z 방향으로 뻗음)
function prismGeometry(w, h, d) {
  const hw = w / 2, hd = d / 2;
  const v = [
    // 앞면 (z = +hd)
    [-hw, 0, hd], [hw, 0, hd], [0, h, hd],
    // 뒷면 (z = -hd)
    [hw, 0, -hd], [-hw, 0, -hd], [0, h, -hd],
    // 오른쪽 경사면
    [hw, 0, hd], [hw, 0, -hd], [0, h, -hd],
    [hw, 0, hd], [0, h, -hd], [0, h, hd],
    // 왼쪽 경사면
    [-hw, 0, -hd], [-hw, 0, hd], [0, h, hd],
    [-hw, 0, -hd], [0, h, hd], [0, h, -hd],
    // 바닥
    [-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd],
    [-hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]
  ];
  const pos = new Float32Array(v.length * 3);
  v.forEach((p, i) => { pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// 집 (벽·지붕·굴뚝·문·불빛 나는 창문·장식 전구 + 미배달/배달완료 표시)
// ---------------------------------------------------------------------------
export function createHouse(def, index) {
  const g = new THREE.Group();
  const W = def.w || 6.4, D = def.d || 5.6, H = def.h || 3.4, RH = def.rh || 2.6;

  const wallMat = new THREE.MeshStandardMaterial({ color: def.wall, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: def.roof, roughness: 0.75 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#eef3ff', roughness: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: def.trim, roughness: 0.5, metalness: 0.25 });

  // 눈 더미 기초
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(W, D) * 0.78, Math.max(W, D) * 0.86, 0.5, 18), snowMat);
  mound.position.y = 0.12; g.add(mound);
  // 벽
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat); base.position.y = H / 2 + 0.25; g.add(base);
  // 벽 하단 돌/나무 띠
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.18, 0.5, D + 0.18), new THREE.MeshStandardMaterial({ color: def.base || '#8d7b6a', roughness: 0.9 }));
  skirt.position.y = 0.5 + 0.25; g.add(skirt);
  // 지붕 (flatRoof 아파트는 평평한 옥상)
  const flat = !!def.flatRoof;
  const cx = (def.chimneySide || 1) * W * 0.27, cz = -D * 0.16;
  const chimneyH = flat ? 1.3 : 2.0;
  let chimneyBaseY;
  if (flat) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 1.0, D + 0.6), new THREE.MeshStandardMaterial({ color: def.roof, roughness: 0.8 })); parapet.position.y = H + 0.75; g.add(parapet);
    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(W + 0.78, 0.32, D + 0.78), snowMat); roofSnow.position.y = H + 1.4; g.add(roofSnow);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 10), new THREE.MeshStandardMaterial({ color: '#9aa6c0', roughness: 0.6, metalness: 0.3 })); tank.position.set(-W * 0.22, H + 2.25, D * 0.18); g.add(tank);
    const tankSnow = new THREE.Mesh(new THREE.SphereGeometry(0.74, 10, 8), snowMat); tankSnow.scale.set(1, 0.35, 1); tankSnow.position.set(-W * 0.22, H + 3.02, D * 0.18); g.add(tankSnow);
    chimneyBaseY = H + 1.3;
  } else {
    const roof = new THREE.Mesh(prismGeometry(W + 0.9, RH, D + 0.9), roofMat); roof.position.y = H + 0.25; g.add(roof);
    const snowRoof = new THREE.Mesh(prismGeometry(W + 0.94, RH * 0.56 + 0.12, D + 0.94), snowMat); snowRoof.position.y = H + 0.25 + RH * 0.5; g.add(snowRoof);
    const eaveSnow = new THREE.Mesh(new THREE.BoxGeometry(W + 0.96, 0.14, 0.22), snowMat); eaveSnow.position.set(0, H + 0.28, D / 2 + 0.46); g.add(eaveSnow);
    // v4: 지붕 눈 더미 — 용마루·처마에 자연스러운 둥근 눈 뭉치
    const sr = mulberry32(13 + index * 7);
    const ridgeY = H + 0.25 + RH * 0.62;
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5 + sr() * 0.3, 10, 7), snowMat); b.scale.set(1.25, 0.42, 1 + sr() * 0.5); b.position.set(-W * 0.36 + i * (W * 0.18), ridgeY + 0.05 + sr() * 0.06, (sr() - 0.5) * 0.5); g.add(b); }
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.42 + sr() * 0.22, 9, 6), snowMat); b.scale.set(1.1, 0.45, 1.4); b.position.set(sx * (W * 0.42 + sr() * 0.2), H + 0.3, -D * 0.3 + i * D * 0.3); g.add(b); }
    const eaveFront = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.12, 0.3), snowMat); eaveFront.position.set(0, H + 0.9, D * 0.36); eaveFront.rotation.x = 0.5; g.add(eaveFront);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(W + 1.0, 0.16, D + 1.0), trimMat); eave.position.y = H + 0.27; g.add(eave);
    chimneyBaseY = H + 0.25 + RH * 0.5 + chimneyH * 0.35;
  }
  // 굴뚝
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, chimneyH, 0.8), new THREE.MeshStandardMaterial({ color: '#8c4a3c', roughness: 0.9 }));
  chimney.position.set(cx, chimneyBaseY, cz); g.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.2, 0.98), snowMat);
  chimneyCap.position.set(cx, chimney.position.y + chimneyH / 2 + 0.08, cz); g.add(chimneyCap);
  const chimneyPuff = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8), snowMat); chimneyPuff.scale.set(1, 0.42, 1); chimneyPuff.position.set(cx, chimney.position.y + chimneyH / 2 + 0.2, cz); g.add(chimneyPuff);
  // 문
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.14), new THREE.MeshStandardMaterial({ color: def.door || '#5c3a21', roughness: 0.75 }));
  door.position.set(-W * 0.18, 0.25 + 0.82, D / 2 + 0.04); g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.8, roughness: 0.3 }));
  knob.position.set(-W * 0.18 + 0.28, 1.1, D / 2 + 0.13); g.add(knob);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 16), new THREE.MeshStandardMaterial({ color: '#2e8b57', roughness: 0.8 }));
  wreath.position.set(-W * 0.18, 1.55, D / 2 + 0.13); g.add(wreath);
  // 창문 (v4: 따뜻한 불빛 + 커튼 실루엣 텍스처 발광)
  const curtainPal = ['#c0392b', '#2e8b57', '#c9a7f0', '#e8b04a', '#3a86ff', '#d97706', '#b5179e', '#0f766e'];
  const winTex = litWindowTexture(curtainPal[index % curtainPal.length], index % 3 === 0 ? '#ffe0a0' : '#ffd27a');
  const winMat = new THREE.MeshStandardMaterial({ color: '#fff6dd', map: winTex, emissive: '#ffe2b0', emissiveMap: winTex, emissiveIntensity: 1.55, roughness: 0.4 });
  const frameMat = new THREE.MeshStandardMaterial({ color: def.trim || '#7a4a26', roughness: 0.6 });
  const glowTex = glowTexture('rgba(255,225,150,0.95)', 'rgba(255,170,70,0.5)');
  const windowGlows = [];
  const windows = [];
  const winSpots = [
    [W * 0.2, H * 0.62, D / 2 + 0.06, 0],
    [-W * 0.28, H * 0.62, D / 2 + 0.06, 0],
    [W / 2 + 0.06, H * 0.62, D * 0.12, 1],
    [-W / 2 - 0.06, H * 0.62, D * 0.12, -1]
  ];
  for (const [wx, wy, wz, side] of winSpots) {
    const wg = new THREE.Group(); wg.position.set(wx, wy, wz); if (side) wg.rotation.y = side * Math.PI / 2;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.86, 0.08), winMat); wg.add(glass);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.14), frameMat); fTop.position.y = 0.48; wg.add(fTop);
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.12, 0.2), snowMat); fBot.position.y = -0.48; wg.add(fBot);
    const fCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.86, 0.12), frameMat); wg.add(fCrossV);
    const fCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.12), frameMat); wg.add(fCrossH);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.5, depthWrite: false }));
    glow.scale.set(2.4, 2.4, 1); glow.position.z = 0.18; wg.add(glow);
    g.add(wg); windowGlows.push(glow); windows.push({ group: wg, glass, glow, baseX: glass.position.x });
  }
  // ── v2: 상가(shop) / 아파트(apartment) 장식 ──
  if (def.style === 'shop') {
    // 줄무늬 어닝(차양)
    const aw = W * 0.86, n = 6, sw = aw / n;
    for (let i = 0; i < n; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.1, 1.05), new THREE.MeshStandardMaterial({ color: i % 2 ? '#fff7ea' : def.roof, roughness: 0.7 }));
      seg.position.set(-aw / 2 + sw / 2 + i * sw, 2.72, D / 2 + 0.48); seg.rotation.x = 0.32; g.add(seg);
    }
    // 큰 진열창 + 간판
    const bigWin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 1.25, 0.1), winMat); bigWin.position.set(W * 0.19, 1.55, D / 2 + 0.06); g.add(bigWin);
    const bigGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.4, depthWrite: false })); bigGlow.scale.set(3.4, 2.4, 1); bigGlow.position.set(W * 0.19, 1.55, D / 2 + 0.3); g.add(bigGlow); windowGlows.push(bigGlow);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.42, 0.12), trimMat); sign.position.set(0, H - 0.15, D / 2 + 0.09); g.add(sign);
  }
  if (def.style === 'apartment') {
    // 층별 창문 그리드 + 발코니 + 출입구 캐노피
    const rows = Math.max(1, Math.round((H - 1.4) / 1.6));
    for (let r = 0; r < rows; r++) {
      const y = 2.25 + r * 1.6;
      if (y > H - 0.4) break;
      for (const sx of [-W * 0.32, -W * 0.11, W * 0.11, W * 0.32]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.08), winMat); w.position.set(sx, y, D / 2 + 0.05); g.add(w);
        const wb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.16), snowMat); wb.position.set(sx, y - 0.42, D / 2 + 0.1); g.add(wb);
      }
      for (const sx of [-W / 2 - 0.05, W / 2 + 0.05]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.66), winMat); sw.position.set(sx, y, 0); g.add(sw);
      }
      const balc = new THREE.Mesh(new THREE.BoxGeometry(W * 0.4, 0.1, 0.5), trimMat); balc.position.set(0, y - 0.78, D / 2 + 0.3); g.add(balc);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.9), trimMat); canopy.position.set(-W * 0.18, 2.28, D / 2 + 0.45); g.add(canopy);
    const towerGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.35, depthWrite: false })); towerGlow.scale.set(5, 5, 1); towerGlow.position.set(0, 1.8, D / 2 + 0.5); g.add(towerGlow); windowGlows.push(towerGlow);
  }
  // 처마 전구 (색색의 작은 반짝이)
  const bulbCols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff924c', '#c77dff'];
  const bulbs = [];
  const frontZ = D / 2 + 0.42;
  for (let i = 0; i < 7; i++) {
    const bx = -W / 2 + (W / 6) * i;
    const col = bulbCols[(i + index) % bulbCols.length];
    const bm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: col }));
    bm.position.set(bx, H + 0.16, frontZ); g.add(bm); bulbs.push(bm);
    const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false }));
    gs.scale.set(0.72, 0.72, 1); gs.position.copy(bm.position); g.add(gs);
  }
  // 앞마당 미니 울타리
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#f1e6d0', roughness: 0.9 });
  for (const fx of [-W * 0.4, -W * 0.22, W * 0.24, W * 0.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), fenceMat); post.position.set(fx, 0.55, D / 2 + 1.35); g.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.09, 0.09), fenceMat); rail.position.set(0, 0.62, D / 2 + 1.35); g.add(rail);

  // ---- 미배달 표시: 빛기둥 + 반짝이는 선물 표시 ----
  const marker = new THREE.Group(); g.add(marker);
  const roofTopY = flat ? H + 1.55 : H + 0.25 + RH;
  const beamH = 26;
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTexture(), color: '#ff9a2e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.68 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.95, beamH, 14, 1, true), beamMat);
  beam.position.set(cx, roofTopY + beamH / 2 - 0.2, cz); marker.add(beam);
  const beamGlowTex = glowTexture('rgba(255,235,170,1)', 'rgba(255,190,70,0.5)');
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: beamGlowTex, color: '#ffb347', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.5, depthWrite: false }));
  halo.scale.set(3.4, 3.4, 1); halo.position.set(cx, roofTopY + 0.8, cz); marker.add(halo);
  // 굴뚝 위 반짝이 링
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 32), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.set(cx, roofTopY + 0.9, cz); marker.add(ring);
  // 둥둥 떠 있는 선물 아이콘
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: giftSpriteTexture(def.iconBox || '#e63946', def.iconRibbon || '#ffd166'), transparent: true, depthWrite: false }));
  icon.scale.set(3.0, 3.0, 1); icon.position.set(cx, roofTopY + 5.4, cz); marker.add(icon);
  const iconGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: beamGlowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.4, depthWrite: false }));
  iconGlow.scale.set(4.4, 4.4, 1); iconGlow.position.copy(icon.position); marker.add(iconGlow);

  // ---- 배달 완료 표시: 초록 체크 + 따뜻한 불씨 ----
  const done = new THREE.Group(); done.visible = false; g.add(done);
  const check = new THREE.Sprite(new THREE.SpriteMaterial({ map: getCheckTex(), transparent: true, depthWrite: false }));
  check.scale.set(2.4, 2.4, 1); check.position.set(cx, roofTopY + 3.4, cz); done.add(check);
  const emberGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9d4d', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.8, depthWrite: false }));
  emberGlow.scale.set(2.6, 2.6, 1); emberGlow.position.set(cx, roofTopY + 0.8, cz); done.add(emberGlow);

  const chimneyTop = new THREE.Vector3(cx, chimney.position.y + chimneyH / 2 + 0.25, cz);
  g.userData = {
    index, def, marker, done, icon, halo, beam, ring, ringMat, iconGlow, check, emberGlow, windowGlows, windows, bulbs, winMat,
    chimneyLocal: chimneyTop.clone(), chimneyWorld: new THREE.Vector3(), centerWorld: new THREE.Vector3(), roofTopY, roofY: H + 0.25,
    windowLocal: new THREE.Vector3(W * 0.2, H * 0.62, D / 2 + 0.16)
  };
  return g;
}

let _checkTex = null;
function getCheckTex() { if (!_checkTex) _checkTex = roundIconTexture((g, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-s * 0.17, 0); g.lineTo(-s * 0.04, s * 0.13); g.lineTo(s * 0.19, -s * 0.13); g.stroke(); }, 128, 'rgba(34,197,94,0.96)'); return _checkTex; }

// ---------------------------------------------------------------------------
// 가로등
// ---------------------------------------------------------------------------
export function createLamppost(glowTex) {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: '#2c2f3d', roughness: 0.6, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 5.4, 8), dark); pole.position.y = 2.7; g.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.4, 8), dark); base.position.y = 0.2; g.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), new THREE.MeshStandardMaterial({ color: '#f6c14b', metalness: 0.7, roughness: 0.35 })); ring.rotation.x = Math.PI / 2; ring.position.y = 5.1; g.add(ring);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe6a8', toneMapped: false })); lamp.position.y = 5.6; g.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.35, 8), dark); cap.position.y = 5.98; g.add(cap);
  const snow = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ color: '#eef3ff', roughness: 0.95 })); snow.scale.set(1, 0.42, 1); snow.position.y = 6.14; g.add(snow);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.85, depthWrite: false }));
  glow.scale.set(5.2, 5.2, 1); glow.position.y = 5.6; g.add(glow);
  // v4: 가로등 부드러운 볼륨 콘 + 바닥 빛 풀
  const coneMat = new THREE.MeshBasicMaterial({ map: beamTexture('rgba(255,220,150,0.0)', 'rgba(255,210,130,0.10)', 'rgba(255,200,110,0.22)'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 18, 1, true), coneMat); cone.position.y = 2.95; g.add(cone);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffd28a', transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.09; g.add(pool);
  g.userData = { glow, pool };
  return g;
}

// ---------------------------------------------------------------------------
// 반짝이 파티클 풀 (마법 가루, 불꽃, 굴뚝 불씨)
// ---------------------------------------------------------------------------
export class SparkPool {
  constructor(scene, max = 2000) {
    this.max = max;
    this.count = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.baseSize = new Float32Array(max);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    geo.setDrawRange(0, 0);
    this.geo = geo;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: softDotTexture(64) } },
      vertexShader: `
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vColor = aColor; vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (320.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D map; varying vec3 vColor; varying float vAlpha;
        void main() {
          vec4 t = texture2D(map, gl_PointCoord);
          gl_FragColor = vec4(vColor, 1.0) * t * vAlpha;
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  spawn(x, y, z, vx, vy, vz, color, size = 1.0, life = 1.0, gravity = 0, drag = 0) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    const c = color.isColor ? color : new THREE.Color(color);
    this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
    this.baseSize[i] = size; this.size[i] = size;
    this.life[i] = life; this.maxLife[i] = life; this.alpha[i] = 1;
    this.grav[i] = gravity; this.drag[i] = drag;
  }
  burst(x, y, z, opts = {}) {
    const { count = 28, colors = ['#ffd166', '#ff595e', '#8ac926', '#4cc9f0', '#ffffff'], speed = 7, up = 2, size = 1.1, life = 1.0, gravity = 6, spread = 1 } = opts;
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * Math.PI * 0.9;
      const sp = speed * (0.35 + Math.random() * 0.75);
      const vx = Math.cos(a) * Math.cos(b) * sp * spread, vz = Math.sin(a) * Math.cos(b) * sp * spread, vy = Math.sin(b) * sp + up;
      const col = colors[Math.floor(Math.random() * colors.length)];
      this.spawn(x, y, z, vx, vy, vz, col, size * (0.6 + Math.random() * 0.9), life * (0.6 + Math.random() * 0.7), gravity, 1.1);
    }
  }
  update(dt) {
    let i = 0;
    while (i < this.count) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        const last = --this.count;
        if (i !== last) {
          for (let k = 0; k < 3; k++) { this.pos[i * 3 + k] = this.pos[last * 3 + k]; this.vel[i * 3 + k] = this.vel[last * 3 + k]; this.col[i * 3 + k] = this.col[last * 3 + k]; }
          this.life[i] = this.life[last]; this.maxLife[i] = this.maxLife[last]; this.grav[i] = this.grav[last]; this.drag[i] = this.drag[last]; this.baseSize[i] = this.baseSize[last]; this.size[i] = this.size[last]; this.alpha[i] = this.alpha[last];
        }
        continue;
      }
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - this.grav[i] * dt; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const f = this.life[i] / this.maxLife[i];
      this.alpha[i] = Math.min(1, f * 1.8);
      this.size[i] = this.baseSize[i] * (0.5 + 0.7 * f);
      i++;
    }
    this.geo.setDrawRange(0, this.count);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aColor.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
  }
  clear() { this.count = 0; this.geo.setDrawRange(0, 0); }
}

// ---------------------------------------------------------------------------
// v3: 직접 드래그로 싸는 선물 상자 (빈 상자 → 포장지 펼침 → 덮개 4장 접기 → 리본 띠 → 나비 매듭)
//   flaps: left / right / far / near 4개의 접기 피벗(열린 자세 = 상자 밖으로 펼쳐진 상태)
// ---------------------------------------------------------------------------
export function createWrapBox(size = 1.3) {
  const g = new THREE.Group();
  const card = new THREE.MeshStandardMaterial({ color: '#c9975f', roughness: 0.88 });
  const paperMat = new THREE.MeshStandardMaterial({ map: paperTexture(0), roughness: 0.52, metalness: 0.05 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.28, metalness: 0.55, emissive: '#ffd166', emissiveIntensity: 0.22 });
  const bodyMat = card.clone(), lidMat = card.clone();
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(size * 0.94, size * 0.78, size * 0.94), bodyMat)); body.position.y = size * 0.39; g.add(body);
  const lid = shadowed(new THREE.Mesh(new THREE.BoxGeometry(size * 1.03, size * 0.16, size * 1.03), lidMat)); lid.position.y = size * 0.84; g.add(lid);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(size * 0.16, size * 0.03, size * 0.98), new THREE.MeshStandardMaterial({ color: '#e9d6ad', roughness: 0.6, transparent: true, opacity: 0.85 }));
  tape.position.y = size * 0.925; g.add(tape);
  const topY = size * 0.945;
  // 포장지 시트 (드래그로 떨어뜨리면 상자 위에서 쫙 펼쳐짐)
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(size * 1.12, 0.05, size * 1.12), paperMat); sheet.visible = false; g.add(sheet);
  // 포장지 옆면(스커트) — 포장지가 덮이면 상자 몸통 둘레에 종이가 둘러진 모습
  const skirt = new THREE.Group(); g.add(skirt);
  const skW = size * 0.985, skH = size * 0.8, skD = size * 0.985, skT = 0.035;
  const skF = new THREE.Mesh(new THREE.BoxGeometry(skW, skH, skT), paperMat); skF.position.set(0, size * 0.40, skD / 2); skirt.add(skF);
  const skB = new THREE.Mesh(new THREE.BoxGeometry(skW, skH, skT), paperMat); skB.position.set(0, size * 0.40, -skD / 2); skirt.add(skB);
  const skL = new THREE.Mesh(new THREE.BoxGeometry(skT, skH, skD), paperMat); skL.position.set(-skW / 2, size * 0.40, 0); skirt.add(skL);
  const skR = new THREE.Mesh(new THREE.BoxGeometry(skT, skH, skD), paperMat); skR.position.set(skW / 2, size * 0.40, 0); skirt.add(skR);
  skirt.visible = false;

  // ── 덮개(플랩) 4장: 포장지가 펼쳐지면 상자 네 면에서 날개처럼 펼쳐진다 ──
  //   각 피벗은 상자 윗모서리를 축으로 접힌다. 열림(0) → 접힘(foldAngle=±PI) 이면 상자 위를 덮는다.
  const hw = size * 0.505, flapW = size * 0.505, flapD = size * 1.04, flapT = 0.045;
  const flaps = [];
  const mkFlap = (id, px, py, pz, geom, foldAngle, openDir, inward) => {
    const pivot = new THREE.Group(); pivot.position.set(px, py, pz); g.add(pivot);
    const mesh = new THREE.Mesh(geom, paperMat); pivot.add(mesh);
    pivot.rotation.z = 0; pivot.rotation.x = 0;
    const fd = { id, pivot, mesh, foldAngle, fold: 0, done: false, anim: null, arrow: null, openDir, inward };
    // 가이드 화살표가 붙을 위치 (플랩 중앙)
    fd.centerLocal = new THREE.Vector3().copy(openDir).multiplyScalar(flapW * 0.5);
    flaps.push(fd);
    return fd;
  };
  const gL = new THREE.BoxGeometry(flapW, flapT, flapD); gL.translate(-flapW / 2, 0, 0);
  const gR = new THREE.BoxGeometry(flapW, flapT, flapD); gR.translate(flapW / 2, 0, 0);
  const gF = new THREE.BoxGeometry(flapD, flapT, flapW); gF.translate(0, 0, -flapW / 2);
  const gN = new THREE.BoxGeometry(flapD, flapT, flapW); gN.translate(0, 0, flapW / 2);
  mkFlap('left', -hw, topY + 0.01, 0, gL, -Math.PI, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0));
  mkFlap('right', hw, topY + 0.01, 0, gR, Math.PI, new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0));
  mkFlap('far', 0, topY + 0.06, -hw, gF, Math.PI, new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, 1));
  mkFlap('near', 0, topY + 0.06, hw, gN, -Math.PI, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1));
  for (const f of flaps) { f.pivot.visible = false; }
  // 플랩 접기 회전 적용
  const applyFlap = (f) => {
    const a = f.foldAngle * f.fold;
    if (f.id === 'left' || f.id === 'right') { f.pivot.rotation.z = a; f.pivot.rotation.x = 0; }
    else { f.pivot.rotation.x = a; f.pivot.rotation.z = 0; }
  };

  // ── 리본 띠 + 나비 매듭 (가로/세로 진행도로 따로 자란다) ──
  const rw = size * 0.15;
  const bands = new THREE.Group(); g.add(bands);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(rw, size * 0.82, size * 1.02), ribbonMat); r1.position.y = size * 0.42; bands.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.02, size * 0.82, rw), ribbonMat); r2.position.y = size * 0.42; bands.add(r2);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(rw, size * 0.05, size * 1.06), ribbonMat); t1.position.y = topY + 0.135; bands.add(t1);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.06, size * 0.05, rw), ribbonMat); t2.position.y = topY + 0.16; bands.add(t2);
  r1.scale.y = 0.02; r2.scale.x = 0.02; t1.scale.z = 0.02; t2.scale.x = 0.02;
  bands.visible = false;
  const bow = new THREE.Group(); bow.position.y = topY + 0.2; g.add(bow);
  const loopGeo = new THREE.TorusGeometry(size * 0.17, size * 0.052, 8, 18);
  const loopL = new THREE.Mesh(loopGeo, ribbonMat); loopL.position.set(-size * 0.17, size * 0.02, 0); loopL.rotation.set(Math.PI / 2, 0, 0.5); loopL.scale.set(1, 0.75, 1); bow.add(loopL);
  const loopR = new THREE.Mesh(loopGeo, ribbonMat); loopR.position.set(size * 0.17, size * 0.02, 0); loopR.rotation.set(Math.PI / 2, 0, -0.5); loopR.scale.set(1, 0.75, 1); bow.add(loopR);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.085, 10, 8), ribbonMat); bow.add(knot);
  const tailGeo = new THREE.BoxGeometry(size * 0.1, size * 0.03, size * 0.34);
  const tailL = new THREE.Mesh(tailGeo, ribbonMat); tailL.position.set(-size * 0.22, -0.01, size * 0.16); tailL.rotation.y = 0.6; bow.add(tailL);
  const tailR = new THREE.Mesh(tailGeo, ribbonMat); tailR.position.set(size * 0.22, -0.01, size * 0.16); tailR.rotation.y = -0.6; bow.add(tailR);
  bow.visible = false; bow.userData = { baseY: bow.position.y };

  const hit = new THREE.Mesh(new THREE.BoxGeometry(size * 1.55, size * 1.6, size * 1.55), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = size * 0.5; g.add(hit);
  const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,190,1)', 'rgba(255,200,90,0.5)'), blending: THREE.AdditiveBlending, transparent: true, opacity: 0.0, depthWrite: false }));
  ringGlow.scale.set(3.4, 3.4, 1); ringGlow.position.y = size * 0.5; g.add(ringGlow);
  g.userData = { size, bodyMat, lidMat, paperMat, ribbonMat, tape, sheet, skirt, flaps, applyFlap, r1, r2, t1, t2, bands, bow, hit, ringGlow, topY, hw, flapW };
  return g;
}

// v2: 포장지 패턴이 입혀진 완성 선물 (집 안 트리 밑에 놓는 선물 등)
export function createPatternGift(paperIdx, ribbonHex, size = 0.62) {
  const g = createGiftBox('#ffffff', ribbonHex, size);
  const paperMat = new THREE.MeshStandardMaterial({ map: paperTexture(paperIdx), roughness: 0.52, metalness: 0.05 });
  g.userData.body.material = paperMat; g.userData.lid.material = paperMat;
  return g;
}

// v3: 집 안에서 걸어 다니는 산타 (2족 보행).
//   구조: g → body(바운스/착지 스쿼시) → legs + upper(허리 피벗: 상체 숙임) → torso/arms/head/hatGrp(모자 끄덕임)
export function createSantaWalker() {
  const g = new THREE.Group();
  const red = std('#c81d2b', { roughness: 0.45, metalness: 0.1 }), redDark = std('#94131f');
  const white = std('#f7f7fb', { roughness: 0.85 }), skin = std('#f2c09a', { roughness: 0.7 });
  const black = std('#15161c', { roughness: 0.4 }), gold = std('#f6c14b', { roughness: 0.3, metalness: 0.75 });
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const sx of [-0.17, 0.17]) {
    const lg = new THREE.Group(); lg.position.set(sx, 0.62, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.55, 10), redDark); leg.position.y = -0.27; lg.add(leg);
    const trouserFur = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.035, 6, 12), white); trouserFur.rotation.x = Math.PI / 2; trouserFur.position.y = -0.5; lg.add(trouserFur);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.46), black); boot.position.set(0, -0.62, 0.08); lg.add(boot);
    const bootCuff = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.95), white); bootCuff.scale.z = 0.32; bootCuff.position.set(0, -0.52, 0.04); lg.add(bootCuff);
    const bootBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.03), gold); bootBuckle.position.set(0.08, -0.62, 0.315); lg.add(bootBuckle);
    body.add(lg); legs.push(lg);
  }
  // 허리 피벗(상체) — 상체를 앞으로 숙이는 연출용
  const upper = new THREE.Group(); upper.position.set(0, 0.62, 0); body.add(upper);
  const Y = v => v - 0.62;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.45, 0.82, 14), red); torso.position.y = Y(1.03); upper.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.42, 0.13, 14), black); belt.position.y = Y(0.92); upper.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.06), gold); buckle.position.set(0, Y(0.92), 0.42); upper.add(buckle);
  const buckleIn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.07), black); buckleIn.position.set(0, Y(0.92), 0.425); upper.add(buckleIn);
  // v4: 코트 자락 털 트림 + 단추
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.065, 8, 20), white); hemFur.rotation.x = Math.PI / 2; hemFur.position.y = Y(0.655); upper.add(hemFur);
  for (const by of [0.78, 1.02, 1.24]) { const btn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), gold); btn.position.set(0, Y(by), 0.395); upper.add(btn); }
  const arms = []; const mitts = [];
  for (const sx of [-0.4, 0.4]) {
    const ag = new THREE.Group(); ag.position.set(sx, Y(1.32), 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.62, 10), red); arm.position.y = -0.3; ag.add(arm);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.042, 6, 12), white); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.58; ag.add(cuff);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), white); mitt.position.y = -0.65; ag.add(mitt);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), white); thumb.position.set(sx > 0 ? -0.08 : 0.08, -0.62, 0.05); ag.add(thumb);
    ag.rotation.z = sx > 0 ? -0.18 : 0.18; upper.add(ag); arms.push(ag); mitts.push(mitt);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), skin); head.position.y = Y(1.72); upper.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), std('#e89a7a', { roughness: 0.6 })); nose.position.set(0, Y(1.69), 0.265); upper.add(nose);
  for (const sx of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), black); eye.position.set(sx, Y(1.77), 0.245); upper.add(eye);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), white); brow.scale.set(1.3, 0.45, 0.5); brow.position.set(sx, Y(1.84), 0.235); upper.add(brow);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: '#ff9db0', roughness: 0.7, transparent: true, opacity: 0.62 })); cheek.scale.set(1, 0.7, 0.5); cheek.position.set(sx * 2.1, Y(1.68), 0.19); upper.add(cheek);
  }
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), white); beard.scale.set(1.02, 1.3, 0.72); beard.position.set(0, Y(1.5), 0.16); upper.add(beard);
  for (const sx of [-0.09, 0.09]) { const mo = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), white); mo.scale.set(1.35, 0.6, 0.7); mo.position.set(sx, Y(1.61), 0.26); upper.add(mo); }
  // 모자 묶음(끄덕임 애니메이션용 피벗: 목덜미 기준)
  const hatGrp = new THREE.Group(); hatGrp.position.set(0, Y(1.8), -0.02); upper.add(hatGrp);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 14), red); hat.position.set(0, 2.18 - 1.8, -0.04); hatGrp.add(hat);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.088, 8, 18), white); brim.position.set(0, 1.92 - 1.8, 0); brim.rotation.x = Math.PI / 2 - 0.12; hatGrp.add(brim);
  const hatStripe = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 14), white); hatStripe.position.set(0, 2.28 - 1.8, -0.13); hatStripe.rotation.x = Math.PI / 2 - 0.4; hatGrp.add(hatStripe);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white); pom.position.set(0, 2.5 - 1.8, -0.25); hatGrp.add(pom);
  const pomFluff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), white); pomFluff.position.set(0.05, 2.54 - 1.8, -0.21); hatGrp.add(pomFluff);
  g.userData = { body, upper, legs, arms, mitts, hatGrp };
  return g;
}
