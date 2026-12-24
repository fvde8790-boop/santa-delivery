// 🎅 산타의 크리스마스 배달 (Santa Delivery 3D) — 메인 게임 로직
import * as THREE from 'three';
import { createVillage, createWorkshop, HOUSE_DEFS } from './world.js';
import { createGiftBox, createSleigh, SparkPool } from './models.js';
import { SantaAudio } from './audio.js';
import { clamp, lerp, angleDiff, easeOutBack, easeOutCubic, mulberry32 } from './util.js';

// ---------------------------------------------------------------------------
// 상수
// ---------------------------------------------------------------------------
const HOUSE_COUNT = HOUSE_DEFS.length;   // 12채
const ORDER_COUNT = HOUSE_COUNT;         // 주문(포장할 선물) 수
const MAX_DELIVERY_TIME = 180;           // 배달 제한 시간(초)
const TARGET_RADIUS = 10;                // 집 위 투하 반경
const TARGET_MIN_Y = 9.5;                // 최소 고도
const ARENA_RADIUS = 120;
const BOX_COLORS = [
  { name: '빨간', hex: '#e63946' },
  { name: '초록', hex: '#2aa876' },
  { name: '파란', hex: '#3a86ff' },
  { name: '보라', hex: '#9b5de5' },
  { name: '주황', hex: '#ff8c1a' }
];
const RIBBON_COLORS = [
  { name: '금색', hex: '#ffd166' },
  { name: '하양', hex: '#f5f7ff' },
  { name: '하늘', hex: '#5ad1ff' },
  { name: '분홍', hex: '#ff5fa2' }
];

const $ = (id) => document.getElementById(id);
const els = {
  loading: $('loading'), muteBtn: $('muteBtn'),
  screenTitle: $('screen-title'), screenClear: $('screen-clear'), screenLb: $('screen-lb'),
  nickTitle: $('nickTitle'), btnStart: $('btnStart'), btnLbTitle: $('btnLbTitle'), titleBest: $('titleBest'),
  hudPrep: $('hud-prep'), prepTimer: $('prepTimer'), prepScore: $('prepScore'), prepCombo: $('prepCombo'),
  prepBar: $('prepBar'), prepCount: $('prepCount'), orderCard: $('orderCard'), ocHouse: $('ocHouse'),
  ocBoxSwatch: $('ocBoxSwatch'), ocBoxName: $('ocBoxName'), ocRibSwatch: $('ocRibSwatch'), ocRibName: $('ocRibName'),
  comboFloat: $('comboFloat'), toast: $('toast'),
  hudDel: $('hud-delivery'), delScore: $('delScore'), delHouses: $('delHouses'), delCombo: $('delCombo'), delTimer: $('delTimer'),
  compassTrack: $('compassTrack'), targetGuide: $('targetGuide'), aimPrompt: $('aimPrompt'), delFloat: $('delFloat'),
  delToast: $('delToast'), radar: $('radar'), boostBar: $('boostBar'), touchControls: $('touchControls'),
  boostBtn: $('boostBtn'), dropBtn: $('dropBtn'), boostHint: $('boostHint'),
  banner: $('banner'), bannerTitle: $('bannerTitle'), bannerSub: $('bannerSub'), fade: $('fade'),
  rcTitle: $('rcTitle'), rcSub: $('rcSub'), rcTotal: $('rcTotal'), rcPrep: $('rcPrep'), rcDeliv: $('rcDeliv'),
  rcCombo: $('rcCombo'), rcTime: $('rcTime'), rcPrepTime: $('rcPrepTime'), rcDelivTime: $('rcDelivTime'),
  rcAcc: $('rcAcc'), rcMaxCombo: $('rcMaxCombo'), nickClear: $('nickClear'), autoReg: $('autoReg'),
  rcStatus: $('rcStatus'), btnRegister: $('btnRegister'), btnLbClear: $('btnLbClear'), btnReplay: $('btnReplay'),
  lbList: $('lbList'), lbEmpty: $('lbEmpty'), lbFoot: $('lbFoot'), btnLbClose: $('btnLbClose')
};

// ---------------------------------------------------------------------------
// 로컬 저장
// ---------------------------------------------------------------------------
const store = {
  get(k, d = '') { try { const v = localStorage.getItem('santa_' + k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('santa_' + k, String(v)); } catch (e) {} }
};
function cleanNick(s) {
  let n = String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  const chars = Array.from(n);
  if (chars.length > 16) n = chars.slice(0, 16).join('').trim();
  return n;
}

// ---------------------------------------------------------------------------
// 렌더러 & 무대
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
$('app').appendChild(renderer.domElement);
const canvas = renderer.domElement;

const village = createVillage();
const workshop = createWorkshop();
const prepSparks = new SparkPool(workshop.scene, 800);
const audio = new SantaAudio();

// 배달용 썰매 (마을 무대에 배치)
const deliverySleigh = createSleigh(1.25);
deliverySleigh.rotation.order = 'YXZ';
deliverySleigh.visible = false;
village.scene.add(deliverySleigh);
const STACK_SLOTS = workshop.slotLocal;

// 타이틀의 배회 썰매
village.titleSleigh.rotation.order = 'YXZ';
village.titleSleigh.visible = true;

// ---------------------------------------------------------------------------
// 게임 상태
// ---------------------------------------------------------------------------
const G = {
  state: 'title',             // title | prep | departing | delivery | clear | timeup
  nick: cleanNick(store.get('nick', '')),
  autoReg: store.get('autoreg', '1') !== '0',
  registered: false, submitting: false, registeredRank: null,
  hoverIdx: -1,
  prep: null,
  del: null,
  depart: null,
  result: null,
  lbOpen: false
};

function newPrepState() {
  return {
    orders: makeOrders(), round: 0, score: 0, combo: 0, maxCombo: 0,
    correct: 0, wrongs: 0, startTime: 0, roundStart: 0, locked: false,
    boxes: [], flying: [], stackGifts: [], slotWorld: [],
    wrongTimes: [0, 0, 0], prepTime: 0, accuracy: 1, accBonus: 0
  };
}
function newDelState() {
  return {
    pos: new THREE.Vector3(0, 22, 0), yaw: 0, speed: 26, boost: 100, boostMax: 100,
    timeLeft: MAX_DELIVERY_TIME, elapsed: 0, score: 0, combo: 0, maxCombo: 0,
    delivered: 0, drops: [], stack: [], dropCooldown: 0, roll: 0,
    finished: false, trailAcc: 0, emberAcc: 0, fwTimer: 0, boundToastT: -9,
    compassT: 0, radarT: 0, boosting: false, boostSfxT: -9
  };
}
G.prep = newPrepState();
G.del = newDelState();

// 주문(선물) 만들기: 정답 1개 + 한 가지 속성만 다른 오답 2개
function makeOrders() {
  const orders = [];
  let prevKey = '';
  for (let i = 0; i < ORDER_COUNT; i++) {
    let b, r, key;
    do {
      b = Math.floor(Math.random() * BOX_COLORS.length);
      r = Math.floor(Math.random() * RIBBON_COLORS.length);
      key = b + '-' + r;
    } while (key === prevKey);
    prevKey = key;
    const otherB = (b + 1 + Math.floor(Math.random() * (BOX_COLORS.length - 1))) % BOX_COLORS.length;
    const otherR = (r + 1 + Math.floor(Math.random() * (RIBBON_COLORS.length - 1))) % RIBBON_COLORS.length;
    const combos = [
      { b, r, correct: true },
      { b: otherB, r, correct: false },
      { b, r: otherR, correct: false }
    ];
    for (let k = combos.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [combos[k], combos[j]] = [combos[j], combos[k]];
    }
    orders.push({ house: i, box: b, ribbon: r, combos });
  }
  return orders;
}

// ---------------------------------------------------------------------------
// 공통 UI 헬퍼
// ---------------------------------------------------------------------------
let bannerTimer = null;
function showBanner(title, sub, ms = 1800) {
  els.bannerTitle.textContent = title;
  els.bannerSub.textContent = sub || '';
  els.banner.classList.remove('hidden');
  els.banner.style.animation = 'none'; void els.banner.offsetWidth; els.banner.style.animation = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => els.banner.classList.add('hidden'), ms);
}
function hideBanner() { clearTimeout(bannerTimer); els.banner.classList.add('hidden'); }
function showToast(el, msg, info = false, ms = 1700) {
  el.textContent = msg;
  el.classList.toggle('info', !!info);
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), ms);
}
function showFloat(el, text, kind = 'good', ms = 950) {
  el.textContent = text;
  el.classList.remove('show', 'good', 'bad');
  void el.offsetWidth;
  el.classList.add('show', kind);
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), ms);
}
function showScreen(which) { // 'title' | 'clear' | null
  els.screenTitle.classList.toggle('hidden', which !== 'title');
  els.screenClear.classList.toggle('hidden', which !== 'clear');
}
function syncMuteBtn() { els.muteBtn.textContent = audio.muted ? '🔇' : '🔊'; }
function setStatus(msg, kind = '') { els.rcStatus.textContent = msg || ''; els.rcStatus.className = 'rc-status ' + kind; }

