// 산타의 크리스마스 배달 (v2) — 타이틀 → 1단계 직접 포장 → 🚀 출발 → 2단계 도시 비행 → 집 안 입장 → 트리 밑에 선물 놓기 → 클리어 → 리더보드
import * as THREE from 'three';
import { createVillage, createWorkshop } from './world.js';
import { createSleigh, createWrapBox, createPatternGift, SparkPool } from './models.js';
import { SantaAudio } from './audio.js';
import { createInterior } from './interior.js';
import { clamp, lerp, angleDiff, easeOutBack, easeOutCubic, PAPER_DEFS, drawPattern, paperTexture, mulberry32 } from './util.js';

// ── 상수 ──
const TARGET_MIN = 6, TARGET_MAX = 8;
const MAX_DELIVERY_TIME = 180;
const TARGET_RADIUS = 10, TARGET_MIN_Y = 14, FLIGHT_MIN_Y = 14, FLIGHT_MAX_Y = 48, ARENA_RADIUS = 150;
const RIBBON_COLORS = [
  { name: '금색', hex: '#ffd166' }, { name: '하양', hex: '#f5f7ff' },
  { name: '하늘', hex: '#5ad1ff' }, { name: '분홍', hex: '#ff5fa2' }
];
const CHILD_NAMES = ['민준', '서연', '지우', '하은', '도윤', '시우', '지아', '예준', '수아', '유나', '은우', '하린', '준서', '아린', '시윤', '다온', '예린', '건우', '소율', '이안'];
const WISHES = ['곰돌이 인형', '레고 블록', '그림책', '공룡 피규어', '퍼즐', '로봇 장난감', '인형의 집', '축구공', '미술 세트', '자전거', '주방 놀이', '보드게임'];
const CHILD_STYLES = [
  { hair: '#3b2a20', blanket: '#5b8def', wall: '#efd9c2' },
  { hair: '#6b4428', blanket: '#f08a9b', wall: '#f3e2e6' },
  { hair: '#1f1f2b', blanket: '#59b98a', wall: '#e9f1e6' },
  { hair: '#8a5a2b', blanket: '#f0b24a', wall: '#f5ecd9' },
  { hair: '#4a3728', blanket: '#9b7be0', wall: '#efe6f8' }
];
const PREP_ROUND_PAPER_GAIN = 80, PREP_ROUND_RIBBON_GAIN = 80;

const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dispName = name => `${name}${(name.charCodeAt(name.length - 1) - 0xac00) % 28 > 0 ? '이' : '가'}`;

// ── DOM ──
const els = {
  canvas: null, loading: $('loading'), muteBtn: $('muteBtn'), fade: $('fade'),
  screenTitle: $('screen-title'), screenClear: $('screen-clear'), screenLb: $('screen-lb'),
  nickTitle: $('nickTitle'), btnStart: $('btnStart'), btnLbTitle: $('btnLbTitle'), titleBest: $('titleBest'),
  hudPrep: $('hud-prep'), prepTimer: $('prepTimer'), prepScore: $('prepScore'), prepCombo: $('prepCombo'), prepBar: $('prepBar'), prepCount: $('prepCount'),
  orderCard: $('orderCard'), ocHouse: $('ocHouse'), ocWish: $('ocWish'), ocSteps: $('ocSteps'), ocPaperSwatch: $('ocPaperSwatch'), ocPaperName: $('ocPaperName'), ocRibSwatch: $('ocRibSwatch'), ocRibName: $('ocRibName'), ocHint: $('ocHint'),
  prepPrompt: $('prepPrompt'), prepActionBtn: $('prepActionBtn'), comboFloat: $('comboFloat'), toast: $('toast'),
  hudDel: $('hud-delivery'), delScore: $('delScore'), delHouses: $('delHouses'), delCombo: $('delCombo'), delTimer: $('delTimer'),
  compass: $('compass'), compassTrack: $('compassTrack'), targetGuide: $('targetGuide'), aimPrompt: $('aimPrompt'), delFloat: $('delFloat'), delToast: $('delToast'),
  radar: $('radar'), boostBar: $('boostBar'), boostHint: $('boostHint'),
  hudInt: $('hud-interior'), intHouse: $('intHouse'), intWish: $('intWish'), intCombo: $('intCombo'), intPrompt: $('intPrompt'), intHint: $('intHint'), intFloat: $('intFloat'),
  touchControls: $('touchControls'), boostBtn: $('boostBtn'), dropBtn: $('dropBtn'), dropBtnIcon: $('dropBtnIcon'), dropBtnLabel: $('dropBtnLabel'),
  banner: $('banner'), bannerTitle: $('bannerTitle'), bannerSub: $('bannerSub'),
  rcTitle: $('rcTitle'), rcSub: $('rcSub'), rcTotal: $('rcTotal'), rcPrep: $('rcPrep'), rcDeliv: $('rcDeliv'), rcCombo: $('rcCombo'), rcTime: $('rcTime'),
  rcPrepTime: $('rcPrepTime'), rcDelivTime: $('rcDelivTime'), rcAcc: $('rcAcc'), rcMaxCombo: $('rcMaxCombo'),
  nickClear: $('nickClear'), autoReg: $('autoReg'), rcStatus: $('rcStatus'), btnRegister: $('btnRegister'), btnLbClear: $('btnLbClear'), btnReplay: $('btnReplay'),
  btnLbClose: $('btnLbClose'), lbList: $('lbList'), lbEmpty: $('lbEmpty'), lbFoot: $('lbFoot')
};

// ── 전역 상태 ──
const G = {
  state: 'title', nick: (localStorage.getItem('santa_nick') || '').trim(),
  prep: null, del: null, interior: null, result: null,
  registered: false, registeredRank: null, entering: false, depart: null, fw: { t: 0, next: 0 },
  lbReturn: 'title', lbOpen: false
};
const keys = new Set();
const touch = { left: false, right: false, up: false, down: false, boost: false };
let renderer, village, workshop, interior, prepSparks, audio;
let deliverySleigh;
const D_SLOTS = [];
let last = 0;
const clock = { t: 0 };
let compassDots = [];

function isTouch() { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; }

// ── 시작 ──
init();

async function init() {
  const container = $('app');
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);
  els.canvas = renderer.domElement;

  village = createVillage(els.canvas);
  workshop = createWorkshop();
  interior = createInterior();
  prepSparks = new SparkPool(workshop.scene, 1600);
  audio = new SantaAudio();
  audio.setMuted(localStorage.getItem('santa_muted') === '1');
  els.muteBtn.textContent = audio.muted ? '🔇' : '🔊';
  deliverySleigh = createSleigh(1.25); deliverySleigh.visible = false; village.scene.add(deliverySleigh);

  // 슬롯 월드 좌표 (배달 썰매 위 선물 자리)
  for (let k = 0; k < TARGET_MAX; k++) D_SLOTS.push(k);
  buildCompass();

  // 리사이즈
  window.addEventListener('resize', onResize);
  onResize();
  // 타이틀: 무작위 8채 빛기둥으로 도시 밤 풍경
  const t8 = pickSpreadTargets(8); village.setTargets(t8); village.titleSleigh.visible = true;
  village.setMode('title');

  bindEvents();
  // 타이틀 닉네임
  els.nickTitle.value = G.nick;
  refreshTitleBest();
  await sleep(120);
  els.loading.classList.add('hidden');
  writeNickToClear();
  last = performance.now();
  requestAnimationFrame(frame);
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  village.camera.aspect = w / h; village.camera.updateProjectionMatrix();
  workshop.resize(w / h);
  interior.resize(w / h);
}
function camFor() { return G.state === 'prep' || G.state === 'departing' ? workshop.camera : (G.state === 'interior' ? interior.camera : village.camera); }

// ── 입력 이벤트 ──
function bindEvents() {
  els.btnStart.addEventListener('click', () => { audio.init(); audio.sfx('start'); G.nick = (els.nickTitle.value || '').trim().slice(0, 16); localStorage.setItem('santa_nick', G.nick); startPrep(); });
  els.nickTitle.addEventListener('keydown', e => { if (e.key === 'Enter') els.btnStart.click(); });
  els.btnLbTitle.addEventListener('click', () => { audio.sfx('click'); openLb('title'); });
  els.btnLbClose.addEventListener('click', () => { audio.sfx('click'); closeLb(); });
  els.btnLbClear.addEventListener('click', () => { audio.sfx('click'); openLb('clear'); });
  els.btnRegister.addEventListener('click', () => { audio.sfx('click'); registerScore(true); });
  els.btnReplay.addEventListener('click', () => { audio.sfx('click'); backToTitle(); });
  els.muteBtn.addEventListener('click', () => { audio.toggleMute(); els.muteBtn.textContent = audio.muted ? '🔇' : '🔊'; localStorage.setItem('santa_muted', audio.muted ? '1' : '0'); });

  // 캔버스 포인터 (포장 선택 · 싣기)
  els.canvas.addEventListener('pointerdown', onCanvasPointerDown);
  els.canvas.addEventListener('pointermove', onCanvasPointerMove);
  els.prepActionBtn.addEventListener('click', () => loadGift());

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // 터치 버튼
  const bindHold = (btn, on, off) => {
    const start = e => { e.preventDefault(); on(); };
    const end = e => { e.preventDefault(); off(); };
    btn.addEventListener('touchstart', start, { passive: false }); btn.addEventListener('touchend', end, { passive: false }); btn.addEventListener('touchcancel', end, { passive: false });
    btn.addEventListener('mousedown', start); btn.addEventListener('mouseup', end); btn.addEventListener('mouseleave', end);
  };
  els.touchControls.querySelectorAll('.tbtn[data-key]').forEach(btn => {
    const k = btn.dataset.key;
    bindHold(btn, () => { touch[k] = true; btn.classList.add('on'); }, () => { touch[k] = false; btn.classList.remove('on'); });
  });
  bindHold(els.boostBtn, () => { touch.boost = true; els.boostBtn.classList.add('on'); }, () => { touch.boost = false; els.boostBtn.classList.remove('on'); });
  els.dropBtn.addEventListener('click', e => { e.preventDefault(); onActionBtn(); });
}

