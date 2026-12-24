// v3: 집 입장 컷신 (랜덤: 🧱 굴뚝 vs 🪟 창문) — 마을(집 밖)에서 카메라가 다가가 산타가 들어가는 장면
import * as THREE from 'three';
import { createSantaWalker } from './models.js';
import { glowTexture, puffTexture } from './util.js';

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = v => Math.max(0, Math.min(1, v));

export function createCutscene(village) {
  const scene = village.scene;
  const camera = village.camera;

  // 마을 풍경 속의 산타 배우 (집 크기에 맞게 1.15배)
  const actor = createSantaWalker();
  actor.scale.setScalar(1.15);
  actor.visible = false;
  scene.add(actor);

  // 도착 지점 하이라이트 (빛나는 굴뚝 / 눈 쌓인 창문)
  const glowTex = glowTexture('rgba(255,245,210,1)', 'rgba(255,205,110,0.55)');
  const destGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.9, depthWrite: false }));
  destGlow.visible = false; scene.add(destGlow);

  // 검댕·눈 먼지 퍼프 스프라이트 풀 (일반 블렌딩)
  const puffTex = puffTexture(64);
  const puffs = [];
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, color: '#c9c2b8' }));
    sp.visible = false; scene.add(sp);
    puffs.push({ sp, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size0: 1, size1: 2.4, op: 0.8 });
  }
  let puffIdx = 0;
  function spawnPuff(x, y, z, o = {}) {
    const p = puffs[puffIdx++ % puffs.length];
    p.sp.position.set(x, y, z);
    p.sp.material.color.set(o.color || '#c9c2b8');
    p.sp.material.opacity = o.opacity !== undefined ? o.opacity : 0.8;
    p.life = p.maxLife = o.life || 0.8;
    p.vx = o.vx || 0; p.vy = o.vy !== undefined ? o.vy : 0.8; p.vz = o.vz || 0;
    p.size0 = o.size0 || 0.8; p.size1 = o.size1 || 2.6; p.op = o.opacity !== undefined ? o.opacity : 0.8;
    p.sp.scale.setScalar(p.size0);
    p.sp.visible = true;
  }

  const S = {
    active: false, type: null, house: null, t: 0,
    startCam: new THREE.Vector3(), startLook: new THREE.Vector3(),
    endCam: new THREE.Vector3(), endLook: new THREE.Vector3(),
    anchor: new THREE.Vector3(), normal: new THREE.Vector3(),
    actorStart: new THREE.Vector3(), actorMid: new THREE.Vector3(), actorEnd: new THREE.Vector3(),
    events: {}, caption: '', villageDur: 1.5, fadeAt: 1.14, switchAt: 1.42, switched: false, faded: false
  };

  function start(house, type) {
    S.active = true; S.type = type; S.house = house; S.t = 0; S.switched = false; S.faded = false;
    S.events = {};
    S.startCam.copy(camera.position);
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    S.startLook.copy(camera.position).addScaledVector(dir, 12);

    const center = new THREE.Vector3(house.x, 0, house.z);
    if (type === 'chimney') {
      const anchor = house.chimney.clone();
      const outward = new THREE.Vector3(anchor.x - center.x, 0, anchor.z - center.z);
      if (outward.lengthSq() < 1e-4) outward.copy(house.windowNormal || new THREE.Vector3(0, 0, 1));
      outward.normalize();
      const perp = new THREE.Vector3(-outward.z, 0, outward.x);
      S.anchor.copy(anchor);
      S.normal.copy(outward);
      S.endCam.copy(anchor).addScaledVector(outward, 5.4).addScaledVector(perp, 2.4).add(new THREE.Vector3(0, 2.9, 0));
      S.endLook.copy(anchor).add(new THREE.Vector3(0, 0.7, 0));
      S.actorStart.set(anchor.x, anchor.y + 1.6, anchor.z);
      S.actorMid.set(anchor.x, anchor.y + 0.2, anchor.z);
      S.actorEnd.set(anchor.x, anchor.y - 2.2, anchor.z);
      S.caption = '🧱 굴뚝으로 쏙 들어가는 중!';
      S.villageDur = 1.48; S.fadeAt = 1.1; S.switchAt = 1.4;
      destGlow.position.set(anchor.x, anchor.y + 0.25, anchor.z);
      destGlow.scale.set(7.5, 7.5, 1);
      destGlow.material.color.set('#fff0c8');
    } else {
      const wp = house.window.clone();
      const n = house.windowNormal.clone(); n.y = 0; n.normalize();
      const perp = new THREE.Vector3(-n.z, 0, n.x);
      S.anchor.copy(wp);
      S.normal.copy(n);
      S.endCam.copy(wp).addScaledVector(n, 4.3).addScaledVector(perp, 1.3).add(new THREE.Vector3(0, 0.5, 0));
      S.endLook.copy(wp).add(new THREE.Vector3(0, 0.05, 0));
      S.actorStart.copy(wp).addScaledVector(n, 2.3).add(new THREE.Vector3(0, 0.3, 0));
      S.actorMid.copy(wp).addScaledVector(n, 0.55);
      S.actorEnd.copy(wp).addScaledVector(n, -1.1).add(new THREE.Vector3(0, -0.1, 0));
      S.caption = '🪟 창문으로 살금 들어가는 중!';
      S.villageDur = 1.56; S.fadeAt = 1.16; S.switchAt = 1.46;
      destGlow.position.set(wp.x + n.x * 0.25, wp.y, wp.z + n.z * 0.25);
      destGlow.scale.set(5.0, 5.0, 1);
      destGlow.material.color.set('#cfe3ff');
      // 창문 열림 초기화
      const wi = house.windowInfo;
      if (wi) { wi.glass.position.x = wi.baseX; wi.glass.scale.x = 1; wi.glass.position.z = 0; }
    }
    destGlow.visible = true;
    actor.visible = false;
    return S.caption;
  }

  function emit(ev) { // 이벤트는 한 번씩만
    if (S.events[ev]) return false;
    S.events[ev] = true;
    return true;
  }

  function update(dt, time) {
    if (!S.active) return;
    S.t += dt;
    const t = S.t;
    const k = clamp01(t / 0.66);
    const e = easeInOut(k);
    // 카메라: 현재 추격 시점 → 목적지(굴뚝/창문)로 매끄럽게 이동
    camera.position.lerpVectors(S.startCam, S.endCam, e);
    const look = S.startLook.clone().lerp(S.endLook, e);
    camera.lookAt(look);
    // 도착 후 살짝 더 다가가며 아래를 내려다봄
    if (t > 0.6) {
      const p = clamp01((t - 0.6) / 0.7);
      camera.position.addScaledVector(S.normal, -0.9 * p * dt * 2.2);
      look.y -= 0.25 * p;
      camera.lookAt(look);
    }
    destGlow.material.opacity = 0.65 + Math.sin(time * 12) * 0.25;
    const gs = 1 + Math.sin(time * 8) * 0.08; destGlow.scale.set((S.type === 'chimney' ? 7.5 : 5.0) * gs, (S.type === 'chimney' ? 7.5 : 5.0) * gs, 1);

    if (S.type === 'chimney') updateChimney(t, dt, time);
    else updateWindow(t, dt, time);

    // 퍼프 업데이트
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.sp.visible = false; continue; }
      const f = 1 - p.life / p.maxLife;
      p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
      p.vy *= (1 - dt * 0.8);
      const sc = p.size0 + (p.size1 - p.size0) * f;
      p.sp.scale.setScalar(sc);
      p.sp.material.opacity = p.op * Math.min(1, (1 - f) * 1.6) * Math.min(1, f * 6 + 0.25);
    }
  }

  function updateChimney(t, dt, time) {
    const A = S.anchor;
    // 산타 등장 → 굴뚝 속으로 쏙 미끄러져 내려감
    if (t >= 0.32) {
      actor.visible = true;
      const u = clamp01((t - 0.45) / 0.8); // 0.45 ~ 1.25s 하강
      const pos = new THREE.Vector3();
      if (t < 0.45) {
        pos.copy(S.actorStart).add(new THREE.Vector3(0, Math.sin((t - 0.32) * 12) * 0.15, 0));
        actor.scale.setScalar(1.15);
      } else {
        const ec = u * u;
        pos.lerpVectors(S.actorStart, S.actorEnd, ec);
        pos.y = S.actorStart.y + (S.actorEnd.y - S.actorStart.y) * ec;
        const sc = 1.15 * (1 - 0.55 * u);
        actor.scale.setScalar(sc);
        actor.rotation.y = (t - 0.45) * 11;
        actor.rotation.x = Math.sin(u * Math.PI) * 0.35;
        // 빛나는 마법 가루가 굴뚝 위로 쏟아짐
        if (Math.random() < 0.7) village.sparks.spawn(A.x + (Math.random() - 0.5) * 0.8, A.y + 0.3 + Math.random() * 0.5, A.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, Math.random() < 0.5 ? '#ffe066' : '#fff3b0', 1.2 + Math.random(), 0.9, -1.2, 0.5);
      }
      actor.position.copy(pos);
      if (t < 0.45) { actor.rotation.y = Math.atan2(-S.normal.x, -S.normal.z); actor.rotation.x = 0; }
    }
    // 굴뚝 속으로 사라질 때 검댕+눈 먼지 퍼프
    if (t > 0.62 && emit('puff1')) {
      for (let i = 0; i < 8; i++) spawnPuff(A.x + (Math.random() - 0.5) * 1.2, A.y + 0.4 + Math.random() * 0.7, A.z + (Math.random() - 0.5) * 1.2, { color: i % 3 === 0 ? '#f2f6ff' : '#b7ada0', opacity: 0.7, life: 1.0, vx: (Math.random() - 0.5) * 1.6, vy: 1.4 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 1.6, size0: 0.9, size1: 3.2 });
    }
    if (t >= 1.24) actor.visible = false;
  }

  function updateWindow(t, dt, time) {
    const A = S.anchor;
    const wi = S.house && S.house.windowInfo;
    // 창문이 살짝 열린다
    if (t >= 0.38 && wi) {
      const o = easeInOut(clamp01((t - 0.38) / 0.36));
      wi.glass.position.x = wi.baseX + 0.34 * o;
      wi.glass.scale.x = 1 - 0.55 * o;
      wi.glass.position.z = -0.08 * o;
    }
    // 눈송이 휘릭 (창문가에 눈이 휘익)
    if (t > 0.5 && emit('snow1')) {
      for (let i = 0; i < 26; i++) {
        const v = S.normal.clone();
        village.sparks.spawn(A.x + (Math.random() - 0.5) * 1.2, A.y + (Math.random() - 0.5) * 1.2, A.z + (Math.random() - 0.5) * 0.4,
          v.x * (2 + Math.random() * 3) + (Math.random() - 0.5) * 2.4, (Math.random() - 0.3) * 2.2, v.z * (2 + Math.random() * 3) + (Math.random() - 0.5) * 2.4,
          Math.random() < 0.5 ? '#ffffff' : '#cfe6ff', 1.1 + Math.random() * 1.2, 0.9, 2.2, 1.2);
      }
      for (let i = 0; i < 4; i++) spawnPuff(A.x + (Math.random() - 0.5) * 0.8, A.y + (Math.random() - 0.5) * 0.6, A.z + S.normal.z * 0.4, { color: '#eef4ff', opacity: 0.65, life: 0.8, vx: S.normal.x * 1.2, vy: 0.4, vz: S.normal.z * 1.2, size0: 0.6, size1: 2.2 });
    }
    // 산타가 창문으로 살금살금 기어 들어온다
    if (t >= 0.42) {
      actor.visible = true;
      const u = clamp01((t - 0.5) / 0.78); // 0.5 ~ 1.28s
      if (u <= 0) {
        actor.position.copy(S.actorStart);
        actor.scale.setScalar(1.0);
      } else {
        // 1단계: 창문 밖 → 창틀 (0~0.55), 2단계: 창틀 → 방 안 (0.55~1)
        const p1 = clamp01(u / 0.55), p2 = clamp01((u - 0.5) / 0.5);
        actor.position.lerpVectors(S.actorStart, S.actorMid, easeInOut(p1));
        if (p2 > 0) actor.position.lerp(S.actorEnd, easeInOut(p2));
        const crawl = Math.sin(u * Math.PI);
        actor.scale.setScalar(1.0 - 0.35 * u);
        actor.rotation.y = Math.atan2(-S.normal.x, -S.normal.z);
        actor.rotation.x = 0.95 * crawl + 0.25;
        // 엉금엉금 기어오는 팔다리
        const w2 = Math.sin(t * 16) * 0.45;
        const ud = actor.userData;
        if (ud.arms) { ud.arms[0].rotation.x = -1.1 + w2; ud.arms[1].rotation.x = -1.1 - w2; }
        if (ud.legs) { ud.legs[0].rotation.x = 0.4 + w2 * 0.6; ud.legs[1].rotation.x = 0.4 - w2 * 0.6; }
      }
      actor.position.y += Math.sin(t * 14) * 0.03 * (u > 0 ? 1 : 0);
      if (t > 0.9 && emit('snow2')) {
        for (let i = 0; i < 14; i++) village.sparks.spawn(A.x + (Math.random() - 0.5) * 1.0, A.y + (Math.random() - 0.5) * 1.0, A.z + S.normal.z * 0.3, (Math.random() - 0.5) * 2 + S.normal.x * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2 + S.normal.z * 2, '#ffffff', 1.0 + Math.random(), 0.8, 1.8, 0.8);
      }
    }
    if (t >= 1.3) actor.visible = false;
  }

  function reset() {
    S.active = false;
    actor.visible = false;
    destGlow.visible = false;
    for (const p of puffs) { p.life = 0; p.sp.visible = false; }
    if (S.house && S.house.windowInfo) {
      const wi = S.house.windowInfo;
      wi.glass.position.x = wi.baseX; wi.glass.scale.x = 1; wi.glass.position.z = 0;
    }
    const ud = actor.userData;
    if (ud.arms) { ud.arms[0].rotation.x = 0; ud.arms[1].rotation.x = 0; }
    if (ud.legs) { ud.legs[0].rotation.x = 0; ud.legs[1].rotation.x = 0; }
    actor.rotation.set(0, 0, 0);
  }

  return { state: S, start, update, reset, get active() { return S.active; } };
}