// ---------------------------------------------------------------------------
// 타이틀
// ---------------------------------------------------------------------------
function initTitleUi() {
  els.nickTitle.value = G.nick;
  els.nickClear.value = G.nick;
  els.autoReg.checked = G.autoReg;
  audio.muted = store.get('mute', '0') === '1';
  audio.setMuted(audio.muted);
  syncMuteBtn();
  refreshTitleBest();
}
async function refreshTitleBest() {
  let txt = '';
  const best = Number(store.get('best', '0')) || 0;
  try {
    const res = await fetch('/api/leaderboard?limit=1', { cache: 'no-store' });
    const j = await res.json();
    if (j && j.ok && j.entries && j.entries.length) {
      const t = j.entries[0];
      txt = `🏆 1위 ${t.nickname} · ${t.score.toLocaleString('ko-KR')}점 (${j.total}명 참가)`;
    } else {
      txt = '🎅 아직 기록이 없어요 — 첫 번째 산타가 되어 보세요!';
    }
  } catch (e) {
    txt = G.nick ? `🎅 ${G.nick}님, 메리 크리스마스!` : '🎅 메리 크리스마스!';
  }
  if (best > 0) txt += `  ·  내 최고 ${best.toLocaleString('ko-KR')}점`;
  els.titleBest.textContent = txt;
}
function toggleMute() {
  audio.init();
  audio.setMuted(!audio.muted);
  store.set('mute', audio.muted ? '1' : '0');
  syncMuteBtn();
  if (!audio.muted) audio.sfx('click');
}

// ---------------------------------------------------------------------------
// 1단계: 선물 포장
// ---------------------------------------------------------------------------
function startGame() {
  audio.init();
  audio.resume();
  audio.sfx('start');
  G.nick = cleanNick(els.nickTitle.value) || G.nick;
  store.set('nick', G.nick);
  G.registered = false; G.registeredRank = null;
  closeLb();
  showScreen(null);
  hideBanner();
  startPrep();
}

function startPrep() {
  G.state = 'prep';
  G.prep = newPrepState();
  const P = G.prep;

  // 작업실 썰매 원위치 & 이전 적재/상자 정리
  const SH = workshop.SLEIGH_HOME;
  workshop.sleigh.position.set(SH.x, SH.y, SH.z);
  workshop.sleigh.rotation.set(0, SH.ry, 0);
  workshop.sleigh.visible = true;
  for (const sg of G._oldStack || []) { if (sg && sg.parent) sg.parent.remove(sg); }
  G._oldStack = [];
  for (const b of G._oldBoxes || []) { if (b && b.parent) disposeBox(b); }
  G._oldBoxes = [];
  prepSparks.clear();
  workshop.sleigh.updateMatrixWorld(true);
  P.slotWorld = STACK_SLOTS.map(v => workshop.stackAnchor.localToWorld(v.clone()));

  // HUD
  els.hudPrep.classList.remove('hidden');
  els.hudDel.classList.add('hidden');
  els.delToast.classList.remove('show');
  els.prepScore.textContent = '0'; els.prepCombo.textContent = '0'; els.prepTimer.textContent = '0.0';
  els.prepCount.textContent = `0 / ${ORDER_COUNT}`; els.prepBar.style.width = '0%';
  audio.setMusic('prep');

  onResize();
  showBanner('🎁 선물 포장 시작!', '주문과 똑같은 상자를 클릭·탭!', 1500);
  spawnPrepRound();
}

function disposeBox(box) {
  if (box.parent) box.parent.remove(box);
  box.traverse(o => { if (o.isMesh) { if (o.geometry) o.geometry.dispose(); if (o.material) { [].concat(o.material).forEach(m => m.dispose()); } } });
}

function spawnPrepRound() {
  const P = G.prep;
  for (const b of P.boxes) if (b && b.parent && !b.userData.dead) disposeBox(b);
  P.boxes = [];
  const order = P.orders[P.round];
  updateOrderCard(order);

  const homes = workshop.getBoxHomes();
  const now = performance.now();
  order.combos.forEach((combo, idx) => {
    const box = createGiftBox(BOX_COLORS[combo.b].hex, RIBBON_COLORS[combo.r].hex, 1.3);
    box.position.copy(homes[idx]);
    box.userData.correct = combo.correct;
    box.userData.boxIdx = combo.b;
    box.userData.ribIdx = combo.r;
    box.userData.home = homes[idx].clone();
    box.userData.born = now;
    box.userData.dead = false;
    box.userData.shakeUntil = 0;
    box.scale.setScalar(0.01);
    workshop.scene.add(box);
    P.boxes.push(box);
  });
  P.roundStart = now;
  P.locked = false;
  els.prepCount.textContent = `${P.round} / ${ORDER_COUNT}`;
  els.prepBar.style.width = `${(P.round / ORDER_COUNT) * 100}%`;
  G._oldBoxes = P.boxes;
}

function updateOrderCard(order) {
  els.ocHouse.textContent = `${order.house + 1}번 집 · ${HOUSE_DEFS[order.house].name}`;
  els.ocBoxSwatch.style.background = BOX_COLORS[order.box].hex;
  els.ocBoxName.textContent = BOX_COLORS[order.box].name;
  els.ocRibSwatch.style.background = RIBBON_COLORS[order.ribbon].hex;
  els.ocRibName.textContent = RIBBON_COLORS[order.ribbon].name;
  els.orderCard.classList.remove('swap'); void els.orderCard.offsetWidth; els.orderCard.classList.add('swap');
}

function selectBox(idx) {
  const P = G.prep;
  if (G.state !== 'prep' || P.locked) return;
  const box = P.boxes[idx];
  if (!box || box.userData.dead) return;
  const now = performance.now();
  if (now < P.wrongTimes[idx]) return;

  if (box.userData.correct) {
    P.locked = true;
    const rt = (now - P.roundStart) / 1000;
    const speedBonus = rt <= 1.25 ? 50 : rt <= 2.3 ? 35 : rt <= 3.6 ? 20 : 10;
    P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo);
    const comboBonus = Math.min(100, (P.combo - 1) * 15);
    const gain = 100 + speedBonus + comboBonus;
    P.score += gain; P.correct++;
    const slotIdx = P.correct - 1;
    box.userData.dead = true;
    box.userData.fly = {
      t: 0, dur: 0.56,
      from: box.position.clone(),
      to: P.slotWorld[slotIdx].clone(),
      slotIdx,
      boxIdx: box.userData.boxIdx, ribIdx: box.userData.ribIdx
    };
    P.flying.push(box);
    boardGiftBox(slotIdx, box.userData.boxIdx, box.userData.ribIdx);
    audio.sfx('wrap');
    setTimeout(() => { if (G.state === 'prep' || G.state === 'departing') audio.sfx('ribbon'); }, 130);
    audio.sfx('combo', { combo: P.combo });
    showFloat(els.comboFloat, `+${gain}${P.combo >= 2 ? `  🔥 콤보 x${P.combo}` : ''}`, 'good');
    if (P.combo >= 3) setTimeout(() => audio.sfx('combo', { combo: P.combo + 2 }), 120);
  } else {
    P.wrongs++; P.combo = 0; P.score = Math.max(0, P.score - 20);
    P.wrongTimes[idx] = now + 600;
    box.userData.shakeUntil = now + 430;
    audio.sfx('wrong');
    showFloat(els.comboFloat, '-20  앗, 다른 선물!', 'bad');
    showToast(els.toast, '주문과 달라요! 상자 색과 리본 색을 다시 확인해요', false, 1300);
  }
  els.prepScore.textContent = P.score.toLocaleString('ko-KR');
  els.prepCombo.textContent = P.combo;
}