function onActionBtn() {
  if (G.state === 'delivery') tryEnterHouse();
  else if (G.state === 'interior') { if (G.interior && G.interior.placed) exitHouse(); else placeGift(); }
}

function onKeyDown(e) {
  if (e.repeat) { return; }
  keys.add(e.code);
  if (e.code === 'KeyM') { audio.toggleMute(); els.muteBtn.textContent = audio.muted ? '🔇' : '🔊'; localStorage.setItem('santa_muted', audio.muted ? '1' : '0'); return; }
  if (G.lbOpen) { if (e.code === 'Escape') closeLb(); return; }
  if (G.state === 'title') { if (e.code === 'Enter' && document.activeElement !== els.nickTitle) els.btnStart.click(); return; }
  if (G.state === 'prep') {
    if (e.code === 'Digit1' || e.code === 'Numpad1') chooseOption(0);
    else if (e.code === 'Digit2' || e.code === 'Numpad2') chooseOption(1);
    else if (e.code === 'Digit3' || e.code === 'Numpad3') chooseOption(2);
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (G.prep && G.prep.step === 'load') loadGift(); }
    return;
  }
  if (G.state === 'delivery') { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); tryEnterHouse(); } return; }
  if (G.state === 'interior') {
    if (e.code === 'Space') { e.preventDefault(); if (G.interior && G.interior.placed) exitHouse(); else placeGift(); }
    else if (e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); exitHouse(); }
    return;
  }
  if (G.state === 'clear' || G.state === 'timeup') { if (e.code === 'Enter') els.btnRegister.click(); }
}

// ── 포인터 → 3D 선택 ──
const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function pointerNdc(e) { const r = els.canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
function itemScreen(it) { const v = it.position.clone(); v.y += it.userData.kind === 'paper' ? 0 : 0.4; return toScreen(v, workshop.camera); }
function onCanvasPointerDown(e) {
  if (G.state !== 'prep' || !G.prep) return;
  const P = G.prep; if (P.locked) return;
  pointerNdc(e); raycaster.setFromCamera(ndc, workshop.camera);
  if (P.step === 'paper' || P.step === 'ribbon') {
    const hits = [];
    for (const it of P.tray) if (it.userData.alive) { const h = raycaster.intersectObject(it.userData.hit, false); if (h.length) hits.push({ it, d: h[0].distance }); }
    hits.sort((a, b) => a.d - b.d);
    if (hits.length) { chooseOption(hits[0].it.userData.idx); return; }
    // 손가락·빠른 클릭을 위한 화면 거리 판정 (등장 팝 애니메이션 중에도 잘 집히게)
    let best = null, bd = isTouch() ? 130 : 88;
    for (const it of P.tray) { if (!it.userData.alive || it.userData.leaving) continue; const sc = itemScreen(it); const d = Math.hypot(sc.x - e.clientX, sc.y - e.clientY); if (d < bd) { bd = d; best = it; } }
    if (best) chooseOption(best.userData.idx);
  } else if (P.step === 'load' && P.box) {
    const hBox = raycaster.intersectObject(P.box.userData.hit, false);
    const hSleigh = raycaster.intersectObjects(P.sleighHits || [], false);
    if (hBox.length || hSleigh.length) loadGift();
  }
}
function onCanvasPointerMove(e) {
  if (G.state !== 'prep' || !G.prep || G.prep.locked) { G.hoverIdx = -1; return; }
  const P = G.prep; if (P.step !== 'paper' && P.step !== 'ribbon') { G.hoverIdx = -1; return; }
  pointerNdc(e); raycaster.setFromCamera(ndc, workshop.camera);
  let found = -1;
  for (const it of P.tray) if (it.userData.alive && raycaster.intersectObject(it.userData.hit, false).length) { found = it.userData.idx; break; }
  if (found < 0) { let bd = 88; for (const it of P.tray) { if (!it.userData.alive) continue; const sc = itemScreen(it); const d = Math.hypot(sc.x - e.clientX, sc.y - e.clientY); if (d < bd) { bd = d; found = it.userData.idx; } } }
  if (found !== G.hoverIdx) { G.hoverIdx = found; if (found >= 0) audio.sfx('hover'); }
  els.canvas.style.cursor = found >= 0 ? 'pointer' : 'default';
}

// ═══════════════════════════════════════════════════════════════════════════
// 1단계 · 산타 공방에서 선물 직접 포장
// ═══════════════════════════════════════════════════════════════════════════
function pickSpreadTargets(n) {
  const rnd = mulberry32((Math.random() * 1e9) | 0);
  const all = village.houses.slice();
  shuffle(all);
  const chosen = [], rest = [];
  for (const h of all) {
    let ok = true;
    for (const c of chosen) { const dx = h.x - c.x, dz = h.z - c.z; if (dx * dx + dz * dz < 40 * 40) { ok = false; break; } }
    if (ok) chosen.push(h); else rest.push(h);
    if (chosen.length >= n) break;
  }
  for (const h of rest) { if (chosen.length >= n) break; chosen.push(h); }
  return chosen.map(h => h.index);
}

function buildTargets() {
  const n = TARGET_MIN + Math.floor(Math.random() * (TARGET_MAX - TARGET_MIN + 1));
  const idxs = pickSpreadTargets(n);
  const names = shuffle(CHILD_NAMES.slice()), wishes = shuffle(WISHES.slice());
  return idxs.map((houseIdx, k) => ({ houseIdx, child: names[k % names.length], wish: wishes[k % wishes.length], styleIdx: Math.floor(Math.random() * CHILD_STYLES.length) }));
}
function makeOptions(correct, total) {
  const others = []; for (let i = 0; i < total; i++) if (i !== correct) others.push(i);
  shuffle(others); return shuffle([correct, others[0], others[1]]);
}
function makeOrders(targets) {
  return targets.map(t => {
    const paper = Math.floor(Math.random() * PAPER_DEFS.length), ribbon = Math.floor(Math.random() * RIBBON_COLORS.length);
    return { ...t, paper, ribbon, paperOpts: makeOptions(paper, PAPER_DEFS.length), ribbonOpts: makeOptions(ribbon, RIBBON_COLORS.length) };
  });
}

function newPrepState() {
  return {
    targets: [], orders: [], round: 0, step: 'paper',
    score: 0, combo: 0, maxCombo: 0, correctSteps: 0, wrongSteps: 0,
    startTime: 0, orderStart: 0, locked: false,
    box: null, boxAnim: null, ribbonAnim: null, tray: [], flying: [], stackGifts: [], sleighHits: [],
    slotWorld: [], prepTime: 0, accuracy: 1, accBonus: 0, boostMax: 100, loaded: 0, flyingToSleigh: false,
    lastRoundTime: 0
  };
}

function clearWorkshopProps(P) {
  for (const it of P.tray) { workshop.scene.remove(it); disposeDeep(it); }
  P.tray = [];
  for (const gft of P.stackGifts) { workshop.scene.remove(gft); disposeDeep(gft); }
  P.stackGifts = [];
  for (const f of P.flying) { workshop.scene.remove(f); disposeDeep(f); }
  P.flying = [];
  if (P.box) { workshop.scene.remove(P.box); disposeDeep(P.box); P.box = null; }
  for (const h of P.sleighHits || []) { workshop.scene.remove(h); }
  P.sleighHits = [];
}
function disposeDeep(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }

function startPrep() {
  audio.init(); audio.setMusic('prep');
  G.state = 'prep'; G.entering = false; G.interior = null;
  const P = newPrepState(); G.prep = P;
  P.targets = buildTargets();
  P.orders = makeOrders(P.targets);
  village.setTargets(P.targets.map(t => t.houseIdx));
  // 공방 리셋
  workshop.sleigh.position.set(workshop.SLEIGH_HOME.x, workshop.SLEIGH_HOME.y, workshop.SLEIGH_HOME.z);
  workshop.sleigh.rotation.set(0, workshop.SLEIGH_HOME.ry, 0);
  workshop.scene.updateMatrixWorld(true);
  P.slotWorld = workshop.slotLocal.slice(0, TARGET_MAX).map(v => workshop.stackAnchor.localToWorld(v.clone()));
  // 썰매 클릭 판정용 보이지 않는 박스
  const sh = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.5, 11), new THREE.MeshBasicMaterial({ visible: false }));
  sh.position.copy(workshop.stackAnchor.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, 1.6, 0));
  workshop.scene.add(sh); P.sleighHits.push(sh);
  prepSparks.clear();
  // UI
  els.screenTitle.classList.add('hidden'); els.screenClear.classList.add('hidden');
  els.hudPrep.classList.remove('hidden'); els.hudDel.classList.add('hidden'); els.hudInt.classList.add('hidden');
  els.aimPrompt.classList.add('hidden'); els.prepPrompt.classList.add('hidden'); els.touchControls.classList.add('hidden');
  els.delToast.classList.remove('show'); els.toast.classList.remove('show');
  P.startTime = performance.now();
  updatePrepHud();
  showBanner('🎁 선물 포장 시작!', `${P.orders.length}명의 아이에게 배달할 선물을 직접 싸요!`, 1700);
  spawnOrderRound();
}

function spawnOrderRound() {
  const P = G.prep; const order = P.orders[P.round];
  // 이전 상자/트레이 정리
  if (P.box) { workshop.scene.remove(P.box); disposeDeep(P.box); P.box = null; }
  for (const it of P.tray) { workshop.scene.remove(it); disposeDeep(it); } P.tray = [];
  P.boxAnim = null; P.ribbonAnim = null; P.step = 'paper'; P.locked = false;
  P.box = createWrapBox(1.3);
  P.box.position.copy(workshop.getBoxHome()); P.box.scale.setScalar(0.01); P.box.userData.born = performance.now();
  workshop.scene.add(P.box);
  spawnTray('paper', order.paperOpts, order.paper);
  setOrderHint('paper'); els.ocHint.dataset.step = 'paper';
  P.orderStart = performance.now();
  els.prepPrompt.classList.add('hidden');
  updateOrderCard(order);
  updatePrepHud();
  els.orderCard.classList.remove('swap'); void els.orderCard.offsetWidth; els.orderCard.classList.add('swap');
}

function makePaperCard(val, idx) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: paperTexture(val), roughness: 0.5, metalness: 0.04, emissive: '#ffffff', emissiveIntensity: 0.06 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 0.09), mat); g.add(card);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.06), new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.35, metalness: 0.5 })); back.position.z = -0.06; g.add(back);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 0.7), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit);
  g.userData = { kind: 'paper', val, idx, hit };
  g.position.y = 0.64; // 카드 중심 (트레이 기준점 1.24 위)
  g.rotation.x = -0.22;
  return g;
}
function makeRibbonSpool(val, idx) {
  const g = new THREE.Group();
  const info = RIBBON_COLORS[val];
  const ribMat = new THREE.MeshStandardMaterial({ color: info.hex, roughness: 0.3, metalness: 0.45, emissive: info.hex, emissiveIntensity: 0.18 });
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.52, 20), ribMat); spool.position.y = 0.3; g.add(spool);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b98354', roughness: 0.7 });
  for (const sy of [0.05, 0.55]) { const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 20), woodMat); disc.position.y = sy; g.add(disc); }
  const loopGeo = new THREE.TorusGeometry(0.17, 0.055, 8, 16);
  const l1 = new THREE.Mesh(loopGeo, ribMat); l1.position.set(-0.16, 0.74, 0); l1.rotation.set(Math.PI / 2, 0, 0.5); g.add(l1);
  const l2 = new THREE.Mesh(loopGeo, ribMat); l2.position.set(0.16, 0.74, 0); l2.rotation.set(Math.PI / 2, 0, -0.5); g.add(l2);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.55), ribMat); tail.position.set(0.16, 0.62, 0.33); tail.rotation.y = 0.4; g.add(tail);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.2, 1.15), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.42; g.add(hit);
  g.userData = { kind: 'ribbon', val, idx, hit };
  return g;
}
function spawnTray(kind, opts, correct) {
  const P = G.prep; const homes = workshop.getTrayHomes(); const now = performance.now();
  opts.forEach((val, k) => {
    const it = kind === 'paper' ? makePaperCard(val, k) : makeRibbonSpool(val, k);
    it.position.copy(homes[k]); if (kind === 'paper') it.position.y += 0.64;
    it.userData = { ...it.userData, correct: val === correct, born: now, wrongUntil: 0, shakeUntil: 0, alive: true, home: homes[k].clone() };
    it.scale.setScalar(0.01);
    workshop.scene.add(it); P.tray.push(it);
  });
}

function clearTrayWithPop() {
  const P = G.prep;
  for (const it of P.tray) { it.userData.alive = false; it.userData.leaveT = performance.now(); }
}

function chooseOption(k) {
  const P = G.prep; if (G.state !== 'prep' || !P || P.locked) return;
  const it = P.tray[k]; if (!it || !it.userData.alive || it.userData.leaving) return;
  const now = performance.now(); if (now < it.userData.wrongUntil) return;
  const order = P.orders[P.round];
  if (!it.userData.correct) {
    P.wrongSteps++; P.combo = 0; P.score = Math.max(0, P.score - 20);
    it.userData.wrongUntil = now + 650; it.userData.shakeUntil = now + 430;
    audio.sfx('wrong');
    showFloat(els.comboFloat, '-20  앗, 다른 ' + (P.step === 'paper' ? '포장지!' : '리본!'), 'bad');
    showToast(els.toast, P.step === 'paper' ? '주문 카드의 포장지 색·무늬를 다시 확인해요!' : '주문 카드의 리본 색을 다시 확인해요!', false, 1400);
    updatePrepHud();
    return;
  }
  // 정답!
  P.locked = true; P.correctSteps++; P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo);
  const gain = (P.step === 'paper' ? PREP_ROUND_PAPER_GAIN : PREP_ROUND_RIBBON_GAIN) + Math.min(56, (P.combo - 1) * 8);
  P.score += gain;
  audio.sfx(P.step === 'paper' ? 'wrap' : 'ribbon'); audio.sfx('combo', { combo: P.combo });
  showFloat(els.comboFloat, `+${gain}${P.combo >= 2 ? ` 🔥x${P.combo}` : ''}`, 'good');
  const box = P.box, u = box.userData;
  if (P.step === 'paper') {
    const tex = paperTexture(it.userData.val);
    u.paperMat.map = tex; u.paperMat.needsUpdate = true;
    u.bodyMat.map = tex; u.bodyMat.color.set('#ffffff'); u.bodyMat.needsUpdate = true;
    u.lidMat.map = tex; u.lidMat.color.set('#ffffff'); u.lidMat.needsUpdate = true;
    u.sheet.visible = true; u.sheet.position.y = u.topY + 1.25; u.sheet.rotation.y = 0.5;
    clearTrayWithPop();
    P.boxAnim = { phase: 'drop', t: 0, dur: 0.4 };
    P.pendingStep = 'ribbon';
  } else {
    const info = RIBBON_COLORS[it.userData.val];
    u.ribbonMat.color.set(info.hex); u.ribbonMat.emissive.set(info.hex);
    u.bands.visible = true;
    const [r1, r2, t1, t2] = u.bands.children; r1.scale.y = 0.02; r2.scale.x = 0.02; t1.scale.z = 0.02; t2.scale.x = 0.02;
    clearTrayWithPop();
    P.ribbonAnim = { t: 0, dur: 0.55, bowPopped: false };
    P.pendingStep = 'load';
  }
  updatePrepHud();
}

function loadGift() {
  const P = G.prep; if (G.state !== 'prep' || !P || P.locked || P.step !== 'load' || !P.box) return;
  P.locked = true; P.correctSteps++; P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo);
  const now = performance.now();
  const rt = (now - P.orderStart) / 1000; P.lastRoundTime = rt;
  const speedBonus = rt <= 4.0 ? 70 : rt <= 6 ? 45 : rt <= 9 ? 25 : 10;
  const comboBonus = Math.min(90, (P.combo - 1) * 10);
  const gain = 100 + speedBonus + comboBonus;
  P.score += gain;
  const order = P.orders[P.round];
  const slotIdx = P.round;
  const box = P.box; P.box = null;
  const from = box.position.clone(); const to = P.slotWorld[slotIdx].clone();
  P.flying.push(box);
  box.userData.fly = { t: 0, dur: 0.55, from, to, slotIdx, order };
  box.userData.hit.visible = false;
  els.prepPrompt.classList.add('hidden');
  audio.sfx('whoosh');
  showFloat(els.comboFloat, `+${gain}${P.combo >= 2 ? ` 🔥x${P.combo}` : ''}  ${rt <= 4 ? '⚡빠름!' : ''}`, 'good');
  updatePrepHud();
}

function finishFlying(box, fl) {
  const P = G.prep;
  const order = fl.order;
  // 썰매 위에 실제 포장한 선물 상자로 쌓기
  const gft = createPatternGift(order.paper, RIBBON_COLORS[order.ribbon].hex, 0.42);
  gft.position.copy(fl.to); gft.rotation.y = workshop.stackYaw; gft.scale.setScalar(0.01);
  gft.userData = { born: performance.now(), arrived: true };
  workshop.scene.add(gft); P.stackGifts.push(gft);
  workshop.scene.remove(box); disposeDeep(box);
  P.flying = P.flying.filter(b => b !== box);
  audio.sfx('land');
  prepSparks.burst(fl.to.x, fl.to.y + 0.3, fl.to.z, { count: 16, colors: ['#ffe066', '#ffd166', '#ffffff'], speed: 2.2, up: 1.6, size: 0.8, life: 0.6, gravity: 2.5 });
  P.loaded = P.round + 1;
  P.round++;
  if (P.round >= P.orders.length) finishPrep();
  else spawnOrderRound();
}

function finishPrep() {
  const P = G.prep; const now = performance.now();
  P.prepTime = Math.round(((now - P.startTime) / 1000) * 10) / 10;
  P.accuracy = P.correctSteps + P.wrongSteps > 0 ? P.correctSteps / (P.correctSteps + P.wrongSteps) : 1;
  P.accBonus = P.accuracy >= 0.92 ? 60 : P.accuracy >= 0.8 ? 30 : 0;
  P.boostMax = 100 + (P.accuracy >= 0.92 ? 50 : P.accuracy >= 0.8 ? 25 : 0);
  P.score += P.accBonus;
  updatePrepHud();
  // 출발 연출
  G.state = 'departing'; G.depart = { t: 0, burst: 0 };
  els.orderCard.classList.add('hidden'); els.prepPrompt.classList.add('hidden'); els.toast.classList.remove('show');
  showBanner('🚀 썰매 출발!', `${displayTargetsText()} · 준비 ${P.prepTime}초 · 정확도 ${Math.round(P.accuracy * 100)}%`, 1700);
  audio.sfx('depart'); audio.sfx('fanfare');
  prepSparks.burst(workshop.stackAnchor.getWorldPosition(new THREE.Vector3()).x, 3, workshop.stackAnchor.getWorldPosition(new THREE.Vector3()).z, { count: 60, colors: ['#ffe066', '#ff8c1a', '#ffffff', '#22ff88'], speed: 5, up: 4.5, size: 1.2, life: 1.1, gravity: 2.2 });
}
function displayTargetsText() { const P = G.prep; return `${P.orders.length}채 집 배달`; }