function boardGiftBox(slotIdx, boxIdx, ribIdx) {
  const P = G.prep;
  const mesh = createGiftBox(BOX_COLORS[boxIdx].hex, RIBBON_COLORS[ribIdx].hex, 0.46);
  mesh.position.copy(STACK_SLOTS[slotIdx]);
  mesh.rotation.y = ((slotIdx % 3) - 1) * 0.16;
  mesh.scale.setScalar(0.01);
  mesh.visible = false;
  workshop.stackAnchor.add(mesh);
  P.stackGifts.push({ mesh, popT: -1, arrived: false });
  G._oldStack = (G._oldStack || []).concat([mesh]);
  return mesh;
}

function finishPrep() {
  const P = G.prep;
  P.prepTime = Math.max(0, (performance.now() - P.startTime) / 1000);
  P.accuracy = P.correct / Math.max(1, P.correct + P.wrongs);
  P.accBonus = P.accuracy >= 0.92 ? 50 : P.accuracy >= 0.8 ? 25 : 0;
  G.del = newDelState();
  G.del.boostMax = 100 + P.accBonus;
  G.del.boost = G.del.boostMax;
  G.state = 'departing';
  audio.setMusic('off');
  audio.sfx('depart');
  els.hudPrep.classList.add('hidden');
  els.comboFloat.classList.remove('show');
  showBanner('🚀 썰매 출발!', `선물 ${P.correct}개 포장 완료 · 정확도 ${Math.round(P.accuracy * 100)}% · 부스터 +${P.accBonus}`, 1700);
  G.depart = {
    t: 0, dur: 1.8,
    baseX: workshop.sleigh.position.x, baseY: workshop.sleigh.position.y, baseZ: workshop.sleigh.position.z,
    baseRotY: workshop.sleigh.rotation.y
  };
}

function updatePrep(dt, t, now) {
  const P = G.prep;
  if (P.startTime === 0) P.startTime = now;
  const elapsed = (now - P.startTime) / 1000;
  els.prepTimer.textContent = elapsed.toFixed(1);

  // 상자들
  for (let i = 0; i < P.boxes.length; i++) {
    const box = P.boxes[i];
    if (!box) continue;
    const u = box.userData;
    if (u.dead && !u.fly) continue;
    if (u.fly && u.fly.t < u.fly.dur + 1) {
      const F = u.fly;
      F.t += dt;
      const dur = F.dur;
      const tt = Math.min(1, F.t / dur);
      const e = tt * tt * (3 - 2 * tt);
      const mid = F.mid || (F.mid = new THREE.Vector3().addVectors(F.from, F.to).multiplyScalar(0.5).add(new THREE.Vector3(0, 2.4, 0)));
      const a = (1 - tt) * (1 - tt), b = 2 * (1 - tt) * tt, c = tt * tt;
      box.position.set(F.from.x * a + mid.x * b + F.to.x * c, F.from.y * a + mid.y * b + F.to.y * c, F.from.z * a + mid.z * b + F.to.z * c);
      box.rotation.y += dt * 6;
      box.rotation.x += dt * 2.5;
      box.scale.setScalar(lerp(1, 0.42, e));
      if (Math.random() < 0.7) prepSparks.spawn(box.position.x, box.position.y + 0.3, box.position.z, (Math.random() - 0.5) * 1.5, 0.6 + Math.random(), (Math.random() - 0.5) * 1.5, Math.random() < 0.5 ? '#ffd166' : '#fff3b0', 0.8, 0.55, -0.3, 1.2);
      if (tt >= 1 && !F.done) {
        F.done = true;
        const sg = P.stackGifts[F.slotIdx];
        if (sg) { sg.mesh.visible = true; sg.arrived = true; sg.popT = 0; }
        prepSparks.burst(F.to.x, F.to.y + 0.4, F.to.z, { count: 16, colors: ['#ffd166', '#fff3b0', '#ff9f1c'], speed: 2.2, up: 1.2, size: 0.7, life: 0.55, gravity: 3 });
        disposeBox(box);
        P.flying = P.flying.filter(b => b !== box);
        P.boxes[i] = null;
        P.locked = false;
        P.round++;
        if (P.round >= ORDER_COUNT) {
          P.boxes = P.boxes.filter(Boolean);
          finishPrep();
          return;
        } else spawnPrepRound();
        return; // 새 라운드 시작
      }
      continue;
    }
    if (u.dead) continue;
    // 등장 팝
    const age = (now - u.born) / 1000;
    const pop = Math.min(1, age / 0.26);
    const hover = (G.hoverIdx === i && !P.locked && now >= P.wrongTimes[i]) ? 1.07 : 1;
    const wrongLock = now < P.wrongTimes[i];
    const s = easeOutBack(pop) * hover * (wrongLock ? 0.9 : 1) * (P.locked ? 0.96 : 1);
    box.scale.setScalar(Math.max(0.01, s));
    const home = u.home;
    if (now < u.shakeUntil) box.position.x = home.x + Math.sin(now * 0.055) * 0.13;
    else box.position.x = home.x;
    box.position.y = home.y + (wrongLock ? 0 : Math.sin(t * 2 + i * 2.1) * 0.025);
    box.rotation.y = Math.sin(t * 1.5 + i * 2.2) * 0.07;
    box.rotation.z = wrongLock ? Math.sin(now * 0.05) * 0.08 : 0;
    // 최근 틀린 상자는 살짝 어둡게
    const dim = wrongLock ? 0.45 : 1;
    u.mBox.emissiveIntensity = 0.06 * dim; u.mBox.opacity = 1; u.mRib.emissiveIntensity = 0.22 * dim + (hover > 1 ? 0.25 : 0);
  }
  // 적재된 선물 팝
  for (const sg of P.stackGifts) {
    if (sg.popT < 0) continue;
    if (sg.popT < 1) { sg.popT = Math.min(1, sg.popT + dt * 4.2); const s = Math.max(0.01, 1 + Math.sin(sg.popT * Math.PI) * 0.2); sg.mesh.scale.setScalar(easeOutCubic(sg.popT)); }
  }
  prepSparks.update(dt);
}