function enterDelivery() {
  const P = G.prep;
  const D = {
    pos: new THREE.Vector3(0, 28, 0), yaw: 0, pitch: 0, roll: 0, speed: 26,
    timeLeft: MAX_DELIVERY_TIME, score: 0, combo: 0, maxCombo: 0, delivered: 0,
    boost: P.boostMax, boostMax: P.boostMax, boosting: false,
    targets: P.orders.map(o => ({ houseIdx: o.houseIdx, child: o.child, wish: o.wish, styleIdx: o.styleIdx, order: o, done: false })),
    dropCool: 0, startTime: performance.now(), endTime: 0, trailAcc: 0, enterCool: 0
  };
  G.del = D; G.state = 'delivery';
  els.hudPrep.classList.add('hidden'); els.orderCard.classList.remove('hidden');
  els.hudDel.classList.remove('hidden'); els.hudInt.classList.add('hidden');
  els.aimPrompt.classList.add('hidden'); els.prepPrompt.classList.add('hidden');
  audio.setMusic('delivery');
  village.setMode('chase'); village.titleSleigh.visible = false;
  village.reset(D.targets.map(t => t.houseIdx));
  // 배달 썰매 + 싼 선물 싣기
  deliverySleigh.visible = true;
  const parent = village.scene;
  for (const c of [...deliverySleigh.userData.stackAnchor.children]) if (c.userData && c.userData.isStackGift) deliverySleigh.userData.stackAnchor.remove(c);
  const slotLocals = deliverySleigh.userData.stackLocal || null;
  D.targets.forEach((t, k) => {
    const gft = createPatternGift(t.order.paper, RIBBON_COLORS[t.order.ribbon].hex, 0.42);
    const layer = k >= 4 ? 1 : 0, col = k % 4;
    gft.position.set((col - 1.5) * 0.5, 0.36 + layer * 0.44, 0.1); gft.rotation.y = Math.PI;
    gft.userData.isStackGift = true; deliverySleigh.userData.stackAnchor.add(gft);
  });
  const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
  village.snapChase(D.pos, fwd);
  updateDropBtn(); updateTouchVisibility(); updateHudDelivery();
  showBanner('🎁 선물 배달 시작!', `빛기둥이 빛나는 ${D.targets.length}채 집 위에서 Enter / 🚪 들어가기!`, 1900);
}

// ═══════════════════════════════════════════════════════════════════════════
// 2단계 · 도시 비행 + 집 안 입장
// ═══════════════════════════════════════════════════════════════════════════
function pendingHouses() {
  const D = G.del; if (!D) return [];
  const out = [];
  for (const t of D.targets) if (!t.done) { const h = village.houses[t.houseIdx]; out.push({ t, h }); }
  return out;
}

function updateDelivery(dt, t, now) {
  const D = G.del; if (!D) return;
  if (G.entering) return;
  // 남은 시간
  D.timeLeft -= dt;
  if (D.timeLeft <= 0) { D.timeLeft = 0; timeUp(); return; }
  // 조종
  const keyLeft = keys.has('KeyA') || keys.has('ArrowLeft') || touch.left;
  const keyRight = keys.has('KeyD') || keys.has('ArrowRight') || touch.right;
  const keyUp = keys.has('KeyQ') || keys.has('ArrowUp') || touch.up;
  const keyDown = keys.has('ArrowDown') || touch.down;
  const boostKey = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.boost;
  const wantBoost = boostKey && D.boost > 0.5;
  D.boosting = wantBoost;
  if (wantBoost) { D.boost = Math.max(0, D.boost - dt * 24); } else { D.boost = Math.min(D.boostMax, D.boost + dt * 5.5); }
  // 목표(가장 가까운 남은 집)
  const pend = pendingHouses();
  let near = null, nd = Infinity;
  for (const p of pend) { const dx = p.h.x - D.pos.x, dz = p.h.z - D.pos.z; const d = Math.hypot(dx, dz); if (d < nd) { nd = d; near = p; } }
  // 목표 집 위에 가까워지면 살짝 감속해 들어가기 쉽게 (부스터 중엔 유지)
  if (!wantBoost && nd <= TARGET_RADIUS + 5) D.speed += (13 - D.speed) * Math.min(1, dt * 4.5);
  D.yaw += ((keyRight ? 1 : 0) - (keyLeft ? 1 : 0)) * dt * 1.95;
  const alt = ((keyUp ? 1 : 0) - (keyDown ? 1 : 0)) * dt * 15;
  D.pos.y = clamp(D.pos.y + alt, FLIGHT_MIN_Y, FLIGHT_MAX_Y);
  const targetSpeed = wantBoost ? 46 : (keys.has('KeyW') || keys.has('ArrowUp') ? 36 : (keys.has('KeyS') || keys.has('ArrowDown') ? 15 : D.speed));
  D.speed += (targetSpeed - D.speed) * Math.min(1, dt * 3.2);
  if (wantBoost && Math.random() < 0.25) audio.sfx('boost');
  D.roll += (((keyRight ? 1 : 0) - (keyLeft ? 1 : 0)) * 0.38 - D.roll) * Math.min(1, dt * 5);
  const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
  D.pos.addScaledVector(fwd, D.speed * dt);
  // 도시 경계
  const rXZ = Math.hypot(D.pos.x, D.pos.z);
  if (rXZ > ARENA_RADIUS) {
    const k = ARENA_RADIUS / rXZ; D.pos.x *= k; D.pos.z *= k;
    if (rXZ - ARENA_RADIUS > 0.01) { showToast(els.delToast, '도시 밖이에요! 빛기둥 쪽으로 돌아와요 🎄', true, 1300); }
  }
  // 썰매 자세 & 트레일
  deliverySleigh.position.copy(D.pos); deliverySleigh.position.y += Math.sin(t * 2.2) * 0.25;
  deliverySleigh.rotation.set(D.roll * 0.4 + Math.sin(t * 1.7) * 0.02, D.yaw, -D.roll);
  D.trailAcc -= dt;
  if (D.trailAcc <= 0) {
    D.trailAcc = 0.03;
    const back = tmpV1.copy(D.pos).addScaledVector(fwd, -1.4);
    village.sparks.spawn(back.x + (Math.random() - 0.5), back.y - 0.2, back.z + (Math.random() - 0.5), (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8, Math.random() < 0.5 ? '#ffe066' : '#fff3b0', 0.9 + Math.random() * 0.7, 0.7, 0.15, 0.55);
  }
  // 조준 링 & 안내
  const inRange = !!near && nd <= TARGET_RADIUS && D.pos.y >= TARGET_MIN_Y - 0.5;
  village.setRing(near ? near.h : null, inRange);
  G._near = near; G._nd = nd; G._inRange = inRange;
  els.aimPrompt.classList.toggle('hidden', !inRange);
  els.dropBtn.classList.toggle('ready', inRange);
  if (inRange) els.aimPrompt.innerHTML = `🚪 <b>Enter</b> / <b>🚪 버튼</b> — ${near.t.child}의 집으로 들어가기!`;
  // HUD
  updateHudDelivery();
  if (now - (G._lastHud || 0) > 90) { G._lastHud = now; updateCompassAndGuide(pend, nd, near); drawRadar(pend, inRange); }
}

function tryEnterHouse() {
  const D = G.del; if (G.state !== 'delivery' || !D || G.entering) return;
  // 버튼 탭 지연을 감안해 초록 링 반경보다 조금 너그럽게 허용
  const near = G._near;
  const ok = near && G._nd <= TARGET_RADIUS + 6 && D.pos.y >= TARGET_MIN_Y - 2;
  if (!ok) {
    showToast(els.delToast, '빛기둥이 빛나는 집 위(초록 링)에서 들어갈 수 있어요!', true, 1300);
    return;
  }
  enterHouse(near.t.houseIdx);
}

const tmpV1 = new THREE.Vector3();
async function enterHouse(houseIdx) {
  if (G.state !== 'delivery' || G.entering) return;
  const D = G.del; const tgt = D.targets.find(x => x.houseIdx === houseIdx && !x.done); if (!tgt) return;
  G.entering = true;
  audio.sfx('door'); audio.sfx('click');
  fadeOn(true);
  await sleep(240);
  G.interior = { houseIdx, child: tgt.child, wish: tgt.wish, order: tgt.order, enteredAt: performance.now(), placed: false, inZone: false, wasInZone: false, exiting: false, autoExitAt: 0 };
  const sty = CHILD_STYLES[tgt.styleIdx % CHILD_STYLES.length];
  interior.enter({ wall: sty.wall, blanket: sty.blanket, hair: sty.hair });
  interior.resize(window.innerWidth / window.innerHeight);
  G.state = 'interior';
  G.entering = false;
  els.hudDel.classList.add('hidden'); els.aimPrompt.classList.add('hidden'); els.dropBtn.classList.remove('ready');
  els.hudInt.classList.remove('hidden');
  els.intHouse.textContent = `🏠 ${tgt.child}네 집 · ${village.houses[houseIdx].name}`;
  els.intWish.textContent = tgt.wish;
  els.intCombo.textContent = D.combo;
  els.intPrompt.textContent = '🚶 트리 앞 빛나는 곳으로 걸어가서 선물을 놓아요!';
  els.intPrompt.classList.remove('done', 'inzone');
  audio.setMusic('title');
  updateDropBtn(); updateTouchVisibility();
  els.intFloat.classList.remove('show');
  fadeOn(false);
}

function updateInterior(dt, t, now) {
  const I = G.interior; if (!I) return;
  const s = interior.santa.position;
  let mx = 0, mz = 0;
  if (!I.exiting) {
    if (keys.has('KeyW') || keys.has('ArrowUp') || touch.up) mz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown') || touch.down) mz += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight') || touch.right) mx += 1;
  }
  const moving = (mx !== 0 || mz !== 0);
  interior.walkMoving = moving;
  if (moving) {
    const len = Math.hypot(mx, mz); mx /= len; mz /= len;
    const sp = 4.4;
    s.x = clamp(s.x + mx * sp * dt, -4.9, 4.9);
    s.z = clamp(s.z + mz * sp * dt, -3.15, 3.35);
    const ty = Math.atan2(mx, mz);
    let diff = ty - interior.santa.rotation.y; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    interior.santa.rotation.y += diff * Math.min(1, dt * 12);
  }
  const dist = Math.hypot(s.x - interior.zone.x, s.z - interior.zone.z);
  const inZone = dist <= interior.zone.r;
  I.inZone = inZone; I.dist = dist;
  interior.update(dt, t);
  if (!I.placed) {
    if (inZone) {
      if (!I.wasInZone) { I.wasInZone = true; audio.sfx('hover'); }
      els.intPrompt.textContent = '🎁 Space 또는 놓기 버튼 — 선물을 트리 밑에 놓기!';
      els.intPrompt.classList.add('inzone'); els.intPrompt.classList.remove('done');
    } else {
      els.intPrompt.textContent = '🚶 트리 앞 빛나는 곳으로 걸어가서 선물을 놓아요!';
      els.intPrompt.classList.remove('inzone', 'done');
    }
  } else {
    if (!I.autoExitAt) I.autoExitAt = now + 4200;
    if (now >= I.autoExitAt && !I.exiting) exitHouse();
  }
  els.dropBtn.classList.toggle('ready', !I.placed && inZone);
}

function placeGift() {
  const I = G.interior; if (!I || G.state !== 'interior' || I.placed || I.exiting) return;
  if (!I.inZone) { showFloat(els.intFloat, '빛나는 곳으로 더 가까이!', 'bad'); return; }
  const D = G.del; const o = I.order;
  I.placed = true; I.placedAt = performance.now();
  interior.placeGift(o.paper, RIBBON_COLORS[o.ribbon].hex);
  // 트리 쪽 바라보기
  interior.santa.rotation.y = Math.atan2(interior.zone.x - interior.santa.position.x, interior.zone.z - interior.santa.position.z);
  audio.sfx('land'); setTimeout(() => { try { audio.sfx('bell'); } catch (e) { } }, 160);
  D.combo++; D.maxCombo = Math.max(D.maxCombo, D.combo);
  const fast = (I.placedAt - I.enteredAt) / 1000 <= 8;
  const gain = 200 + Math.min(10, D.combo - 1) * 25 + (fast ? 50 : 0);
  D.score += gain; D.delivered++;
  D.targets.find(x => x.houseIdx === I.houseIdx).done = true;
  village.markDone(I.houseIdx);
  els.intCombo.textContent = D.combo;
  showFloat(els.intFloat, `+${gain}${fast ? ' ✨신속 배달!' : ''}${D.combo >= 2 ? ` 🔥x${D.combo}` : ''}`, 'good');
  els.intPrompt.textContent = `💤 ${dispName(I.child)}는 쿨쿨 자고 있어요... 🚪 Enter / 나가기 버튼으로 다음 집으로!`;
  els.intPrompt.classList.add('done'); els.intPrompt.classList.remove('inzone');
  updateDropBtn(); updateHudDelivery();
}

function exitHouse() {
  const I = G.interior; if (!I || I.exiting || G.state !== 'interior') return;
  I.exiting = true; audio.sfx('door');
  fadeOn(true);
  const houseIdx = I.houseIdx;
  setTimeout(() => {
    const D = G.del;
    els.hudInt.classList.add('hidden'); els.intFloat.classList.remove('show');
    G.interior = null;
    const h = village.houses[houseIdx];
    D.pos.set(h.x, 28, h.z); D.speed = 26; D.roll = 0;
    const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
    village.snapChase(D.pos, fwd);
    audio.setMusic('delivery');
    if (D.delivered >= D.targets.length) {
      G.state = 'delivery';
      finishDelivery();
      fadeOn(false);
      return;
    }
    G.state = 'delivery';
    els.hudDel.classList.remove('hidden');
    els.aimPrompt.classList.add('hidden'); els.dropBtn.classList.remove('ready');
    updateDropBtn(); updateTouchVisibility(); updateHudDelivery();
    showBanner('다음 집으로!', `남은 집 ${D.targets.length - D.delivered}채 · 빛기둥을 따라가요!`, 1400);
    fadeOn(false);
  }, 260);
}

function timeUp() {
  if (G.state !== 'delivery') return;
  G.state = 'timeup'; G.del.endTime = performance.now();
  audio.setMusic('off'); audio.sfx('miss');
  village.setRing(null, false); els.aimPrompt.classList.add('hidden');
  els.hudDel.classList.add('hidden'); els.touchControls.classList.add('hidden');
  const D = G.del; const P = G.prep;
  G.result = { total: 0, prepScore: P.score, deliveryScore: D.score, comboBonus: 0, timeBonus: 0, prepTime: P.prepTime, deliveryTime: Math.round((MAX_DELIVERY_TIME) * 10) / 10, accuracy: P.accuracy, maxCombo: Math.max(P.maxCombo, D.maxCombo), houses: D.targets.length, delivered: D.delivered, timeUp: true };
  els.rcTitle.textContent = '⏰ 시간 초과!'; els.rcSub.textContent = `${D.delivered}/${D.targets.length}채 집에 배달했어요 · 다시 도전!`;
  fillResult(); els.screenClear.classList.remove('hidden'); els.btnRegister.classList.add('hidden'); els.autoReg.parentElement.style.display = 'none';
  village.setMode('title');
}

function finishDelivery() {
  const D = G.del, P = G.prep;
  D.endTime = performance.now();
  G.state = 'clear';
  audio.setMusic('off'); audio.sfx('fanfare');
  const comboBonus = Math.max(P.maxCombo, D.maxCombo) * 15;
  const timeBonus = Math.floor(D.timeLeft) * 4;
  const total = P.score + D.score + comboBonus + timeBonus;
  const deliveryTime = Math.round((MAX_DELIVERY_TIME - D.timeLeft) * 10) / 10;
  G.result = { total, prepScore: P.score, deliveryScore: D.score, comboBonus, timeBonus, prepTime: P.prepTime, deliveryTime: Math.max(1, deliveryTime), accuracy: P.accuracy, maxCombo: Math.max(P.maxCombo, D.maxCombo), houses: D.targets.length, delivered: D.delivered, timeUp: false };
  G.registered = false; G.registeredRank = null;
  village.setRing(null, false); els.aimPrompt.classList.add('hidden');
  els.hudDel.classList.add('hidden'); els.touchControls.classList.add('hidden');
  deliverySleigh.visible = true;
  els.rcTitle.textContent = '🎄 모든 집에 선물을 배달했어요!';
  els.rcSub.textContent = `메리 크리스마스! ${D.targets.length}채 집 아이들이 행복한 꿈을 꿔요 💤`;
  els.btnRegister.classList.remove('hidden'); els.autoReg.parentElement.style.display = '';
  fillResult();
  writeNickToClear();
  els.rcStatus.textContent = '';
  els.screenClear.classList.remove('hidden');
  G.fw = { t: 0, next: 0 };
  village.setMode('title');
  // 불꽃놀이
  audio.sfx('firework');
  if (els.autoReg.checked) setTimeout(() => registerScore(false), 450);
}

function fillResult() {
  const r = G.result;
  els.rcTotal.textContent = r.total.toLocaleString();
  els.rcPrep.textContent = r.prepScore.toLocaleString();
  els.rcDeliv.textContent = r.deliveryScore.toLocaleString();
  els.rcCombo.textContent = r.comboBonus.toLocaleString();
  els.rcTime.textContent = r.timeBonus.toLocaleString();
  els.rcPrepTime.textContent = `${r.prepTime}초`;
  els.rcDelivTime.textContent = `${r.deliveryTime}초`;
  els.rcAcc.textContent = `${Math.round(r.accuracy * 100)}%`;
  els.rcMaxCombo.textContent = r.maxCombo;
}