function updateDeparting(dt, t) {
  const Dp = G.depart;
  Dp.t += dt;
  const u = Math.min(1, Dp.t / Dp.dur);
  const e = u * u;
  const sl = workshop.sleigh;
  sl.position.y = Dp.baseY + e * 9.5 + Math.sin(t * 2.8) * 0.06;
  sl.position.z = Dp.baseZ + e * 4.5;
  sl.position.x = Dp.baseX - e * 1.6;
  sl.rotation.x = -e * 0.32;
  sl.rotation.z = Math.sin(t * 3) * 0.05 * u;
  const wp = sl.getWorldPosition(new THREE.Vector3());
  if (Math.random() < 0.9) prepSparks.spawn(wp.x + (Math.random() - 0.5) * 2.4, wp.y + 0.4 + (Math.random() - 0.5) * 1.6, wp.z + (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.5, -1 - Math.random() * 2, 1 + Math.random() * 2.5, Math.random() < 0.5 ? '#ffd166' : '#fff3b0', 1.15, 0.85, -0.5, 0.8);
  prepSparks.update(dt);
  if (u >= 1) enterDelivery();
}

// ---------------------------------------------------------------------------
// 2단계: 3D 썰매 비행 & 선물 배달
// ---------------------------------------------------------------------------
function enterDelivery() {
  G.state = 'delivery';
  audio.setMusic('delivery');
  village.setMode('chase');
  village.reset();
  village.titleSleigh.visible = false;
  deliverySleigh.visible = true;
  const D = G.del;
  D.pos.set(0, 22, 0); D.yaw = 0; D.speed = 26; D.boost = D.boostMax;
  D.timeLeft = MAX_DELIVERY_TIME; D.elapsed = 0; D.score = 0; D.combo = 0; D.maxCombo = 0;
  D.delivered = 0; D.drops = []; D.dropCooldown = 0; D.roll = 0; D.finished = false;
  D.boosting = false; D.fwTimer = 0; D.trailAcc = 0; D.emberAcc = 0; D.boundToastT = -9;
  // 썰매 위 선물 12개 적재
  clearDeliveryStack();
  for (let i = 0; i < ORDER_COUNT; i++) {
    const o = G.prep.orders[i] || { box: 0, ribbon: 0 };
    const mesh = createGiftBox(BOX_COLORS[o.box].hex, RIBBON_COLORS[o.ribbon].hex, 0.46);
    mesh.position.copy(STACK_SLOTS[i]);
    mesh.rotation.y = ((i % 3) - 1) * 0.16;
    deliverySleigh.userData.stackAnchor.add(mesh);
    D.stack.push(mesh);
  }
  updateSleighTransform(0, 0);
  const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
  village.snapChase(D.pos, fwd);
  village.camera.fov = 58; village.camera.updateProjectionMatrix();

  els.hudDel.classList.remove('hidden');
  els.hudPrep.classList.add('hidden');
  els.aimPrompt.classList.add('hidden');
  els.dropBtn.classList.remove('ready');
  els.delScore.textContent = '0'; els.delCombo.textContent = '0'; els.delHouses.textContent = `0/${HOUSE_COUNT}`;
  els.delTimer.textContent = '3:00'; els.delTimer.parentElement.classList.remove('low');
  els.boostBar.style.width = '100%';
  updateTouchVisibility();
  updateHudDelivery(true);
  showBanner('🎁 선물을 배달하자!', '빛기둥이 있는 집 위에서 Space / 🎁 투하!', 2000);
}
function clearDeliveryStack() {
  const D = G.del;
  for (const m of D.stack) { if (m.parent) m.parent.remove(m); }
  D.stack = [];
}

function updateSleighTransform(dt, t) {
  const D = G.del;
  deliverySleigh.position.set(D.pos.x, D.pos.y + Math.sin(t * 2.4) * 0.16, D.pos.z);
  deliverySleigh.rotation.y = D.yaw;
  deliverySleigh.rotation.x = D.pitch || 0;
  deliverySleigh.rotation.z = D.roll;
  // 루돌프 다리 달리기 & 코 반짝임
  const legs = deliverySleigh.userData.legs;
  const sp = 0.55 + D.speed * 0.011;
  for (let i = 0; i < legs.length; i++) legs[i].rotation.x = legs[i].userData.baseRot + Math.sin(t * 9 * sp + i * 1.6) * 0.5;
  const u = deliverySleigh.userData;
  if (u.noseGlow) u.noseGlow.material.opacity = 0.7 + Math.sin(t * 6) * 0.22;
  if (u.noseLight) u.noseLight.intensity = 4.5 + Math.sin(t * 6) * 1.1;
}

function nearestPending() {
  const D = G.del;
  let nearest = null, nd = Infinity, inRange = false;
  for (const h of village.houses) {
    if (h.done) continue;
    const d = Math.hypot(D.pos.x - h.chimney.x, D.pos.z - h.chimney.z);
    if (d < nd) { nd = d; nearest = h; }
  }
  if (nearest && nd <= TARGET_RADIUS && D.pos.y >= TARGET_MIN_Y) inRange = true;
  return { nearest, nd, inRange };
}

function dropGift() {
  const D = G.del;
  if (G.state !== 'delivery' || D.dropCooldown > 0 || D.finished) return;
  D.dropCooldown = 0.3;
  const { nearest, nd, inRange } = nearestPending();
  const o = G.prep.orders[Math.min(D.delivered, ORDER_COUNT - 1)] || { box: 0, ribbon: 0 };
  const box = createGiftBox(BOX_COLORS[o.box].hex, RIBBON_COLORS[o.ribbon].hex, 0.85);
  box.position.set(D.pos.x, D.pos.y - 1.3, D.pos.z);
  village.scene.add(box);
  if (inRange && nearest) {
    const to = new THREE.Vector3(nearest.chimney.x, nearest.chimney.y + 0.15, nearest.chimney.z);
    const dist = nd;
    const T = clamp(0.42 + dist * 0.03, 0.42, 0.82);
    D.drops.push({ box, t: 0, T, from: box.position.clone(), to, house: nearest.index, perfect: nd <= 3.8, arc: 2.4 + dist * 0.1, spin: 5.5 });
    audio.sfx('whoosh');
    const sg = D.stack.filter(m => m.visible).pop();
    if (sg) sg.visible = false;
  } else {
    const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
    const to = new THREE.Vector3(D.pos.x + fwd.x * 8, 0.5, D.pos.z + fwd.z * 8);
    D.drops.push({ box, t: 0, T: 0.9, from: box.position.clone(), to, house: -1, perfect: false, arc: 1.0, spin: 6 });
    D.combo = 0;
    audio.sfx('miss');
    showToast(els.delToast, '빗나갔어요! 빛기둥이 있는 집 위에서 눌러야 해요', false, 1400);
    els.delCombo.textContent = '0';
  }
}

function landGift(g) {
  const D = G.del;
  const h = village.houses[g.house];
  if (!h || h.done) return;
  D.combo++; D.maxCombo = Math.max(D.maxCombo, D.combo);
  const comboBonus = Math.min(10, D.combo - 1) * 25;
  const gain = 200 + comboBonus + (g.perfect ? 50 : 0);
  D.score += gain; D.delivered++;
  village.markDone(g.house);
  const ch = h.chimney;
  village.sparks.burst(ch.x, ch.y + 0.4, ch.z, { count: 46, colors: ['#ffd166', '#ff595e', '#8ac926', '#4cc9f0', '#ffffff'], speed: 9, up: 3.5, size: 1.3, life: 1.05, gravity: 7 });
  village.sparks.burst(ch.x, ch.y + 0.2, ch.z, { count: 16, colors: ['#ffffff', '#ffe9b0'], speed: 3.5, up: 6, size: 1.0, life: 1.4, gravity: 1.5 });
  audio.sfx('land');
  setTimeout(() => { if (G.state === 'delivery' || G.state === 'clear') audio.sfx('combo', { combo: D.combo }); }, 160);
  showFloat(els.delFloat, `+${gain}${g.perfect ? ' ✨퍼펙트!' : ''}${D.combo >= 2 ? ` 🔥 x${D.combo}` : ''}`, 'good');
  els.delScore.textContent = D.score.toLocaleString('ko-KR');
  els.delCombo.textContent = D.combo;
  els.delHouses.textContent = `${D.delivered}/${HOUSE_COUNT}`;
  if (D.delivered >= HOUSE_COUNT) finishDelivery();
}

function finishDelivery() {
  const D = G.del;
  if (D.finished) return;
  D.finished = true;
  G.state = 'clear';
  const P = G.prep;
  const timeBonus = Math.round(Math.max(0, D.timeLeft) * 4);
  const comboBonus = D.maxCombo * 15;
  const total = P.score + D.score + comboBonus + timeBonus;
  G.result = {
    kind: 'clear', total, prepScore: P.score, deliveryScore: D.score, comboBonus, timeBonus,
    prepTime: P.prepTime, deliveryTime: Math.max(0, MAX_DELIVERY_TIME - D.timeLeft),
    accuracy: P.accuracy, maxCombo: Math.max(P.maxCombo, D.maxCombo), houses: HOUSE_COUNT
  };
  audio.setMusic('off');
  audio.sfx('fanfare');
  D.fwTimer = 0.15;
  els.aimPrompt.classList.add('hidden');
  els.dropBtn.classList.remove('ready');
  hideBanner();
  const best = Number(store.get('best', '0')) || 0;
  if (total > best) store.set('best', total);
  setTimeout(() => { if (G.state === 'clear') showResult('clear'); }, 1150);
}

function timeUp() {
  const D = G.del;
  if (D.finished) return;
  D.finished = true;
  D.timeLeft = 0;
  G.state = 'timeup';
  const P = G.prep;
  const total = P.score + D.score;
  G.result = {
    kind: 'timeup', total, prepScore: P.score, deliveryScore: D.score, comboBonus: 0, timeBonus: 0,
    prepTime: P.prepTime, deliveryTime: MAX_DELIVERY_TIME,
    accuracy: P.accuracy, maxCombo: Math.max(P.maxCombo, D.maxCombo), houses: HOUSE_COUNT
  };
  audio.setMusic('off');
  audio.sfx('wrong');
  els.aimPrompt.classList.add('hidden');
  showResult('timeup');
}

function updateDelivery(dt, t) {
  const D = G.del;
  const control = G.state === 'delivery' && !D.finished;
  const left = control && (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left);
  const right = control && (keys.has('KeyD') || keys.has('ArrowRight') || touch.right);
  const up = control && (keys.has('KeyQ') || keys.has('ArrowUp') || touch.up);
  const down = control && (keys.has('KeyE') || keys.has('ArrowDown') || touch.down);
  const accel = control && keys.has('KeyW');
  const brake = control && keys.has('KeyS');
  const wantBoost = control && (keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.boost) && D.boost > 0.5;

  const turn = (right ? 1 : 0) - (left ? 1 : 0);
  const climb = (up ? 1 : 0) - (down ? 1 : 0);

  if (wantBoost && !D.boosting) audio.sfx('boost');
  D.boosting = wantBoost;
  if (wantBoost) D.boost = Math.max(0, D.boost - 34 * dt);
  else D.boost = Math.min(D.boostMax, D.boost + 5.5 * dt);
  els.boostBar.style.width = `${clamp(D.boost / D.boostMax, 0, 1) * 100}%`;

  if (control) {
    D.yaw -= turn * (wantBoost ? 1.35 : 1.78) * dt;
    let targetSpeed = 25 + (accel ? 9 : 0) - (brake ? 10 : 0) + (wantBoost ? 15 : 0);
    targetSpeed = Math.max(13, targetSpeed);
    D.speed += (targetSpeed - D.speed) * Math.min(1, dt * 2.4);
    D.pos.y = clamp(D.pos.y + climb * 13 * dt, 8, 38);
    D.elapsed += dt;
    D.timeLeft -= dt;
    D.dropCooldown = Math.max(0, D.dropCooldown - dt);
    els.delTimer.textContent = fmtCountdown(D.timeLeft);
    els.delTimer.parentElement.classList.toggle('low', D.timeLeft <= 20);
    if (D.timeLeft <= 0) { timeUp(); }
  } else {
    // 클리어/시간초과: 천천히 감속하며 하늘을 유유히 선회
    D.speed += (0 - D.speed) * Math.min(1, dt * 1.8);
    D.yaw += 0.16 * dt;
    D.pos.y = Math.min(36, D.pos.y + 1.2 * dt);
  }

  D.roll += ((turn * 0.36) - D.roll) * Math.min(1, dt * 5);
  D.pitch = -climb * 0.16 + Math.sin(t * 2.2) * 0.012;
  const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
  D.pos.addScaledVector(fwd, D.speed * dt);
  const rr = Math.hypot(D.pos.x, D.pos.z);
  if (rr > ARENA_RADIUS) {
    const k = ARENA_RADIUS / rr; D.pos.x *= k; D.pos.z *= k;
    if (control && t - D.boundToastT > 3.5) { D.boundToastT = t; showToast(els.delToast, '마을 밖이에요! 안쪽으로 돌아가요 🎄', true, 1500); }
  }

  updateSleighTransform(dt, t);

  // 마법 가루 트레일
  if (D.speed > 2) {
    D.trailAcc += dt;
    const anchor = deliverySleigh.userData.trailAnchor;
    const wp = anchor.getWorldPosition(new THREE.Vector3());
    while (D.trailAcc > 0.024) {
      D.trailAcc -= 0.024;
      if (Math.random() < 0.85) {
        const col = Math.random() < 0.5 ? '#ffd166' : (Math.random() < 0.6 ? '#fff3b0' : '#ff9f1c');
        village.sparks.spawn(wp.x + (Math.random() - 0.5) * 1.0, wp.y + (Math.random() - 0.5) * 0.6, wp.z + (Math.random() - 0.5) * 1.0,
          -fwd.x * 2.2 + (Math.random() - 0.5) * 1.2, (Math.random() - 0.3) * 0.9, -fwd.z * 2.2 + (Math.random() - 0.5) * 1.2,
          col, 0.42 + Math.random() * 0.26, 0.6 + Math.random() * 0.35, -0.35, 1.0);
      }
    }
  }

  // 떨어지는 선물들
  for (let i = D.drops.length - 1; i >= 0; i--) {
    const g = D.drops[i];
    g.t += dt;
    const u = Math.min(1, g.t / g.T);
    const bx = lerp(g.from.x, g.to.x, u), bz = lerp(g.from.z, g.to.z, u);
    const by = lerp(g.from.y, g.to.y, u) + Math.sin(Math.PI * u) * g.arc;
    g.box.position.set(bx, by, bz);
    g.box.rotation.x += dt * g.spin; g.box.rotation.z += dt * g.spin * 0.55;
    if (Math.random() < 0.55) village.sparks.spawn(bx, by, bz, (Math.random() - 0.5) * 1.2, 0.5, (Math.random() - 0.5) * 1.2, '#ffe9b0', 0.8, 0.4, 0.6, 1);
    if (u >= 1) {
      village.scene.remove(g.box);
      D.drops.splice(i, 1);
      if (g.house >= 0) landGift(g);
      else village.sparks.burst(g.to.x, 1.0, g.to.z, { count: 14, colors: ['#ffffff', '#bcd2ff'], speed: 4, up: 1.6, size: 0.8, life: 0.6, gravity: 5 });
    }
  }

  // 배달 완료된 집의 모닥불 불씨
  D.emberAcc += dt;
  if (D.emberAcc > 0.12) {
    D.emberAcc = 0;
    const doneHouses = village.houses.filter(h => h.done);
    if (doneHouses.length) {
      const h = doneHouses[Math.floor(Math.random() * doneHouses.length)];
      const ch = h.chimney;
      village.sparks.spawn(ch.x + (Math.random() - 0.5) * 0.7, ch.y + 0.3, ch.z + (Math.random() - 0.5) * 0.7,
        (Math.random() - 0.5) * 0.8, 1.5 + Math.random() * 1.6, (Math.random() - 0.5) * 0.8,
        Math.random() < 0.5 ? '#ff9d4d' : '#ffd166', 0.8 + Math.random() * 0.4, 1.1, -0.4, 0.5);
    }
  }

  // 조준 안내 & HUD
  const { nearest, nd, inRange } = nearestPending();
  if (G.state === 'delivery') {
    village.setRing(nearest && nd <= 28 ? nearest : null, inRange);
    if (village.ringGroup.visible) village.ringGroup.scale.setScalar(1 + Math.sin(t * (inRange ? 7 : 3.5)) * (inRange ? 0.08 : 0.04));
    els.aimPrompt.classList.toggle('hidden', !inRange);
    els.dropBtn.classList.toggle('ready', inRange);
    D.compassT -= dt;
    if (D.compassT <= 0) {
      D.compassT = 0.05;
      updateCompass(nearest, nd, inRange);
    }
    D.radarT -= dt;
    if (D.radarT <= 0) { D.radarT = 0.06; drawRadar(nearest, inRange); }
  } else if (G.state === 'timeup' || G.state === 'clear') {
    els.aimPrompt.classList.add('hidden');
    els.dropBtn.classList.remove('ready');
    village.setRing(null, false);
  }

  // 불꽃놀이 (클리어)
  if (G.state === 'clear') {
    D.fwTimer -= dt;
    if (D.fwTimer <= 0) {
      D.fwTimer = 0.32 + Math.random() * 0.22;
      spawnFirework();
    }
  }

  // 카메라 fov & 추격 카메라
  const targetFov = G.state === 'delivery' ? (D.boosting ? 66 : 58) : 58;
  if (Math.abs(village.camera.fov - targetFov) > 0.05) {
    village.camera.fov += (targetFov - village.camera.fov) * Math.min(1, dt * 4);
    village.camera.updateProjectionMatrix();
  }
  if (G.state !== 'title') village.updateCamera(dt, t, D.pos, fwd);
}

function spawnFirework() {
  const cam = village.camera;
  const dir = cam.getWorldDirection(new THREE.Vector3());
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = new THREE.Vector3().copy(cam.position).addScaledVector(dir, 42 + Math.random() * 22)
    .addScaledVector(right, (Math.random() - 0.5) * 46);
  pos.y += 6 + Math.random() * 20;
  const schemes = [
    ['#ffd166', '#ff9f1c', '#ffffff'], ['#ff595e', '#ff8fa3', '#ffffff'], ['#8ac926', '#4cc9f0', '#ffffff'],
    ['#c77dff', '#ff5fa2', '#ffffff'], ['#4cc9f0', '#5ad1ff', '#ffd166'], ['#ffca3a', '#ff595e', '#8ac926']
  ];
  const colors = schemes[Math.floor(Math.random() * schemes.length)];
  village.sparks.burst(pos.x, pos.y, pos.z, { count: 88, colors, speed: 17, up: 1.5, size: 1.65, life: 1.6, gravity: 2.6 });
  village.sparks.burst(pos.x, pos.y, pos.z, { count: 20, colors: ['#ffffff'], speed: 4, up: 0, size: 1.2, life: 0.9, gravity: 0.5 });
  if (Math.random() < 0.75) audio.sfx('firework');
}

// ---------------------------------------------------------------------------
// HUD: 나침반·레이더
// ---------------------------------------------------------------------------
let compassDots = null;
function buildCompass() {
  els.compassTrack.innerHTML = '';
  compassDots = village.houses.map((h, i) => {
    const el = document.createElement('div');
    el.className = 'compass-dot';
    el.textContent = '🏠';
    els.compassTrack.appendChild(el);
    return el;
  });
}
function updateCompass(nearest, nd, inRange) {
  const D = G.del;
  for (let i = 0; i < village.houses.length; i++) {
    const h = village.houses[i], el = compassDots[i];
    if (h.done) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
    const dx = h.chimney.x - D.pos.x, dz = h.chimney.z - D.pos.z;
    const targetYaw = Math.atan2(dx, dz);
    const rel = angleDiff(targetYaw, D.yaw);
    let pct = 50 - (rel / (Math.PI / 2)) * 50;
    pct = clamp(pct, 4, 96);
    el.style.display = '';
    el.style.left = pct.toFixed(1) + '%';
    const isNear = nearest && h.index === nearest.index;
    el.textContent = isNear ? '🎯' : '🏠';
    el.classList.toggle('near', !!isNear && inRange);
    el.style.opacity = Math.abs(rel) > Math.PI * 0.6 ? '0.55' : '1';
  }
  if (nearest) {
    els.targetGuide.textContent = inRange
      ? `🎯 ${nearest.name} · ${Math.round(nd)}m · 지금 투하!`
      : `🏠 ${nearest.name} · ${Math.round(nd)}m`;
  } else {
    els.targetGuide.textContent = '🎉 모든 집 배달 완료!';
  }
}
let radarCtx = null;
function drawRadar(nearest, inRange) {
  const cv = els.radar;
  if (!radarCtx) radarCtx = cv.getContext('2d');
  const ctx = radarCtx, W = cv.width, cx = W / 2, cy = W / 2, R = W / 2 - 8;
  const D = G.del;
  const RANGE = 80;
  ctx.clearRect(0, 0, W, W);
  // 배경 원
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,18,44,0.5)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.stroke();
  const sy = Math.sin(D.yaw), cy_ = Math.cos(D.yaw);
  const toRadar = (wx, wz) => {
    const dx = wx - D.pos.x, dz = wz - D.pos.z;
    const fwdC = dx * sy + dz * cy_;          // 앞(+) / 뒤(-)
    const rightC = dx * (-cy_) + dz * sy;     // 오른쪽(+) / 왼쪽(-)
    const dist = Math.hypot(dx, dz);
    let rr = (dist / RANGE) * R;
    const clamped = rr > R - 7;
    if (clamped) rr = R - 7;
    const ang = Math.atan2(rightC, fwdC);
    return { x: cx + Math.sin(ang) * rr, y: cy - Math.cos(ang) * rr, clamped, dist };
  };
  // 북쪽(N) 표시: 월드 +Z
  {
    const northA = Math.atan2(sy, cy_); // rightC=sin(yaw), fwdC=cos(yaw)
    const nx = cx + Math.sin(northA) * (R - 14), ny = cy - Math.cos(northA) * (R - 14);
    ctx.fillStyle = 'rgba(255,209,102,0.8)'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny);
  }
  // 집들
  for (const h of village.houses) {
    const p = toRadar(h.chimney.x, h.chimney.z);
    if (h.done) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fillStyle = p.clamped ? 'rgba(74,222,128,0.35)' : 'rgba(74,222,128,0.85)'; ctx.fill();
    } else {
      const isNear = nearest && h.index === nearest.index;
      const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.18;
      ctx.beginPath(); ctx.arc(p.x, p.y, (isNear ? 9 : 6.5) * (p.clamped ? 0.75 : 1), 0, Math.PI * 2);
      ctx.fillStyle = isNear && inRange ? '#4ade80' : (isNear ? '#ffe066' : '#ff9f1c');
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
      if (isNear) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 14 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = inRange ? 'rgba(74,222,128,0.9)' : 'rgba(255,224,102,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
  }
  // 한가운데 썰매 화살표
  ctx.save(); ctx.translate(cx, cy);
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3; ctx.stroke(); ctx.fill();
  ctx.restore();
}