// ── HUD 갱신 ──
function updatePrepHud() {
  const P = G.prep; if (!P) return;
  els.prepTimer.textContent = ((performance.now() - P.startTime) / 1000).toFixed(1);
  els.prepScore.textContent = P.score;
  els.prepCombo.textContent = P.combo;
  els.prepBar.style.width = `${Math.min(100, (P.correctSteps / (P.orders.length * 3)) * 100)}%`;
  els.prepCount.textContent = `${P.loaded} / ${P.orders.length}`;
  const stepMap = { paper: 0, ribbon: 1, load: 2 };
  els.ocSteps.querySelectorAll('.oc-step').forEach(el => { const i = stepMap[el.dataset.step]; el.classList.toggle('active', i === stepMap[P.step]); el.classList.toggle('done', i < stepMap[P.step] || (i === 2 && P.loaded > P.round)); });
}
function updateOrderCard(order) {
  const disp = dispName(order.child);
  els.ocHouse.textContent = `${G.prep.round + 1}번째 손님 · ${order.child}네 집 (${village.houses[order.houseIdx].name})`;
  els.ocWish.textContent = `🎁 ${disp}의 소원: ${order.wish}`;
  const ctx = els.ocPaperSwatch.getContext('2d'); drawPattern(ctx, PAPER_DEFS[order.paper], 40);
  els.ocPaperName.textContent = PAPER_DEFS[order.paper].name;
  els.ocRibSwatch.style.background = RIBBON_COLORS[order.ribbon].hex;
  els.ocRibName.textContent = RIBBON_COLORS[order.ribbon].name;
}
function setOrderHint(step) {
  const hints = {
    paper: '① 주문 카드와 같은 포장지를 클릭·탭! <span class="kbdhint"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></span>',
    ribbon: '② 주문 카드와 같은 색 리본을 클릭·탭! <span class="kbdhint"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></span>',
    load: '③ 완성된 선물을 클릭해서 썰매에 싣기! <span class="kbdhint"><kbd>Space</kbd></span>'
  };
  els.ocHint.innerHTML = hints[step];
}
function updateHudDelivery() {
  const D = G.del; if (!D) return;
  els.delScore.textContent = D.score;
  const tot = D.targets.length;
  els.delHouses.textContent = `${D.delivered}/${tot}`;
  els.delCombo.textContent = D.combo;
  const m = Math.floor(D.timeLeft / 60), s = Math.floor(D.timeLeft % 60);
  els.delTimer.textContent = `${m}:${String(s).padStart(2, '0')}`;
  els.delTimer.parentElement.classList.toggle('low', D.timeLeft <= 20);
  els.boostBar.style.width = `${(D.boost / D.boostMax) * 100}%`;
  els.boostBar.classList.toggle('active', D.boosting);
}
function updateDropBtn() {
  const inInt = G.state === 'interior';
  els.boostBtn.classList.toggle('hidden', inInt);
  if (inInt) {
    const placed = G.interior && G.interior.placed;
    els.dropBtnIcon.textContent = placed ? '🚪' : '🎁';
    els.dropBtnLabel.textContent = placed ? '나가기' : '놓기';
    els.dropBtn.classList.toggle('ready', !placed && G.interior && G.interior.inZone);
  } else {
    els.dropBtnIcon.textContent = '🚪';
    els.dropBtnLabel.textContent = '들어가기';
  }
}
function updateTouchVisibility() {
  const show = isTouch() && (G.state === 'delivery' || G.state === 'interior');
  els.touchControls.classList.toggle('hidden', !show);
}

// 나침반 · 거리 안내 · 레이더
function buildCompass() {
  els.compassTrack.innerHTML = '';
  compassDots = village.houses.map(h => {
    const d = document.createElement('span'); d.className = 'compass-dot'; d.style.display = 'none'; els.compassTrack.appendChild(d); return d;
  });
}
function updateCompassAndGuide(pend, nd, near) {
  const D = G.del; if (!D) return;
  const pendingIdx = new Set(pend.map(p => p.h.index));
  for (let i = 0; i < compassDots.length; i++) compassDots[i].style.display = pendingIdx.has(i) ? 'block' : 'none';
  const camYaw = village.camera.rotation.y;
  let c = 0; for (let i = compassDots.length - 1; i >= 0; i--) { const h = village.houses[i]; if (!pendingIdx.has(i)) continue; const d = compassDots[i];
    const a = Math.atan2(h.x - D.pos.x, h.z - D.pos.z) - (D.yaw + Math.PI);
    const rel = angleDiff(a, 0); const deg = rel * 180 / Math.PI;
    if (Math.abs(deg) <= 80) { d.style.left = `${50 + (deg / 80) * 46}%`; d.style.opacity = 1; d.textContent = h.index === (near ? near.h.index : -1) ? '🎯' : '🏠'; c++; } else d.style.display = 'none';
  }
  const frameR = village.camera.aspect > 1.6 ? 1 : 0.9;
  if (near && G._nd !== undefined) {
    els.targetGuide.textContent = `${G._inRange ? '🚪' : '🏠'} ${dispName(near.t.child)}의 집 (${near.h.name}) · ${Math.round(nd)}m · 남은 집 ${pend.length}채`;
    els.targetGuide.classList.toggle('near', !!G._inRange);
  } else els.targetGuide.textContent = '🏠 남은 집을 찾는 중...';
}

function drawRadar(pend, inRange) {
  const D = G.del; const cv = els.radar; const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height; const cx = W / 2, cy = H / 2, R = W / 2 - 8;
  ctx.clearRect(0, 0, W, H);
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = 'rgba(6,12,30,0.72)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(150,180,255,0.55)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(150,180,255,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  const range = 230;
  const toXY = (wx, wz) => { const dx = wx - D.pos.x, dz = wz - D.pos.z; const s = Math.sin(D.yaw), c = Math.cos(D.yaw); const rx = dx * c - dz * s, rz = dx * s + dz * c; const px = clamp(rx / range, -1, 1) * R, py = clamp(rz / range, -1, 1) * R; return [cx + px, cy + py]; };
  for (const p of pend) {
    const [px, py] = toXY(p.h.x, p.h.z);
    const isNear = G._near && p.h.index === G._near.h.index;
    ctx.beginPath(); ctx.arc(px, py, isNear ? 8 : 5.5, 0, Math.PI * 2);
    ctx.fillStyle = isNear ? (inRange ? '#22ff88' : '#ffcc33') : '#ff6b6b'; ctx.fill();
    if (isNear) { ctx.strokeStyle = 'rgba(34,255,136,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 중앙 광장
  const [ox, oy] = toXY(0, 0); ctx.beginPath(); ctx.arc(ox, oy, 3, 0, Math.PI * 2); ctx.fillStyle = '#8ac926'; ctx.fill();
  // 북쪽 표시
  ctx.fillStyle = '#cfe0ff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  const nx = cx + Math.sin(-D.yaw + Math.PI) * 0; ctx.fillText('N', cx, 20);
  // 내 썰매
  ctx.beginPath(); const fx = Math.sin(D.yaw), fz = Math.cos(D.yaw);
  ctx.moveTo(cx, cy - 12); ctx.lineTo(cx - 8, cy + 9); ctx.lineTo(cx, cy + 4); ctx.lineTo(cx + 8, cy + 9); ctx.closePath();
  ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 2; ctx.stroke();
}

// ── 플로팅 텍스트/토스트/배너/페이드 ──
function showFloat(el, text, kind) {
  el.textContent = text; el.classList.remove('show', 'good', 'bad');
  void el.offsetWidth;
  el.classList.add('show'); if (kind) el.classList.add(kind);
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 950);
}
function showToast(el, text, info, ms = 1600) {
  el.textContent = text; el.classList.toggle('info', !!info); el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), ms);
}
let bannerTimer = null;
function showBanner(title, sub, ms = 1600) {
  els.bannerTitle.textContent = title; els.bannerSub.textContent = sub || '';
  els.banner.classList.remove('hidden'); els.banner.classList.remove('show'); void els.banner.offsetWidth; els.banner.classList.add('show');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { els.banner.classList.remove('show'); setTimeout(() => els.banner.classList.add('hidden'), 260); }, ms);
}
function fadeOn(on) { els.fade.classList.toggle('on', !!on); }

// ═══════════════════════════════════════════════════════════════════════════
// 리더보드
// ═══════════════════════════════════════════════════════════════════════════
function writeNickToClear() { if (els.nickClear) els.nickClear.value = G.nick; }

async function registerScore(manual) {
  if (!G.result || G.result.timeUp) { if (manual) { showToast(els.toast, '시간 초과 기록은 등록할 수 없어요', false, 1400); } return; }
  if (G.registered) { if (manual) openLb('clear'); return; }
  const nick = ((manual ? els.nickClear.value : (els.nickClear.value || G.nick)) || '').trim().slice(0, 16);
  if (!nick) { els.rcStatus.textContent = '닉네임을 입력해 주세요!'; els.nickClear.focus(); return; }
  G.nick = nick; localStorage.setItem('santa_nick', nick);
  const r = G.result;
  const body = { nickname: nick, score: r.total, prepScore: r.prepScore, deliveryScore: r.deliveryScore, bonusScore: r.comboBonus + r.timeBonus, prepTime: r.prepTime, deliveryTime: r.deliveryTime, houses: r.houses, combo: r.maxCombo, accuracy: Math.round(r.accuracy * 100) / 100 };
  els.rcStatus.textContent = '등록 중...';
  try {
    const res = await fetch('/api/leaderboard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (res.ok && data.ok) {
      G.registered = true; G.registeredRank = data.rank;
      els.rcStatus.textContent = `🎉 ${data.rank}위로 등록됐어요! (총 ${data.totalPlayers ?? data.total ?? ''}명의 산타)`;
      audio.sfx('fanfare');
      refreshTitleBest();
    } else { els.rcStatus.textContent = data.error || '등록에 실패했어요. 잠시 후 다시 시도해 주세요.'; }
  } catch (e) { els.rcStatus.textContent = '서버에 연결할 수 없어요. 다시 시도해 주세요.'; }
}

let lbData = null;
async function openLb(from) {
  G.lbReturn = from; G.lbOpen = true;
  els.screenLb.classList.remove('hidden');
  els.lbList.innerHTML = ''; els.lbEmpty.classList.add('hidden'); els.lbFoot.textContent = '불러오는 중...';
  try {
    const res = await fetch('/api/leaderboard?limit=50', { cache: 'no-store' }); lbData = await res.json();
    renderLb(lbData.entries || []);
  } catch (e) { els.lbFoot.textContent = '순위표를 불러오지 못했어요.'; }
}
function closeLb() { G.lbOpen = false; els.screenLb.classList.add('hidden'); }
function renderLb(entries) {
  els.lbList.innerHTML = '';
  if (!entries.length) { els.lbEmpty.classList.remove('hidden'); els.lbFoot.textContent = ''; return; }
  const medals = ['🥇', '🥈', '🥉'];
  for (const e of entries) {
    const row = document.createElement('div'); row.className = 'lb-row' + (G.registered && e.nickname === G.nick ? ' me' : '');
    row.innerHTML = `<span class="rk">${medals[e.rank - 1] || e.rank}</span><span class="nk">${escapeHtml(e.nickname)}</span><span class="sc">${e.score.toLocaleString()}</span><span>${e.prepTime}초</span><span>${e.deliveryTime}초</span><span>x${e.combo}</span>`;
    els.lbList.appendChild(row);
  }
  els.lbFoot.textContent = `총 ${entries.length}명의 산타 · 최고 ${entries[0].score.toLocaleString()}점`;
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
async function refreshTitleBest() {
  try {
    const res = await fetch('/api/leaderboard?limit=3', { cache: 'no-store' }); const data = await res.json();
    if (data.entries && data.entries.length) { const t = data.entries[0]; els.titleBest.innerHTML = `🏆 최고 기록: <b>${escapeHtml(t.nickname)}</b> — ${t.score.toLocaleString()}점 (총 ${data.total || data.entries.length}명)`; }
    else els.titleBest.textContent = '🎁 아직 기록이 없어요 — 첫 번째 산타가 되어 보세요!';
  } catch (e) { els.titleBest.textContent = ''; }
}

function backToTitle() {
  audio.setMusic('title');
  G.state = 'title'; G.prep = null; G.del = null; G.interior = null; G.result = null; G.registered = false; G.entering = false;
  deliverySleigh.visible = false;
  els.screenClear.classList.add('hidden'); els.hudPrep.classList.add('hidden'); els.hudDel.classList.add('hidden'); els.hudInt.classList.add('hidden');
  els.screenTitle.classList.remove('hidden'); els.touchControls.classList.add('hidden');
  els.orderCard.classList.remove('hidden');
  els.banner.classList.add('hidden');
  village.titleSleigh.visible = true; village.setMode('title');
  const t8 = pickSpreadTargets(8); village.setTargets(t8);
  village.setRing(null, false); village.sparks.clear();
  els.nickTitle.value = G.nick;
  refreshTitleBest();
  fadeOn(false);
}

// ═══════════════════════════════════════════════════════════════════════════
// 메인 루프
// ═══════════════════════════════════════════════════════════════════════════
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  const t = now / 1000; clock.t = t;
  if (G.state === 'title' || G.state === 'clear' || G.state === 'timeup') {
    village.setMode('title');
    updateTitleSleigh(dt, t);
    village.update(dt, t, village.camera);
    village.updateCamera(dt, t, null, null);
    if (G.state === 'clear') updateFireworks(dt, t);
    syncDroneCamera(village.camera);
    renderer.render(village.scene, village.camera);
  } else if (G.state === 'prep' || G.state === 'departing') {
    workshop.update(dt, t);
    updatePrep(dt, t, now);
    prepSparks.update(dt);
    renderer.render(workshop.scene, workshop.camera);
  } else if (G.state === 'delivery') {
    updateDelivery(dt, t, now);
    if (G.state === 'delivery') {
      const D = G.del; const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
      village.update(dt, t, village.camera);
      village.updateCamera(dt, t, D.pos, fwd);
      syncDroneCamera(village.camera);
      renderer.render(village.scene, village.camera);
    }
  } else if (G.state === 'interior') {
    updateInterior(dt, t, now);
    renderer.render(interior.scene, interior.camera);
  }
  if (G.state === 'prep') els.prepTimer.textContent = ((now - G.prep.startTime) / 1000).toFixed(1);
}

// 스치기(드론) 카메라 보정: 카메라가 썰매 뒤를 따라가되 아래·뒤로 과하게 파묻히지 않게
function syncDroneCamera(cam) {
  // (village.updateCamera가 이미 처리) — fov 부스트 표현
  const D = G.del;
  if (G.state === 'delivery' && D) {
    const targetFov = D.boosting ? 66 : 58;
    cam.fov += (targetFov - cam.fov) * 0.12; cam.updateProjectionMatrix();
  } else if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); }
}

function updateTitleSleigh(dt, t) {
  const sl = village.titleSleigh; if (!sl.visible) return;
  const a = t * 0.12;
  const R = 52;
  sl.position.set(Math.sin(a) * R, 30 + Math.sin(t * 0.5) * 2.5, Math.cos(a) * R);
  sl.rotation.y = a + Math.PI / 2; sl.rotation.z = 0.12; sl.rotation.x = -0.04;
  if (Math.random() < 0.4) village.sparks.spawn(sl.position.x + (Math.random() - 0.5) * 1.4, sl.position.y - 0.3, sl.position.z + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6, Math.random() < 0.5 ? '#ffe066' : '#fff3b0', 0.9 + Math.random() * 0.7, 0.7, 0.1, 0.7);
}