function fmtCountdown(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60), r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}
function updateHudDelivery() {
  const D = G.del;
  els.delScore.textContent = D.score.toLocaleString('ko-KR');
  els.delHouses.textContent = `${D.delivered}/${HOUSE_COUNT}`;
  els.delCombo.textContent = D.combo;
  els.delTimer.textContent = fmtCountdown(D.timeLeft);
}

// ---------------------------------------------------------------------------
// 결과 & 리더보드
// ---------------------------------------------------------------------------
function showResult(kind) {
  const R = G.result;
  if (!R) return;
  G.registered = false; G.submitting = false; G.registeredRank = null;
  els.rcTitle.textContent = kind === 'clear' ? '🎄 모든 집에 선물을 배달했어요!' : '⏰ 시간 초과!';
  els.rcSub.textContent = kind === 'clear' ? '메리 크리스마스! 산타의 임무 완료!' : '배달 시간이 끝났어요. 다시 도전해 봐요!';
  els.rcTotal.textContent = R.total.toLocaleString('ko-KR');
  els.rcPrep.textContent = R.prepScore.toLocaleString('ko-KR');
  els.rcDeliv.textContent = R.deliveryScore.toLocaleString('ko-KR');
  els.rcCombo.textContent = '+' + R.comboBonus.toLocaleString('ko-KR');
  els.rcTime.textContent = '+' + R.timeBonus.toLocaleString('ko-KR');
  els.rcPrepTime.textContent = R.prepTime.toFixed(1) + '초';
  els.rcDelivTime.textContent = R.deliveryTime.toFixed(1) + '초';
  els.rcAcc.textContent = Math.round(R.accuracy * 100) + '%';
  els.rcMaxCombo.textContent = R.maxCombo;
  els.nickClear.value = G.nick;
  els.autoReg.checked = G.autoReg;
  els.btnRegister.classList.toggle('hidden', kind !== 'clear');
  els.btnRegister.disabled = false;
  els.btnRegister.textContent = '🏆 리더보드 등록';
  setStatus('', '');
  showScreen('clear');
  if (kind === 'clear') {
    if (G.nick) {
      if (G.autoReg) setTimeout(() => { if (G.state === 'clear' && !G.registered) registerScore(false); }, 400);
      else setStatus('닉네임을 확인하고 "리더보드 등록"을 눌러 주세요!', 'warn');
    } else {
      setStatus('닉네임을 입력하면 순위표에 등록할 수 있어요!', 'warn');
      setTimeout(() => { try { els.nickClear.focus(); } catch (e) {} }, 500);
    }
  }
  refreshTitleBest();
}