function updateFireworks(dt, t) {
  G.fw.t += dt;
  if (G.fw.t >= G.fw.next) {
    G.fw.next = G.fw.t + 0.32;
    const D = G.del; const cx = D ? D.pos.x : 0, cz = D ? D.pos.z : 0;
    const col = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#c77dff', '#ff924c', '#ffffff'][Math.floor(Math.random() * 7)];
    const x = cx + (Math.random() - 0.5) * 70, y = 22 + Math.random() * 26, z = cz + (Math.random() - 0.5) * 70;
    for (let i = 0; i < 46; i++) {
      const u = Math.random() * 2 - 1, ph = Math.random() * Math.PI * 2, sp = 5 + Math.random() * 5.5, r = Math.sqrt(1 - u * u);
      village.sparks.spawn(x, y, z, Math.cos(ph) * r * sp, u * sp, Math.sin(ph) * r * sp, Math.random() < 0.5 ? col : '#fff3b0', 1.2 + Math.random() * 0.9, 2.2, 0.55, 0.35);
    }
    if (Math.random() < 0.5) audio.sfx('firework');
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 1단계 업데이트 (포장지 덮기 → 접기 → 리본 → 싣기)
// ═══════════════════════════════════════════════════════════════════════════
function updatePrep(dt, t, now) {
  const P = G.prep; if (!P) return;
  if (G.state === 'departing') {
    const dep = G.depart; dep.t += dt;
    const u = Math.min(1, dep.t / 1.25); const e = easeOutCubic(u);
    workshop.sleigh.position.y = workshop.SLEIGH_HOME.y + e * 4.2;
    workshop.sleigh.position.x = workshop.SLEIGH_HOME.x - e * 1.2;
    workshop.sleigh.rotation.x = -e * 0.12;
    if (u >= 1 && !dep.done) { dep.done = true; enterDelivery(); }
    return;
  }
  // 배달 중인 상자 날아가기
  for (const box of [...P.flying]) {
    const fl = box.userData.fly; if (!fl) continue;
    fl.t += dt; const u = Math.min(1, fl.t / fl.dur); const e = easeOutCubic(u);
    box.position.lerpVectors(fl.from, fl.to, e);
    box.position.y += Math.sin(u * Math.PI) * 2.2;
    box.rotation.y += dt * 6; box.rotation.x += dt * 2.5;
    box.scale.setScalar(lerp(1, 0.42 / 1.3, e) * 1.3);
    if (Math.random() < 0.7) prepSparks.spawn(box.position.x + (Math.random() - 0.5), box.position.y + (Math.random() - 0.5), box.position.z + (Math.random() - 0.5), 0, 0.3, 0, '#ffe066', 0.7, 0.7, 0.2, 0.45);
    if (u >= 1) finishFlying(box, fl);
  }
  // 썰매 위에 쌓인 선물 팝
  for (const gft of P.stackGifts) {
    const a = (now - gft.userData.born) / 1000;
    if (a < 0.35) gft.scale.setScalar(easeOutBack(a / 0.35));
    gft.position.y += (fl0(gft) - gft.position.y) * 0.25; // 유지
    gft.rotation.z = Math.sin(t * 2 + gft.userData.born) * 0.02;
  }
  // 트레이 아이템 (사라지는 것 정리)
  for (const it of [...P.tray]) {
    const u = it.userData;
    if (!u.alive) {
      const lt = now - (u.leaveT || now); const k = Math.min(1, lt / 200);
      it.scale.setScalar(Math.max(0.01, (1 - k) * 1.1)); it.position.y += dt * 3.2; it.rotation.y += dt * 4;
      if (k >= 1) { workshop.scene.remove(it); disposeDeep(it); P.tray = P.tray.filter(x => x !== it); }
      continue;
    }
    const age = (now - u.born) / 1000;
    const pop = age < 0.26 ? easeOutBack(age / 0.26) : 1;
    const isPaper = u.kind === 'paper';
    const home = u.home; const baseY = home.y + (isPaper ? 0.64 : 0);
    let x = home.x, y = baseY + Math.sin(t * 2.1 + u.idx * 2.1) * 0.05, sc = pop;
    let rz = 0;
    if (now < u.shakeUntil) { x += Math.sin(now * 0.06) * 0.12; rz = Math.sin(now * 0.05) * 0.12; }
    if (now < u.wrongUntil) sc *= 0.88;
    if (G.hoverIdx === u.idx && !P.locked) sc *= 1.1;
    it.position.set(x, y, home.z);
    it.rotation.y = Math.sin(t * 1.3 + u.idx * 1.9) * 0.09;
    it.scale.setScalar(sc);
    if (isPaper) it.rotation.z = rz; else it.rotation.z = rz;
    it.rotation.x = isPaper ? -0.22 : 0;
  }
  // 상자 등장/포장 애니메이션
  const box = P.box;
  if (box) {
    const u = box.userData; const home = workshop.getBoxHome();
    const age = (now - u.born) / 1000;
    const pop = age < 0.28 ? easeOutBack(age / 0.28) : 1;
    if (P.boxAnim) {
      const ba = P.boxAnim; ba.t += dt;
      if (ba.phase === 'drop') {
        const k = Math.min(1, ba.t / ba.dur);
        u.sheet.position.y = lerp(u.topY + 1.25, u.topY + 0.05, k * k);
        u.sheet.rotation.y += dt * 3.2;
        if (k >= 1) {
          u.sheet.visible = false; u.tape.visible = false;
          u.tabL.visible = true; u.tabR.visible = true; u.tabL.rotation.z = 1.15; u.tabR.rotation.z = -1.15;
          ba.phase = 'fold'; ba.t = 0; ba.dur = 0.3;
          audio.sfx('wrap');
          for (let i = 0; i < 12; i++) prepSparks.spawn(home.x + (Math.random() - 0.5) * 1.6, home.y + 1.1 + Math.random() * 0.4, home.z + (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2, '#ffe066', 0.9, 0.9, 0.3, 0.5);
        }
      } else if (ba.phase === 'fold') {
        const k = Math.min(1, ba.t / ba.dur); const e = easeOutCubic(k);
        u.tabL.rotation.z = lerp(1.15, 0, e); u.tabR.rotation.z = -lerp(1.15, 0, e);
        if (k >= 1) {
          u.tabL.visible = false; u.tabR.visible = false; P.boxAnim = null;
          P.step = P.pendingStep; P.locked = false;
          const order = P.orders[P.round];
          spawnTray('ribbon', order.ribbonOpts, order.ribbon);
          setOrderHint('ribbon'); P.orderStart = now; updatePrepHud();
        }
      }
    } else if (P.ribbonAnim) {
      const ra = P.ribbonAnim; ra.t += dt; const k = Math.min(1, ra.t / ra.dur);
      const [r1, r2, t1, t2] = u.bands.children;
      const k1 = easeOutCubic(Math.min(1, k / 0.5)), k2 = easeOutCubic(Math.min(1, Math.max(0, (k - 0.12) / 0.5)));
      r1.scale.y = Math.max(0.02, k1); r2.scale.x = Math.max(0.02, k2);
      t1.scale.z = Math.max(0.02, k1); t2.scale.x = Math.max(0.02, k2);
      if (k >= 0.55 && !ra.bowPopped) { ra.bowPopped = true; u.bow.visible = true; u.bow.scale.setScalar(0.01); audio.sfx('ribbon'); }
      if (ra.bowPopped) { const kb = Math.min(1, (k - 0.55) / 0.45); u.bow.scale.setScalar(Math.max(0.01, easeOutBack(kb))); }
      if (k >= 1) {
        P.ribbonAnim = null; P.step = P.pendingStep; P.locked = false;
        setOrderHint('load'); updatePrepHud();
        els.prepPrompt.classList.remove('hidden');
        audio.sfx('bell');
      }
    }
    // 상자 위치/기본 모션
    if (P.step === 'load' && !P.boxAnim && !P.ribbonAnim) {
      box.position.set(home.x, home.y + 0.12 + Math.sin(t * 3.2) * 0.07, home.z);
      box.rotation.y = Math.sin(t * 1.7) * 0.4;
      u.ringGlow.material.opacity = 0.5 + Math.sin(t * 5) * 0.22;
    } else {
      box.position.set(home.x, home.y + Math.sin(t * 1.8) * 0.02, home.z);
      box.rotation.y = Math.sin(t * 0.8) * 0.12;
      u.ringGlow.material.opacity = P.step === 'load' ? 0.5 : 0;
    }
    box.scale.setScalar(pop);
  }
  if (P.step === 'paper' || P.step === 'ribbon') { /* hint already set at spawn/spawnTray */ }
  if (P.step === 'paper' && els.ocHint.dataset.step !== 'paper') { setOrderHint('paper'); els.ocHint.dataset.step = 'paper'; }
  if (P.step === 'ribbon' && els.ocHint.dataset.step !== 'ribbon') { setOrderHint('ribbon'); els.ocHint.dataset.step = 'ribbon'; }
  if (P.step === 'load' && els.ocHint.dataset.step !== 'load') { setOrderHint('load'); els.ocHint.dataset.step = 'load'; }
}
function fl0(g) { return g.userData.baseY ?? (g.userData.baseY = g.position.y); }

// ═══════════════════════════════════════════════════════════════════════════
// 테스트 훅 (읽기 전용)
// ═══════════════════════════════════════════════════════════════════════════
function toScreen(v, cam) {
  const p = v.clone().project(cam); const w = window.innerWidth, h = window.innerHeight;
  return { x: Math.round((p.x * 0.5 + 0.5) * w), y: Math.round((-p.y * 0.5 + 0.5) * h), z: Math.round(p.z * 1000) / 1000 };
}
window.__santa = {
  snapshot() {
    const P = G.prep, D = G.del, I = G.interior;
    const cam = camFor();
    const hudPrep = !els.hudPrep.classList.contains('hidden'), hudDel = !els.hudDel.classList.contains('hidden'), hudInt = !els.hudInt.classList.contains('hidden');
    return {
      state: G.state, nick: G.nick, entering: G.entering,
      screen: { prep: hudPrep, delivery: hudDel, interior: hudInt, clear: !els.screenClear.classList.contains('hidden'), lb: !els.screenLb.classList.contains('hidden'), title: !els.screenTitle.classList.contains('hidden'), touch: !els.touchControls.classList.contains('hidden') },
      prep: P ? {
        round: P.round, total: P.orders.length, step: P.step, score: P.score, combo: P.combo, maxCombo: P.maxCombo, correctSteps: P.correctSteps, wrongSteps: P.wrongSteps, locked: P.locked,
        prepTime: P.prepTime, accuracy: P.accuracy, loaded: P.loaded, stacked: P.stackGifts.length, flying: P.flying.length,
        anim: P.boxAnim ? P.boxAnim.phase : (P.ribbonAnim ? 'ribbon' : null), pendingStep: P.pendingStep || null, trayAll: P.tray.length,
        order: P.orders[P.round] ? { child: P.orders[P.round].child, wish: P.orders[P.round].wish, houseIdx: P.orders[P.round].houseIdx, paper: P.orders[P.round].paper, ribbon: P.orders[P.round].ribbon, paperOpts: P.orders[P.round].paperOpts, ribbonOpts: P.orders[P.round].ribbonOpts } : null,
        tray: P.tray.filter(t => t.userData.alive).map(t => ({ idx: t.userData.idx, kind: t.userData.kind, val: t.userData.val, correct: t.userData.correct, ...toScreen(t.position.clone().add(new THREE.Vector3(0, t.userData.kind === 'paper' ? 0 : 0.4, 0)), workshop.camera) })),
        box: P.box ? { ...toScreen(P.box.position.clone().add(new THREE.Vector3(0, 0.6, 0)), workshop.camera), hasWrap: P.box.userData.bodyMat.map !== null, ribbonVisible: P.box.userData.bands.visible } : null,
        promptVisible: !els.prepPrompt.classList.contains('hidden'),
        ocText: els.orderCard.innerText.replace(/\s+/g, ' ').slice(0, 200),
        targets: P.targets.map(t => ({ houseIdx: t.houseIdx, child: t.child, wish: t.wish, name: village.houses[t.houseIdx].name }))
      } : null,
      delivery: D ? {
        delivered: D.delivered, total: D.targets.length, score: D.score, combo: D.combo, maxCombo: D.maxCombo, timeLeft: Math.round(D.timeLeft * 10) / 10, boost: Math.round(D.boost), boostMax: D.boostMax,
        pos: { x: D.pos.x, y: D.pos.y, z: D.pos.z }, yaw: D.yaw, speed: D.speed, inRange: !!G._inRange, nearestDist: G._nd !== undefined ? Math.round(G._nd * 10) / 10 : null,
        nearestChild: G._near ? G._near.t.child : null,
        aimVisible: !els.aimPrompt.classList.contains('hidden'), aimText: els.aimPrompt.textContent, guideText: els.targetGuide.textContent,
        targets: D.targets.map(t => ({ houseIdx: t.houseIdx, child: t.child, wish: t.wish, done: t.done, name: village.houses[t.houseIdx].name, x: village.houses[t.houseIdx].x, z: village.houses[t.houseIdx].z }))
      } : null,
      interior: I ? {
        houseIdx: I.houseIdx, child: I.child, wish: I.wish, placed: I.placed, inZone: I.inZone, dist: I.dist !== undefined ? Math.round(I.dist * 100) / 100 : null, exiting: I.exiting,
        santa: { x: Math.round(interior.santa.position.x * 100) / 100, z: Math.round(interior.santa.position.z * 100) / 100, screen: toScreen(interior.santa.position.clone().add(new THREE.Vector3(0, 1.2, 0)), interior.camera) },
        zone: { x: interior.zone.x, z: interior.zone.z, r: interior.zone.r, screen: toScreen(new THREE.Vector3(interior.zone.x, 0.3, interior.zone.z), interior.camera) },
        prompt: els.intPrompt.textContent, promptClass: els.intPrompt.className,
        intHouse: els.intHouse.textContent, intWish: els.intWish.textContent, intCombo: els.intCombo.textContent,
        dropLabel: els.dropBtnLabel.textContent, dropIcon: els.dropBtnIcon.textContent
      } : null,
      houses: village.houses.map(h => ({ i: h.index, name: h.name, kind: h.kind, x: h.x, z: h.z, done: h.done, isTarget: h.isTarget })),
      result: G.result, registered: G.registered, registeredRank: G.registeredRank,
      rcStatus: els.rcStatus.textContent, rcTotal: els.rcTotal.textContent,
      banner: !els.banner.classList.contains('hidden') ? els.bannerTitle.textContent : null,
      activeScene: G.state === 'prep' || G.state === 'departing' ? 'workshop' : (G.state === 'interior' ? 'interior' : 'village')
    };
  }
};