async function registerScore() {
  const R = G.result;
  if (!R || R.kind !== 'clear') return;
  const nick = cleanNick(els.nickClear.value) || G.nick;
  if (!nick) { setStatus('닉네임을 1~16글자로 입력해 주세요!', 'warn'); try { els.nickClear.focus(); } catch (e) {} return; }
  G.nick = nick; store.set('nick', nick);
  if (G.registered) { setStatus(`이미 등록됐어요! ${G.registeredRank}위 🎉`, 'ok'); return; }
  if (G.submitting) return;
  G.submitting = true;
  els.btnRegister.disabled = true;
  setStatus('순위표에 올리는 중...', '');
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nickname: nick, score: R.total, prepScore: R.prepScore, deliveryScore: R.deliveryScore,
        bonusScore: R.comboBonus + R.timeBonus, prepTime: Math.round(R.prepTime * 10) / 10,
        deliveryTime: Math.round(R.deliveryTime * 10) / 10, houses: R.houses, combo: R.maxCombo, accuracy: R.accuracy
      })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || ('HTTP ' + res.status));
    G.registered = true; G.registeredRank = j.rank;
    setStatus(`🎉 ${j.rank}위로 등록됐어요! (총 ${j.total}명의 산타)`, 'ok');
    els.btnRegister.textContent = '✅ 등록 완료';
    els.btnRegister.disabled = true;
    refreshTitleBest();
  } catch (e) {
    G.submitting = false;
    els.btnRegister.disabled = false;
    setStatus('등록하지 못했어요: ' + e.message + ' — 잠시 후 다시 시도해 주세요.', 'err');
  }
}

async function openLb() {
  G.lbFromClear = !els.screenClear.classList.contains('hidden');
  if (G.lbFromClear) els.screenClear.classList.add('hidden');
  els.screenLb.classList.remove('hidden');
  G.lbOpen = true;
  els.lbList.innerHTML = '';
  els.lbEmpty.classList.add('hidden');
  els.lbFoot.textContent = '불러오는 중...';
  audio.sfx('click');
  try {
    const res = await fetch('/api/leaderboard?limit=50', { cache: 'no-store' });
    const j = await res.json();
    if (!j || !j.ok) throw new Error('bad response');
    renderLb(j.entries || [], j.total || 0);
  } catch (e) {
    els.lbFoot.textContent = '순위표를 불러오지 못했어요. 잠시 후 다시 열어 주세요.';
  }
}
function renderLb(entries, total) {
  els.lbList.innerHTML = '';
  if (!entries.length) {
    els.lbEmpty.classList.remove('hidden');
    els.lbFoot.textContent = '아직 아무도 없어요 — 첫 기록의 주인공이 되어 보세요!';
    return;
  }
  const medals = ['🥇', '🥈', '🥉'];
  const myKey = cleanNick(G.nick).toLowerCase();
  for (const e of entries) {
    const row = document.createElement('div');
    row.className = 'lb-row' + (myKey && e.nickname.toLowerCase() === myKey ? ' me' : '');
    const sp = (cls, txt) => { const s = document.createElement('span'); s.className = cls; s.textContent = txt; row.appendChild(s); };
    sp('lb-rank', e.rank <= 3 ? medals[e.rank - 1] : '#' + e.rank);
    sp('lb-name', e.nickname);
    sp('lb-score', (e.score || 0).toLocaleString('ko-KR'));
    sp('lb-dim', (e.prepTime != null ? e.prepTime.toFixed(1) : '-') + '초');
    sp('lb-dim', (e.deliveryTime != null ? e.deliveryTime.toFixed(1) : '-') + '초');
    sp('lb-dim', 'x' + (e.combo != null ? e.combo : 0));
    els.lbList.appendChild(row);
  }
  const mine = entries.find(e => myKey && e.nickname.toLowerCase() === myKey);
  els.lbFoot.textContent = `총 ${total}명의 산타 참가 · ${mine ? `내 최고 순위 ${mine.rank}위 (${mine.score.toLocaleString('ko-KR')}점)` : '닉네임을 등록하면 여기에 내 순위가 강조돼요'}`;
}
function closeLb() {
  if (!G.lbOpen) { els.screenLb.classList.add('hidden'); return; }
  G.lbOpen = false;
  els.screenLb.classList.add('hidden');
  if (G.lbFromClear) { G.lbFromClear = false; els.screenClear.classList.remove('hidden'); }
}

// ---------------------------------------------------------------------------
// 입력
// ---------------------------------------------------------------------------
const keys = new Set();
const touch = { left: false, right: false, up: false, down: false, boost: false };

window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.code === 'Enter' && G.state === 'title') { e.preventDefault(); startGame(); }
    return;
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Escape') { closeLb(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (G.state === 'prep') {
    if (e.code === 'Digit1' || e.code === 'Numpad1') selectBox(0);
    else if (e.code === 'Digit2' || e.code === 'Numpad2') selectBox(1);
    else if (e.code === 'Digit3' || e.code === 'Numpad3') selectBox(2);
  } else if (G.state === 'delivery') {
    if (e.code === 'Space') dropGift();
  } else if (G.state === 'title' && e.code === 'Enter') {
    startGame();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); resetTouch(); });

// 캔버스 클릭/탭 (1단계 상자 고르기)
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickBoxAt(clientX, clientY) {
  const P = G.prep;
  if (G.state !== 'prep' || P.locked) return -1;
  const r = canvas.getBoundingClientRect();
  ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(ndc, workshop.camera);
  const targets = [];
  for (const b of P.boxes) if (b && !b.userData.dead && b.parent) targets.push(b.userData.hit);
  const hits = raycaster.intersectObjects(targets, false);
  if (!hits.length) return -1;
  const box = hits[0].object.parent;
  return P.boxes.indexOf(box);
}
canvas.addEventListener('pointerdown', (e) => {
  if (G.state === 'prep') {
    const idx = pickBoxAt(e.clientX, e.clientY);
    if (idx >= 0) { selectBox(idx); e.preventDefault(); }
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (G.state === 'prep' && e.pointerType !== 'touch') {
    const idx = pickBoxAt(e.clientX, e.clientY);
    if (idx !== G.hoverIdx) { G.hoverIdx = idx; canvas.style.cursor = idx >= 0 ? 'pointer' : 'default'; }
  } else if (canvas.style.cursor !== 'default') { G.hoverIdx = -1; canvas.style.cursor = 'default'; }
});
canvas.addEventListener('pointerleave', () => { G.hoverIdx = -1; canvas.style.cursor = 'default'; });

// 터치 조작 버튼
function bindHold(btn, onDown, onUp) {
  const down = (e) => { e.preventDefault(); btn.classList.add('active'); try { btn.setPointerCapture(e.pointerId); } catch (err) {} onDown(); };
  const up = (e) => { btn.classList.remove('active'); onUp(); };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}
function resetTouch() { touch.left = touch.right = touch.up = touch.down = touch.boost = false; document.querySelectorAll('.tbtn.active').forEach(b => b.classList.remove('active')); }
function initTouchControls() {
  document.querySelectorAll('.dpad .tbtn').forEach(btn => {
    const k = btn.dataset.key;
    bindHold(btn, () => { touch[k] = true; }, () => { touch[k] = false; });
  });
  bindHold(els.boostBtn, () => { touch.boost = true; }, () => { touch.boost = false; });
  els.dropBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); dropGift(); els.dropBtn.classList.add('active'); setTimeout(() => els.dropBtn.classList.remove('active'), 120); });
  els.dropBtn.addEventListener('contextmenu', (e) => e.preventDefault());
}
function isTouchDevice() {
  return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window) || window.innerWidth < 920;
}
function updateTouchVisibility() {
  const show = isTouchDevice() && (G.state === 'delivery' || G.state === 'clear');
  els.touchControls.classList.toggle('hidden', !show);
}

// 첫 사용자 동작에서 오디오 깨우기 (브라우저 자동재생 정책)
const wakeAudio = () => { audio.init(); audio.resume(); };
window.addEventListener('pointerdown', wakeAudio, true);
window.addEventListener('keydown', wakeAudio, true);

// 타이틀/결과 버튼
els.btnStart.addEventListener('click', () => { audio.init(); startGame(); });
els.btnLbTitle.addEventListener('click', () => { audio.init(); openLb(); });
els.btnLbClose.addEventListener('click', () => { closeLb(); audio.sfx('click'); });
els.screenLb.addEventListener('click', (e) => { if (e.target === els.screenLb) closeLb(); });
els.muteBtn.addEventListener('click', () => toggleMute());
els.nickTitle.addEventListener('input', () => { G.nick = cleanNick(els.nickTitle.value); store.set('nick', G.nick); });
els.nickClear.addEventListener('input', () => {
  G.nick = cleanNick(els.nickClear.value); store.set('nick', G.nick);
  if (G.registered) { G.registered = false; G.registeredRank = null; els.btnRegister.disabled = false; els.btnRegister.textContent = '🏆 리더보드 등록'; setStatus('', ''); }
});
els.autoReg.addEventListener('change', () => { G.autoReg = els.autoReg.checked; store.set('autoreg', G.autoReg ? '1' : '0'); });
els.btnRegister.addEventListener('click', () => { audio.init(); registerScore(); });
els.btnLbClear.addEventListener('click', () => { audio.init(); openLb(); });
els.btnReplay.addEventListener('click', () => { audio.init(); audio.sfx('click'); showScreen(null); startGame(); });

// ---------------------------------------------------------------------------
// 화면 크기
// ---------------------------------------------------------------------------
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(w, h);
  const aspect = w / h;
  village.camera.aspect = aspect; village.camera.updateProjectionMatrix();
  workshop.resize(aspect);
  if (G.state === 'prep' && G.prep.boxes.length) {
    const homes = workshop.getBoxHomes();
    G.prep.boxes.forEach((b, i) => { if (b && !b.userData.dead) { b.userData.home = homes[i].clone(); b.position.copy(b.userData.home); } });
  }
  updateTouchVisibility();
}
window.addEventListener('resize', () => onResize());
window.addEventListener('orientationchange', () => setTimeout(onResize, 120));

// ---------------------------------------------------------------------------
// 메인 루프
// ---------------------------------------------------------------------------
let lastTime = performance.now();
let clockT = 0;
let raf = 0;
let firstFrame = true;

function frame(now) {
  raf = requestAnimationFrame(frame);
  const realDt = Math.min(0.25, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  const dt = Math.min(0.05, realDt);
  clockT += dt;

  if (G.state === 'title') {
    updateTitle(dt, clockT);
    village.update(dt, clockT, village.camera);
    renderer.render(village.scene, village.camera);
  } else if (G.state === 'prep') {
    updatePrep(dt, clockT, now);
    workshop.update(dt, clockT);
    if (G.state === 'prep') renderer.render(workshop.scene, workshop.camera);
  } else if (G.state === 'departing') {
    updateDeparting(dt, clockT);
    workshop.update(dt, clockT);
    if (G.state === 'departing') renderer.render(workshop.scene, workshop.camera);
  } else if (G.state === 'delivery' || G.state === 'clear' || G.state === 'timeup') {
    updateDelivery(dt, clockT);
    village.update(dt, clockT, village.camera);
    renderer.render(village.scene, village.camera);
  }

  if (firstFrame) {
    firstFrame = false;
    if (els.loading) { els.loading.classList.add('hide'); setTimeout(() => { if (els.loading && els.loading.parentNode) els.loading.parentNode.removeChild(els.loading); }, 600); }
  }
}

function updateTitle(dt, t) {
  const sl = village.titleSleigh;
  const a = t * 0.26;
  const R = 40;
  sl.position.set(Math.sin(a) * R, 25 + Math.sin(t * 0.6) * 2.5, Math.cos(a) * R);
  sl.rotation.y = a + Math.PI / 2;
  sl.rotation.z = 0.2;
  // 루돌프 다리
  const legs = sl.userData.legs;
  for (let i = 0; i < legs.length; i++) legs[i].rotation.x = legs[i].userData.baseRot + Math.sin(t * 7 + i * 1.6) * 0.5;
  if (sl.userData.noseGlow) sl.userData.noseGlow.material.opacity = 0.72 + Math.sin(t * 5) * 0.2;
  // 마법 가루 트레일
  const anchor = sl.userData.trailAnchor;
  const wp = anchor.getWorldPosition(new THREE.Vector3());
  if (Math.random() < 0.75) {
    const fwd = new THREE.Vector3(Math.sin(sl.rotation.y), 0, Math.cos(sl.rotation.y));
    village.sparks.spawn(wp.x + (Math.random() - 0.5) * 1.4, wp.y + (Math.random() - 0.5) * 0.8, wp.z + (Math.random() - 0.5) * 1.4,
      -fwd.x * 3 + (Math.random() - 0.5) * 1.5, (Math.random() - 0.4) * 1.3, -fwd.z * 3 + (Math.random() - 0.5) * 1.5,
      Math.random() < 0.5 ? '#ffd166' : '#fff3b0', 0.55 + Math.random() * 0.35, 0.75 + Math.random() * 0.35, -0.4, 0.9);
  }
}

// ---------------------------------------------------------------------------
// 시작
// ---------------------------------------------------------------------------
buildCompass();
initTouchControls();
initTitleUi();
onResize();
village.setMode('title');
audio.init();
audio.setMusic('title');

// 테스트·디버그용 읽기 전용 스냅샷 (게임에는 영향 없음)
window.__santa = {
  get state() { return G.state; },
  snapshot() {
    const P = G.prep, D = G.del;
    return {
      state: G.state, nick: G.nick,
      screen: {
        title: !els.screenTitle.classList.contains('hidden'),
        clear: !els.screenClear.classList.contains('hidden'),
        lb: !els.screenLb.classList.contains('hidden'),
        hudPrep: !els.hudPrep.classList.contains('hidden'),
        hudDel: !els.hudDel.classList.contains('hidden')
      },
      prep: {
        round: P.round, score: P.score, combo: P.combo, correct: P.correct, wrongs: P.wrongs,
        locked: P.locked, prepTime: P.prepTime, accuracy: P.accuracy,
        orders: P.orders.map(o => ({ house: o.house, box: o.box, ribbon: o.ribbon, combos: o.combos })),
        boxes: P.boxes.map(b => {
          if (!b) return null;
          const v = b.position.clone().project(workshop.camera);
          return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, dead: !!b.userData.dead, correct: !!b.userData.correct, box: b.userData.boxIdx, rib: b.userData.ribIdx };
        }),
        stacked: P.stackGifts.filter(s => s.arrived).length
      },
      delivery: {
        pos: { x: D.pos.x, y: D.pos.y, z: D.pos.z }, yaw: D.yaw, speed: D.speed, boost: D.boost, boostMax: D.boostMax,
        timeLeft: D.timeLeft, elapsed: D.elapsed, score: D.score, combo: D.combo, maxCombo: D.maxCombo,
        delivered: D.delivered, dropsInFlight: D.drops.length
      },
      houses: village.houses.map(h => ({ i: h.index, name: h.name, x: h.chimney.x, y: h.chimney.y, z: h.chimney.z, done: h.done })),
      result: G.result,
      registered: G.registered, registeredRank: G.registeredRank,
      banner: !els.banner.classList.contains('hidden'),
      aimPrompt: !els.aimPrompt.classList.contains('hidden'),
      activeCamera: (G.state === 'prep' || G.state === 'departing') ? workshop.camera : village.camera
    };
  }
};

requestAnimationFrame((t) => { lastTime = t; frame(t); });
