// 산타의 크리스마스 배달 (v3) — 타이틀 → 1단계 직접 드래그 포장(포장지 펼침·덮개 4장 접기·리본 가로/세로 드래그·썰매로 드래그 적재)
//   → 🚀 출발 → 2단계 도시 비행(1인칭/3인칭) → 🧱굴뚝/🪟창문 랜덤 입장 컷신 → 집 안(1인칭/3인칭) → 트리 밑에 선물 놓기 → 클리어 → 리더보드
import * as THREE from 'three';
import { createVillage, createWorkshop } from './world.js';
import { createSleigh, createWrapBox, createPatternGift, SparkPool, animateReindeer } from './models.js';
import { SantaAudio } from './audio.js';
import { createInterior, ROOM_THEMES } from './interior.js';
import { createCutscene } from './cutscene.js';
import { buildLetter, giftById, WISH_LETTERS } from './letters.js';
import { clamp, lerp, angleDiff, easeOutBack, easeOutCubic, easeInOutQuad, PAPER_DEFS, drawPattern, paperTexture, mulberry32, chevronTexture, glowTexture } from './util.js';

// ── 상수 ──
const TARGET_MIN = 6, TARGET_MAX = 8;
const MAX_DELIVERY_TIME = 180;
const TARGET_RADIUS = 10, TARGET_MIN_Y = 14, FLIGHT_MIN_Y = 14, FLIGHT_MAX_Y = 48, ARENA_RADIUS = 150;
const RIBBON_COLORS = [
  { name: '금색', hex: '#ffd166' }, { name: '하양', hex: '#f5f7ff' },
  { name: '하늘', hex: '#5ad1ff' }, { name: '분홍', hex: '#ff5fa2' }
];
const CHILD_NAMES = ['민준', '서연', '지우', '하은', '도윤', '시우', '지아', '예준', '수아', '유나', '은우', '하린', '준서', '아린', '시윤', '다온', '예린', '건우', '소율', '이안'];
// v4: 아이마다 피부톤·머리 스타일·머리색·잠옷·이불·인형이 모두 달라요
const CHILD_STYLES = [
  { skin: '#f6c9a4', hair: '#3b2a20', hairStyle: 'bob', pajama: '#5b8def', pajamaKind: 'stars', blanket: '#5b8def', blanketKind: 'knit', plush: 'bear' },
  { skin: '#eab88f', hair: '#5a3a22', hairStyle: 'pigtails', pajama: '#f08a9b', pajamaKind: 'dots', blanket: '#f4a6c8', blanketKind: 'quilt', plush: 'bunny' },
  { skin: '#f9d7b8', hair: '#1f1f2b', hairStyle: 'short', pajama: '#59b98a', pajamaKind: 'stripes', blanket: '#7ed6a5', blanketKind: 'plaid', plush: 'star' },
  { skin: '#c98e63', hair: '#2a1b12', hairStyle: 'curly', pajama: '#f0b24a', pajamaKind: 'plain', blanket: '#ffd166', blanketKind: 'knit', plush: 'cat' },
  { skin: '#f2c09a', hair: '#7a4a24', hairStyle: 'buns', pajama: '#9b7be0', pajamaKind: 'stars', blanket: '#b79ce0', blanketKind: 'quilt', plush: 'bear' },
  { skin: '#8d5a3b', hair: '#141216', hairStyle: 'cap', pajama: '#5ad1ff', pajamaKind: 'dots', blanket: '#63c7f0', blanketKind: 'knit', plush: 'bunny' },
  { skin: '#ffdcc2', hair: '#c78b4e', hairStyle: 'bob', pajama: '#ff8c69', pajamaKind: 'stripes', blanket: '#ff9f80', blanketKind: 'plaid', plush: 'star' },
  { skin: '#e8b48e', hair: '#4a2c18', hairStyle: 'pigtails', pajama: '#3a86ff', pajamaKind: 'plain', blanket: '#6fa8ff', blanketKind: 'knit', plush: 'cat' },
  { skin: '#d9a074', hair: '#2f2f3a', hairStyle: 'short', pajama: '#2aa876', pajamaKind: 'stars', blanket: '#59c99a', blanketKind: 'quilt', plush: 'bear' },
  { skin: '#f6c9a4', hair: '#a0522d', hairStyle: 'curly', pajama: '#e63946', pajamaKind: 'plain', blanket: '#ff6b6b', blanketKind: 'plaid', plush: 'bunny' }
];
const PET_PATTERN = ['cat', 'dog', null, 'cat', null, 'dog', null];
const PREP_ROUND_PAPER_GAIN = 80, PREP_ROUND_RIBBON_GAIN = 80, LETTER_GAIN = 60, LETTER_WRONG_PENALTY = 10;

const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dispName = name => `${name}${(name.charCodeAt(name.length - 1) - 0xac00) % 28 > 0 ? '이' : '가'}`;
const josaEul = word => { const c = word.charCodeAt(word.length - 1); return (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0) ? '을' : '를'; };

// ── DOM ──
const els = {
  canvas: null, loading: $('loading'), muteBtn: $('muteBtn'), viewBtn: $('viewBtn'), fade: $('fade'),
  dragRing: $('dragRing'), cutCaption: $('cutCaption'),
  screenTitle: $('screen-title'), screenClear: $('screen-clear'), screenLb: $('screen-lb'),
  nickTitle: $('nickTitle'), btnStart: $('btnStart'), btnLbTitle: $('btnLbTitle'), titleBest: $('titleBest'),
  hudPrep: $('hud-prep'), prepTimer: $('prepTimer'), prepScore: $('prepScore'), prepCombo: $('prepCombo'), prepBar: $('prepBar'), prepCount: $('prepCount'),
  orderCard: $('orderCard'), ocHouse: $('ocHouse'), ocWish: $('ocWish'), ocSteps: $('ocSteps'), ocPaperSwatch: $('ocPaperSwatch'), ocPaperName: $('ocPaperName'), ocRibSwatch: $('ocRibSwatch'), ocRibName: $('ocRibName'), ocHint: $('ocHint'),
  prepPrompt: $('prepPrompt'), prepPromptText: $('prepPromptText'), comboFloat: $('comboFloat'), toast: $('toast'),
  hudDel: $('hud-delivery'), delScore: $('delScore'), delHouses: $('delHouses'), delCombo: $('delCombo'), delTimer: $('delTimer'),
  compass: $('compass'), compassTrack: $('compassTrack'), targetGuide: $('targetGuide'), aimPrompt: $('aimPrompt'), delFloat: $('delFloat'), delToast: $('delToast'),
  radar: $('radar'), boostBar: $('boostBar'), boostHint: $('boostHint'),
  hudInt: $('hud-interior'), intHouse: $('intHouse'), intWish: $('intWish'), intCombo: $('intCombo'), intPrompt: $('intPrompt'), intHint: $('intHint'), intFloat: $('intFloat'), intToast: $('intToast'),
  letterOverlay: $('letterOverlay'), lcHouse: $('lcHouse'), lcText: $('lcText'), lcSign: $('lcSign'), lcStamp: $('lcStamp'), lcFeedback: $('lcFeedback'), lcGifts: $('lcGifts'), lcStars: $('lcStars'),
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
  view: localStorage.getItem('santa_view') === 'first' ? 'first' : 'third',
  prep: null, del: null, interior: null, result: null,
  registered: false, registeredRank: null, entering: false, depart: null, fw: { t: 0, next: 0 },
  lbReturn: 'title', lbOpen: false, hoverIdx: -1,
  cutscene: null, lookDrag: null, fpvLook: { yaw: 0, pitch: 0, dragging: false }, lastEntryType: null, letterPickBusy: false
};
const keys = new Set();
const touch = { left: false, right: false, up: false, down: false, boost: false };
let renderer, village, workshop, interior, prepSparks, audio, cutscene, fpvRig;
let deliverySleigh;
const D_SLOTS = [];
let last = 0, lastDpr = 0;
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
  // WebGL 컨텍스트 손실·복구는 Three.js WebGLRenderer가 내부적으로 처리 (preventDefault + 상태 재초기화)

  village = createVillage(els.canvas);
  workshop = createWorkshop();
  interior = createInterior();
  cutscene = createCutscene(village);
  prepSparks = new SparkPool(workshop.scene, 1600);
  audio = new SantaAudio();
  audio.setMuted(localStorage.getItem('santa_muted') === '1');
  els.muteBtn.textContent = audio.muted ? '🔇' : '🔊';
  deliverySleigh = createSleigh(1.25); deliverySleigh.visible = false; village.scene.add(deliverySleigh);

  // 1인칭 비행용 손·고삐 리그 (마을 카메라 자식)
  village.scene.add(village.camera);
  fpvRig = buildFpvFlightRig();
  village.camera.add(fpvRig);

  for (let k = 0; k < TARGET_MAX; k++) D_SLOTS.push(k);
  buildCompass();

  window.addEventListener('resize', onResize);
  onResize();
  const t8 = pickSpreadTargets(8); village.setTargets(t8); village.titleSleigh.visible = true;
  village.setMode('title');

  bindEvents();
  els.nickTitle.value = G.nick;
  refreshTitleBest();
  updateViewBtn();
  await sleep(120);
  els.loading.classList.add('hidden');
  writeNickToClear();
  last = performance.now();
  requestAnimationFrame(frame);
}

function buildFpvFlightRig() {
  const rig = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f7f7fb', roughness: 0.82 });
  const red = new THREE.MeshStandardMaterial({ color: '#c81d2b', roughness: 0.5 });
  const reinMat = new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: 0.85 });
  // 두 점 사이를 잇는 막대(소매·고삐용)
  const bar = (a, b, r0, r1, mat) => {
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 8), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    rig.add(m); return m;
  };
  for (const sx of [-1, 1]) {
    // 화면 아래 양쪽 구석에서 뻗어 나온 빨간 소매와 장갑
    const hand = new THREE.Vector3(sx * 0.3, -0.42, -1.02);
    const elbow = new THREE.Vector3(sx * 0.95, -0.82, -0.32);
    bar(elbow, new THREE.Vector3(sx * 0.33, -0.45, -0.92), 0.075, 0.06, red);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), white);
    mitt.position.copy(hand); mitt.scale.set(1, 0.88, 1.3); mitt.rotation.y = sx * 0.25; rig.add(mitt);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), white);
    thumb.position.set(sx * 0.25, -0.4, -0.99); rig.add(thumb);
    // 고삐: 장갑을 감싸 쥐고 루돌프 하네스 쪽으로 팽팽하게 뻗은 밧줄
    const p0 = new THREE.Vector3(sx * 0.31, -0.415, -1.06);
    const p1 = new THREE.Vector3(sx * 0.25, -0.74, -1.95);
    const p2 = new THREE.Vector3(sx * 0.18, -1.1, -2.85);
    const p3 = new THREE.Vector3(sx * 0.12, -1.45, -3.65);
    bar(p0, p1, 0.014, 0.013, reinMat); bar(p1, p2, 0.013, 0.012, reinMat); bar(p2, p3, 0.012, 0.011, reinMat);
  }
  rig.visible = false;
  return rig;
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h);
  village.camera.aspect = w / h; village.camera.updateProjectionMatrix();
  workshop.resize(w / h);
  interior.resize(w / h);
}
function camFor() { return G.state === 'prep' || G.state === 'departing' ? workshop.camera : (G.state === 'interior' ? interior.camera : village.camera); }

function updateViewBtn() {
  const show = (G.state === 'delivery' || G.state === 'interior') && !G.cutscene;
  els.viewBtn.classList.toggle('hidden', !show);
  els.viewBtn.textContent = G.view === 'first' ? '👁 1인칭' : '🎥 3인칭';
  els.viewBtn.classList.toggle('fpv', G.view === 'first');
}
function toggleView() {
  if (!(G.state === 'delivery' || G.state === 'interior') || G.cutscene) return;
  G.view = G.view === 'first' ? 'third' : 'first';
  localStorage.setItem('santa_view', G.view);
  G.fpvLook.yaw = 0; G.fpvLook.pitch = 0;
  if (G.state === 'interior' && G.interior) {
    interior.setView(G.view);
    if (G.view === 'first') interior.faceFpTo(interior.zone.x, interior.zone.z);
  }
  audio.sfx('click');
  updateViewBtn();
}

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
  els.viewBtn.addEventListener('click', () => { toggleView(); });

  // 캔버스 포인터 (드래그 포장 · 시선 회전)
  els.canvas.addEventListener('pointerdown', onCanvasPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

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
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (e.code === 'KeyM') { audio.toggleMute(); els.muteBtn.textContent = audio.muted ? '🔇' : '🔊'; localStorage.setItem('santa_muted', audio.muted ? '1' : '0'); return; }
  if (G.lbOpen) { if (e.code === 'Escape') closeLb(); return; }
  if (G.state === 'title') { if (e.code === 'Enter' && document.activeElement !== els.nickTitle) els.btnStart.click(); return; }
  if (e.code === 'KeyV') { e.preventDefault(); toggleView(); return; }
  if (G.state === 'prep') {
    if (G.prep && G.prep.stage === 'letter') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') resolveLetterPick(0);
      else if (e.code === 'Digit2' || e.code === 'Numpad2') resolveLetterPick(1);
      else if (e.code === 'Digit3' || e.code === 'Numpad3') resolveLetterPick(2);
      return;
    }
    if (e.code === 'Digit1' || e.code === 'Numpad1') keyPick(0);
    else if (e.code === 'Digit2' || e.code === 'Numpad2') keyPick(1);
    else if (e.code === 'Digit3' || e.code === 'Numpad3') keyPick(2);
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (G.prep && G.prep.stage === 'load' && !G.prep.locked) loadGift(); }
    return;
  }
  if (G.state === 'delivery') { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); tryEnterHouse(); } return; }
  if (G.state === 'interior') {
    if (G.entering || !G.interior) return;
    if (e.code === 'Space') { e.preventDefault(); if (G.interior.placed) exitHouse(); else placeGift(); }
    else if (e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); exitHouse(); }
    return;
  }
  if (G.state === 'clear' || G.state === 'timeup') { if (e.code === 'Enter') els.btnRegister.click(); }
}

// ── 포인터 → 3D 레이캐스트 ──
const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function pointerNdc(e) { const r = els.canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
function itemScreen(it) { const v = it.position.clone(); v.y += it.userData.kind === 'paper' ? 0 : 0.4; return toScreen(v, workshop.camera); }
function pointerToPlane(px, py, y, cam) {
  const r = els.canvas.getBoundingClientRect();
  ndc.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, cam || workshop.camera);
  const out = new THREE.Vector3();
  const hit = raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), out);
  return hit ? out : null;
}

// ── 드래그 진행 링(DOM) ──
function showDragRing(x, y, prog, ready) {
  const r = els.dragRing;
  r.classList.remove('hidden');
  r.style.left = x + 'px'; r.style.top = y + 'px';
  r.style.setProperty('--p', Math.round(clamp(prog, 0, 1) * 100));
  r.classList.toggle('ready', !!ready);
}
function hideDragRing() { els.dragRing.classList.add('hidden'); }

// ═══════════════════════════════════════════════════════════════════════════
// 공용 포인터 처리: 1단계 드래그 포장 + 1인칭 시선 드래그
// ═══════════════════════════════════════════════════════════════════════════
function onCanvasPointerDown(e) {
  // 1) 1단계: 직접 드래그 포장
  if (G.state === 'prep' && G.prep) {
    const P = G.prep; if (P.locked || P.paperAnim || P.bowAnim || P.stage === 'letter') return;
    const px = e.clientX, py = e.clientY;
    if (P.stage === 'paper' && P.substep === 'pick') {
      const it = pickTrayItem(px, py, 'paper');
      if (it) { startItemDrag(e, it); return; }
    } else if (P.stage === 'ribbon' && P.substep === 'pick') {
      const it = pickTrayItem(px, py, 'ribbon');
      if (it) { startItemDrag(e, it); return; }
    } else if (P.stage === 'fold') {
      const f = pickFlap(px, py);
      if (f && !f.done) { startFlapDrag(e, f); return; }
    } else if (P.stage === 'ribbon' && P.substep === 'wrap') {
      const bs = boxScreenInfo();
      if (Math.hypot(px - bs.x, py - bs.y) <= Math.max(150, bs.r * 2.1)) { startWrapDrag(e); return; }
      // 상자 밖에서 눌러도 가이드만 살짝 안내
      showToast(els.toast, '상자 위에서 가로·세로로 드래그해서 리본을 감아요!', true, 1100);
    } else if (P.stage === 'load' && P.box) {
      const bs = boxScreenInfo();
      if (Math.hypot(px - bs.x, py - bs.y) <= Math.max(150, bs.r * 2.0)) { startBoxDrag(e); return; }
    }
    return;
  }
  // 2) 1인칭 시선 회전 (비행 · 집 안)
  if ((G.state === 'delivery' || G.state === 'interior') && G.view === 'first' && !G.cutscene) {
    if (G.state === 'delivery' && G.entering) return;
    if (G.state === 'interior' && (!G.interior || G.entering)) return;
    G.lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    G.fpvLook.dragging = true;
    try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { }
  }
}

function onPointerMove(e) {
  const px = e.clientX, py = e.clientY;
  // 시선 드래그
  if (G.lookDrag && G.lookDrag.id === e.pointerId) {
    const dx = px - G.lookDrag.x, dy = py - G.lookDrag.y;
    G.lookDrag.x = px; G.lookDrag.y = py;
    if (G.state === 'delivery') {
      G.fpvLook.yaw = clamp(G.fpvLook.yaw - dx * 0.0036, -1.15, 1.15);
      G.fpvLook.pitch = clamp(G.fpvLook.pitch - dy * 0.003, -0.42, 0.42);
    } else if (G.state === 'interior' && G.interior) {
      interior.lookBy(dx, dy);
    }
    return;
  }
  // 1단계 드래그
  if (G.state === 'prep' && G.prep && G.prep.drag) {
    const d = G.prep.drag; if (d.pointerId !== e.pointerId) return;
    d.x = px; d.y = py;
    if (Math.hypot(px - d.startX, py - d.startY) > 6) d.moved = true;
    if (d.kind === 'item') {
      const p = pointerToPlane(px, py, d.planeY);
      if (p) { d.tx = p.x; d.tz = p.z; }
      d.item.userData.velX = px - d.lx; d.item.userData.velY = py - d.ly;
      const bs = boxScreenInfo(); const dist = Math.hypot(px - bs.x, py - bs.y);
      const ready = dist <= bs.dropR; d.progress = clamp(1 - dist / (bs.dropR * 2.2), 0, 1);
      showDragRing(px, py, ready ? 1 : d.progress, ready);
    } else if (d.kind === 'flap') {
      const bs = boxScreenInfo(); const f = d.flap;
      const sx = d.startX, sy = d.startY;
      let ux = bs.x - sx, uy = bs.y - sy; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      const toward = (px - sx) * ux + (py - sy) * uy;
      const prog = clamp(toward / Math.max(60, ul * 0.55), 0, 1);
      d.toward = toward; d.progress = prog; d.fold = prog * 0.72;
      const distNow = Math.hypot(px - bs.x, py - bs.y);
      const ready = d.moved && (prog >= 0.9 || distNow <= bs.dropR * 0.75);
      showDragRing(px, py, ready ? 1 : prog, ready);
    } else if (d.kind === 'wrap') {
      const dx = px - d.startX, dy = py - d.startY;
      const bs = boxScreenInfo(); const thr = d.threshold = Math.max(56, bs.r * 1.05);
      const rb = G.prep.ribbonWrap;
      if (!rb.hDone && Math.abs(dx) >= Math.abs(dy) * 1.05) { rb.hTarget = Math.min(1, Math.abs(dx) / thr); }
      if (!rb.vDone && Math.abs(dy) > Math.abs(dx) * 1.05) { rb.vTarget = Math.min(1, Math.abs(dy) / thr); }
      const cur = !rb.hDone && Math.abs(dx) >= Math.abs(dy) ? Math.abs(dx) : Math.abs(dy);
      const prog = clamp(cur / thr, 0, 1);
      showDragRing(px, py, prog, prog >= 1);
      if (!rb.hDone && Math.abs(dx) >= thr && Math.abs(dx) >= Math.abs(dy) * 1.05) completeRibbonStroke('h');
      else if (!rb.vDone && Math.abs(dy) >= thr && Math.abs(dy) > Math.abs(dx) * 1.05) completeRibbonStroke('v');
    } else if (d.kind === 'box') {
      const p = pointerToPlane(px, py, d.planeY);
      if (p) { d.tx = p.x; d.tz = p.z; }
      if (G.prep.box) { G.prep.box.userData.velX = px - d.lx; G.prep.box.userData.velY = py - d.ly; }
      const ss = sleighScreenInfo(); const dist = Math.hypot(px - ss.x, py - ss.y);
      const ready = dist <= ss.dropR; d.progress = clamp(1 - dist / (ss.dropR * 2.2), 0, 1);
      showDragRing(px, py, ready ? 1 : d.progress, ready);
    }
    d.lx = px; d.ly = py;
    return;
  }
  // 호버 커서 (PC)
  if (G.state === 'prep' && G.prep && !isTouch()) {
    const P = G.prep; let cur = 'default';
    if (!P.locked && !P.paperAnim && !P.bowAnim) {
      if ((P.stage === 'paper' || (P.stage === 'ribbon' && P.substep === 'pick'))) {
        const kind = P.stage === 'paper' ? 'paper' : 'ribbon';
        if (pickTrayItem(px, py, kind)) cur = 'grab';
      } else if (P.stage === 'fold') {
        if (pickFlap(px, py)) cur = 'grab';
      } else if (P.stage === 'ribbon' && P.substep === 'wrap') {
        const bs = boxScreenInfo(); if (Math.hypot(px - bs.x, py - bs.y) <= bs.r * 2.1) cur = 'ew-resize';
      } else if (P.stage === 'load') {
        const bs = boxScreenInfo(); if (Math.hypot(px - bs.x, py - bs.y) <= bs.r * 2.0) cur = 'grab';
      }
    }
    els.canvas.style.cursor = cur;
  }
}

function onPointerUp(e) {
  if (G.lookDrag && G.lookDrag.id === e.pointerId) { G.lookDrag = null; G.fpvLook.dragging = false; return; }
  if (G.state !== 'prep' || !G.prep || !G.prep.drag) return;
  const P = G.prep; const d = P.drag; if (d.pointerId !== e.pointerId) return;
  const px = d.x, py = d.y;
  hideDragRing();
  els.canvas.style.cursor = 'default';
  if (d.kind === 'item') {
    const it = d.item; it.userData.dragging = false;
    if (!d.moved) {
      // 클릭만 한 경우: 드래그하라고 안내 (점수 변동 없음)
      showToast(els.toast, P.stage === 'paper' ? '포장지 카드를 상자 위로 드래그해서 놓아요! 🖱️' : '리본을 상자 위로 드래그해서 놓아요! 🖱️', true, 1500);
      audio.sfx('hover');
      P.drag = null; returnItemHome(P, it);
    } else {
      const bs = boxScreenInfo(); const dist = Math.hypot(px - bs.x, py - bs.y);
      P.drag = null;
      if (dist <= bs.dropR) {
        const accepted = resolvePick(P, it);
        if (accepted) { P.tray = P.tray.filter(x => x !== it); workshop.scene.remove(it); disposeDeep(it); }
        else returnItemHome(P, it);
      }
      else { returnItemHome(P, it); showToast(els.toast, '상자 위에 놓아야 포장돼요! 빛나는 상자로 끌어다 놓아요 🎁', true, 1300); }
    }
    return;
  }
  if (d.kind === 'flap') {
    const f = d.flap; P.drag = null;
    const bs = boxScreenInfo(); const distNow = Math.hypot(px - bs.x, py - bs.y);
    const snap = d.moved && ((d.toward !== undefined && d.toward >= 20) || distNow <= bs.dropR);
    if (snap) { completeFlap(P, f); }
    else { f.anim = { t: 0, dur: 0.22, from: f.fold, to: 0 }; showToast(els.toast, '덮개를 상자 가운데로 끌어서 접어요! 화살표를 따라 🖱️', true, 1300); }
    return;
  }
  if (d.kind === 'wrap') {
    const rb = P.ribbonWrap; P.drag = null;
    rb.hTarget = rb.hDone ? 1 : 0; rb.vTarget = rb.vDone ? 1 : 0;
    return;
  }
  if (d.kind === 'box') {
    P.drag = null;
    if (!P.box) return;
    const bx = P.box;
    if (!d.moved) { showToast(els.toast, '완성된 선물을 썰매 위로 드래그해서 실어요! 🛷', true, 1400); return; }
    const ss = sleighScreenInfo(); const dist = Math.hypot(px - ss.x, py - ss.y);
    if (dist <= ss.dropR) { loadGift(); }
    else {
      bx.userData.returning = { t: 0, from: bx.position.clone() };
      showToast(els.toast, '썰매 위 황금빛 자리로 드래그해서 놓아요! 🛷', true, 1300);
    }
    return;
  }
}
function returnItemHome(P, it) {
  if (it.userData.home) { it.userData.returning = { t: 0, from: it.position.clone() }; }
}

// ═══════════════════════════════════════════════════════════════════════════
// 1단계 · 산타 공방에서 선물 직접 포장 (v3: 드래그)
// ═══════════════════════════════════════════════════════════════════════════
function pickSpreadTargets(n) {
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
  const names = shuffle(CHILD_NAMES.slice());
  const wishIdxs = shuffle(WISH_LETTERS.map((_, i) => i));
  const themes = shuffle(ROOM_THEMES.map((_, i) => i));
  const styles = shuffle(CHILD_STYLES.map((_, i) => i));
  const pets = shuffle(PET_PATTERN.slice());
  return idxs.map((houseIdx, k) => {
    const wishIdx = wishIdxs[k % wishIdxs.length];
    const gift = giftById(WISH_LETTERS[wishIdx % WISH_LETTERS.length].gift);
    const styleIdx = styles[k % styles.length];
    const child = names[k % names.length];
    const pet = pets[k % pets.length];
    const themeIdx = themes[k % themes.length];
    return {
      houseIdx, child, wish: gift.name, giftEmoji: gift.emoji, wishIdx, wishVariant: Math.floor(Math.random() * 2),
      styleIdx, themeIdx, themeName: ROOM_THEMES[themeIdx].name, pet, family: k % 3 === 1
    };
  });
}
function makeOptions(correct, total) {
  const others = []; for (let i = 0; i < total; i++) if (i !== correct) others.push(i);
  shuffle(others); return shuffle([correct, others[0], others[1]]);
}
function makeOrders(targets) {
  return targets.map(t => {
    const paper = Math.floor(Math.random() * PAPER_DEFS.length), ribbon = Math.floor(Math.random() * RIBBON_COLORS.length);
    const letter = buildLetter(t.wishIdx, t.child, t.wishVariant, shuffle);
    return { ...t, paper, ribbon, letter, paperOpts: makeOptions(paper, PAPER_DEFS.length), ribbonOpts: makeOptions(ribbon, RIBBON_COLORS.length) };
  });
}

function newPrepState() {
  return {
    targets: [], orders: [], round: 0, stage: 'letter', substep: 'letter',
    letter: null, letterSolved: false,
    score: 0, combo: 0, maxCombo: 0, correctSteps: 0, wrongSteps: 0,
    startTime: 0, orderStart: 0, locked: false,
    box: null, tray: [], flying: [], stackGifts: [], sleighHits: [],
    slotWorld: [], prepTime: 0, accuracy: 1, accBonus: 0, boostMax: 100, loaded: 0,
    lastRoundTime: 0, drag: null, flaps: [], paperAnim: null, bowAnim: null, foldDoneAt: 0,
    ribbonWrap: { hDone: false, vDone: false, hProg: 0, vProg: 0, hTarget: 0, vTarget: 0, threshold: 80, bowT: 0 },
    guideObjs: [], quad: null
  };
}

function disposeDeep(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }

function disposeGuideObj(o) {
  o.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      for (const m of mats) {
        if (m.map && m.userData && m.userData.ownMap) { try { m.map.dispose(); } catch (e) { } }
        m.dispose();
      }
    }
  });
}
function clearGuides(P) {
  for (const g of P.guideObjs) {
    if (!g) continue;
    const ownsMap = g.userData && g.userData.ownTex;
    if (g.material && g.material.map) g.material.userData.ownMap = !!ownsMap || !!(g.userData && g.userData.ownMap);
    if (g.material) { /* single material mesh/sprite */ }
    if (g.parent) g.parent.remove(g);
    disposeGuideObj(g);
  }
  P.guideObjs = [];
  hideDragRing();
}
function clearWorkshopProps(P) {
  clearGuides(P);
  for (const it of P.tray) { workshop.scene.remove(it); disposeDeep(it); }
  P.tray = [];
  for (const gft of P.stackGifts) { workshop.scene.remove(gft); disposeDeep(gft); }
  P.stackGifts = [];
  for (const f of P.flying) { workshop.scene.remove(f); disposeDeep(f); }
  P.flying = [];
  if (P.box) { workshop.scene.remove(P.box); disposeDeep(P.box); P.box = null; }
  P.flaps = [];
  for (const h of P.sleighHits || []) { workshop.scene.remove(h); }
  P.sleighHits = [];
}

function startPrep() {
  audio.init(); audio.setMusic('prep');
  G.state = 'prep'; G.entering = false; G.interior = null; G.cutscene = null; G.lookDrag = null;
  const P = newPrepState(); G.prep = P;
  P.targets = buildTargets();
  P.orders = makeOrders(P.targets);
  village.setTargets(P.targets.map(t => t.houseIdx));
  workshop.sleigh.position.set(workshop.SLEIGH_HOME.x, workshop.SLEIGH_HOME.y, workshop.SLEIGH_HOME.z);
  workshop.sleigh.rotation.set(0, workshop.SLEIGH_HOME.ry, 0);
  workshop.scene.updateMatrixWorld(true);
  P.slotWorld = workshop.slotLocal.slice(0, TARGET_MAX).map(v => workshop.stackAnchor.localToWorld(v.clone()));
  const sh = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.5, 11), new THREE.MeshBasicMaterial({ visible: false }));
  sh.position.copy(workshop.stackAnchor.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, 1.6, 0));
  workshop.scene.add(sh); P.sleighHits.push(sh);
  prepSparks.clear();
  els.screenTitle.classList.add('hidden'); els.screenClear.classList.add('hidden');
  els.hudPrep.classList.remove('hidden'); els.hudDel.classList.add('hidden'); els.hudInt.classList.add('hidden');
  els.aimPrompt.classList.add('hidden'); els.prepPrompt.classList.add('hidden'); els.touchControls.classList.add('hidden');
  els.delToast.classList.remove('show'); els.toast.classList.remove('show');
  els.cutCaption.classList.add('hidden');
  els.letterOverlay.classList.add('hidden');
  updateViewBtn();
  P.startTime = performance.now();
  updatePrepHud();
  showBanner('💌 편지가 도착했어요!', `편지를 읽고 딱 맞는 선물을 골라요!`, 1500);
  spawnOrderRound();
}

// ═══════════════════════════════════════════════════════════════════════════
// v4: 편지 읽고 딱 맞는 선물 고르기
// ═══════════════════════════════════════════════════════════════════════════
function highlightLetterHints(keywords) {
  const L = G.prep && G.prep.letter; if (!L || !els.lcText) return;
  let html = L.body;
  for (const kw of keywords || []) {
    if (kw && html.indexOf(kw) >= 0) html = html.split(kw).join(`<mark class="hint">${kw}</mark>`);
  }
  els.lcText.innerHTML = html;
}
function spawnLetterStars() {
  if (!els.lcStars) return;
  els.lcStars.innerHTML = '';
  const chars = ['✨', '⭐', '🌟', '✨', '💫', '⭐', '✨', '🌟'];
  for (let i = 0; i < chars.length; i++) {
    const s = document.createElement('span');
    s.className = 'lc-star'; s.textContent = chars[i];
    s.style.left = `${8 + Math.random() * 84}%`; s.style.top = `${8 + Math.random() * 70}%`;
    s.style.animationDelay = `${i * 60}ms`;
    els.lcStars.appendChild(s);
  }
}
function showLetterOverlay(order) {
  const L = order.letter;
  G.letterPickBusy = false;
  els.letterOverlay.classList.remove('hidden', 'open', 'solved');
  els.lcHouse.textContent = `${order.child}네 집 · ${order.themeName || ROOM_THEMES[order.themeIdx % ROOM_THEMES.length].name}`;
  els.lcText.textContent = L.body;
  els.lcSign.textContent = L.sign;
  els.lcFeedback.textContent = ''; els.lcFeedback.className = 'lc-feedback';
  els.lcStamp.classList.remove('show');
  els.lcStars.innerHTML = '';
  els.lcGifts.innerHTML = '';
  L.options.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'gift-opt'; b.type = 'button'; b.dataset.idx = String(i);
    const em = document.createElement('span'); em.className = 'go-emoji'; em.textContent = o.emoji;
    const nm = document.createElement('span'); nm.className = 'go-name'; nm.textContent = o.name;
    const ky = document.createElement('span'); ky.className = 'go-key'; ky.textContent = String(i + 1);
    b.append(em, nm, ky);
    b.addEventListener('click', () => resolveLetterPick(i));
    els.lcGifts.appendChild(b);
  });
  void els.letterOverlay.offsetWidth;
  requestAnimationFrame(() => els.letterOverlay.classList.add('open'));
  setTimeout(() => { if (G.state === 'prep' && G.prep && G.prep.stage === 'letter') els.letterOverlay.classList.add('open'); }, 70);
  audio.sfx('hover');
}
function resolveLetterPick(i) {
  const P = G.prep; if (!P || P.stage !== 'letter' || P.letterSolved || G.letterPickBusy) return;
  const L = P.letter; const o = L.options[i]; if (!o) return;
  const order = P.orders[P.round];
  if (!o.correct) {
    P.wrongSteps++; P.score = Math.max(0, P.score - LETTER_WRONG_PENALTY);
    audio.sfx('wrong');
    highlightLetterHints(L.keywords);
    const btn = els.lcGifts.querySelector(`.gift-opt[data-idx="${i}"]`);
    if (btn) { btn.classList.add('wrong'); setTimeout(() => btn.classList.remove('wrong'), 650); }
    els.lcFeedback.textContent = '💭 편지를 다시 읽어 볼까? 힌트 단어를 색칠해 두었어요!';
    els.lcFeedback.className = 'lc-feedback bad';
    showFloat(els.comboFloat, `-${LETTER_WRONG_PENALTY}  앗, 다시 읽어 봐요!`, 'bad');
    els.lcText.classList.remove('shake'); void els.lcText.offsetWidth; els.lcText.classList.add('shake');
    updatePrepHud();
    return;
  }
  P.letterSolved = true; G.letterPickBusy = true;
  P.correctSteps++; P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo);
  const gain = LETTER_GAIN + Math.min(40, (P.combo - 1) * 8);
  P.score += gain;
  audio.sfx('combo', { combo: P.combo }); audio.sfx('bell');
  const btn = els.lcGifts.querySelector(`.gift-opt[data-idx="${i}"]`);
  if (btn) btn.classList.add('correct');
  els.lcStamp.classList.add('show');
  els.lcFeedback.textContent = `🎉 정답! ${o.emoji} ${o.name} — ${order.child}의 소원을 찾았어요!`;
  els.lcFeedback.className = 'lc-feedback good';
  els.letterOverlay.classList.add('solved');
  spawnLetterStars();
  showFloat(els.comboFloat, `+${gain} 보너스! ${o.emoji} ${o.name}`, 'good');
  showToast(els.toast, `${o.emoji} ${o.name}${josaEul(o.name)} 상자에 담았어요! 이제 포장지를 골라요 🎁`, true, 1700);
  updatePrepHud();
  setTimeout(() => { G.letterPickBusy = false; startPaperStage(); }, 760);
}
function startPaperStage() {
  const P = G.prep; if (!P || P.stage !== 'letter') return;
  const order = P.orders[P.round];
  els.letterOverlay.classList.add('hidden');
  els.orderCard.classList.remove('hidden');
  els.orderCard.classList.remove('swap'); void els.orderCard.offsetWidth; els.orderCard.classList.add('swap');
  if (P.box) { P.box.visible = true; P.box.userData.born = performance.now(); P.box.scale.setScalar(0.01); }
  P.stage = 'paper'; P.substep = 'pick'; P.locked = false; P.drag = null;
  P.orderStart = performance.now();
  spawnTray('paper', order.paperOpts, order.paper);
  setOrderHint('paper'); els.ocHint.dataset.step = 'paper';
  updateOrderCard(order);
  updatePrepHud();
}

// ── 가이드 오브젝트 (드래그 안내 링 · 화살표 · 썰매 드롭존) ──
function chevronPlane(w, h, opts = {}) {
  const tiles = opts.tiles || 2;
  const base = chevronTexture(tiles);
  const tex = base.clone(); tex.needsUpdate = true;
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(opts.repeatX || 1, 1);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: opts.opacity ?? 0.95, depthWrite: false, color: opts.color || '#ffffff', toneMapped: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(w, h); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.userData.tex = tex; m.userData.ownTex = true; mat.userData.ownMap = true;
  return m;
}
function arrowSprite(size = 1.1, color = '#ffe066', pointDown = true) {
  const mat = new THREE.SpriteMaterial({ map: chevronTexture(1), color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false });
  if (pointDown) mat.rotation = -Math.PI / 2;
  const s = new THREE.Sprite(mat); s.scale.set(size, size, 1);
  return s;
}
function buildGuides(P) {
  const box = P.box; const u = box.userData; const home = box.userData.home;
  const add = (obj, parent) => { (parent || workshop.scene).add(obj); P.guideObjs.push(obj); return obj; };

  // 1) 상자 드롭 가이드: 빛나는 링 2개 + 위에서 아래를 가리키는 화살표
  const drop = new THREE.Group(); drop.position.set(home.x, home.y + 0.04, home.z);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 36), ringMat); ring1.rotation.x = Math.PI / 2; drop.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.04, 8, 36), ringMat.clone()); ring2.rotation.x = Math.PI / 2; drop.add(ring2);
  const dropArrow = arrowSprite(1.15, '#ffe066', true); dropArrow.position.set(home.x, home.y + 2.0, home.z); add(dropArrow);
  add(drop);
  P.guides = { drop, dropRing1: ring1, dropRing2: ring2, dropArrow };

  // 2) 덮개 4장 화살표 (플랩 피벗 자식)
  for (const f of P.flaps) {
    const arrow = chevronPlane(0.82, 0.34, { tiles: 2, opacity: 0.9 });
    arrow.position.copy(f.centerLocal); arrow.position.y = 0.08;
    arrow.rotation.y = { left: 0, right: Math.PI, far: -Math.PI / 2, near: Math.PI / 2 }[f.id];
    arrow.visible = false;
    f.pivot.add(arrow); f.arrow = arrow; P.guideObjs.push(arrow);
    f.ph = { left: 0, right: 1.6, far: 3.1, near: 4.6 }[f.id];
  }

  // 3) 리본 가로/세로 가이드 (상자 자식)
  const gh = chevronPlane(1.9, 0.56, { tiles: 2, opacity: 0.95 }); gh.position.set(0, u.topY + 0.22, 0); gh.visible = false; box.add(gh); P.guides.wrapH = gh;
  const gv = chevronPlane(1.9, 0.56, { tiles: 2, opacity: 0.95 }); gv.position.set(0, u.topY + 0.24, 0); gv.rotation.y = Math.PI / 2; gv.visible = false; box.add(gv); P.guides.wrapV = gv;

  // 4) 썰매 드롭 존 (황금 링 + 글로우 + 아래 화살표)
  const sz = new THREE.Group();
  const sMat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false });
  const sr1 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.1, 8, 44), sMat); sr1.rotation.x = Math.PI / 2; sr1.renderOrder = 30; sz.add(sr1);
  const sr2 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.065, 8, 40), sMat.clone()); sr2.rotation.x = Math.PI / 2; sr2.renderOrder = 30; sz.add(sr2);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,235,170,1)', 'rgba(255,190,70,0.5)'), color: '#ffd166', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false }));
  halo.scale.set(6.5, 6.5, 1); halo.renderOrder = 29; halo.userData.ownMap = true; halo.material.userData.ownMap = true; sz.add(halo);
  const sArrow = arrowSprite(1.7, '#ffe066', true); sArrow.position.y = 2.6; sArrow.renderOrder = 31; sz.add(sArrow);
  sz.visible = false; add(sz);
  P.guides.sleighZone = sz; P.guides.sleighRing1 = sr1; P.guides.sleighRing2 = sr2; P.guides.sleighArrow = sArrow; P.guides.sleighHalo = halo;

  // 5) 상자 → 썰매 점선 화살표 길
  const a = new THREE.Vector3(); workshop.stackAnchor.getWorldPosition(a);
  const from = new THREE.Vector3(home.x, 1.42, home.z + 0.5);
  const to = new THREE.Vector3(a.x, 1.42, a.z);
  const dx = to.x - from.x, dz = to.z - from.z; const L = Math.hypot(dx, dz);
  const path = chevronPlane(L, 0.62, { tiles: 1, opacity: 0.85 });
  path.userData.tex.repeat.set(Math.max(2, Math.round(L * 0.9)), 1);
  path.position.set((from.x + to.x) / 2, 1.44, (from.z + to.z) / 2);
  path.rotation.y = Math.atan2(-dz, dx);
  path.visible = false; add(path);
  P.guides.path = path;

  // 6) 드래그 그림자 (작업대 위)
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.34, depthWrite: false }));
  sh.position.set(home.x, 1.245, home.z); sh.visible = false; add(sh);
  P.guides.shadow = sh;
}

function spawnOrderRound() {
  const P = G.prep; const order = P.orders[P.round];
  clearGuides(P);
  if (P.box) { workshop.scene.remove(P.box); disposeDeep(P.box); P.box = null; }
  for (const it of P.tray) { workshop.scene.remove(it); disposeDeep(it); } P.tray = [];
  P.paperAnim = null; P.bowAnim = null; P.foldDoneAt = 0;
  // v4: 먼저 편지를 읽고 선물을 고르는 단계부터!
  P.stage = 'letter'; P.substep = 'letter'; P.locked = true; P.drag = null; P.letterSolved = false;
  P.letter = order.letter;
  P.ribbonWrap = { hDone: false, vDone: false, hProg: 0, vProg: 0, hTarget: 0, vTarget: 0, threshold: 80, bowT: 0 };
  const home = workshop.getBoxHome();
  P.box = createWrapBox(1.3);
  P.box.position.copy(home); P.box.scale.setScalar(0.01); P.box.userData.born = performance.now();
  P.box.userData.home = home.clone(); P.box.visible = false;
  workshop.scene.add(P.box);
  P.flaps = P.box.userData.flaps; for (const f of P.flaps) { f.done = false; f.fold = 0; f.anim = null; f.arrow = null; f.ph = 0; }
  buildGuides(P);
  P.orderStart = performance.now();
  els.prepPrompt.classList.add('hidden'); els.toast.classList.remove('show');
  showLetterOverlay(order);
  els.orderCard.classList.add('hidden');
  updateOrderCard(order);
  updatePrepHud();
}

function makePaperCard(val, idx) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: paperTexture(val), roughness: 0.5, metalness: 0.04, emissive: '#ffffff', emissiveIntensity: 0.06 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 0.09), mat); g.add(card);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.06), new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.35, metalness: 0.5 })); back.position.z = -0.06; g.add(back);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 0.7), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit);
  g.userData = { kind: 'paper', val, idx, hit };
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
    it.position.copy(homes[k]); if (kind === 'paper') { it.position.y += 0.64; }
    it.userData = { ...it.userData, correct: val === correct, born: now, wrongUntil: 0, shakeUntil: 0, alive: true, home: homes[k].clone(), dragging: false, returning: null, velX: 0, velY: 0 };
    it.scale.setScalar(0.01);
    workshop.scene.add(it); P.tray.push(it);
  });
}

function clearTrayWithPop() {
  const P = G.prep;
  for (const it of P.tray) { it.userData.alive = false; it.userData.leaving = true; it.userData.leaveT = performance.now(); }
}

function pickTrayItem(px, py, kind) {
  const P = G.prep; if (!P) return null;
  workshop.scene.updateMatrixWorld(true); // 갓 만든 트레이 아이템의 월드 행렬을 최신화 (느린 기기에서 레이캐스트 어긋남 방지)
  pointerNdc({ clientX: px, clientY: py }); raycaster.setFromCamera(ndc, workshop.camera);
  let best = null, bd = Infinity;
  for (const it of P.tray) {
    if (!it.userData.alive || it.userData.leaving || it.userData.kind !== kind) continue;
    const h = raycaster.intersectObject(it.userData.hit, false);
    if (h.length && h[0].distance < bd) { bd = h[0].distance; best = it; }
  }
  if (best) return best;
  let sd = isTouch() ? 120 : 88, near = null;
  for (const it of P.tray) { if (!it.userData.alive || it.userData.leaving || it.userData.kind !== kind) continue; const sc = itemScreen(it); const d = Math.hypot(sc.x - px, sc.y - py); if (d < sd) { sd = d; near = it; } }
  return near;
}
function pickFlap(px, py) {
  const P = G.prep; if (!P || !P.box) return null;
  pointerNdc({ clientX: px, clientY: py }); raycaster.setFromCamera(ndc, workshop.camera);
  let best = null, bd = Infinity;
  for (const f of P.flaps) {
    if (f.done) continue;
    f.pivot.updateWorldMatrix(true, true);
    const h = raycaster.intersectObject(f.mesh, false);
    if (h.length && h[0].distance < bd) { bd = h[0].distance; best = f; }
  }
  if (best) return best;
  let sd = isTouch() ? 115 : 82, near = null;
  for (const f of P.flaps) {
    if (f.done) continue;
    const sc = flapScreen(f); const d = Math.hypot(sc.x - px, sc.y - py);
    if (d < sd) { sd = d; near = f; }
  }
  return near;
}
function flapScreen(f) {
  const v = f.centerLocal.clone(); f.pivot.updateWorldMatrix(true, false); v.applyMatrix4(f.pivot.matrixWorld);
  return toScreen(v, workshop.camera);
}
function boxScreenInfo() {
  const P = G.prep; if (!P || !P.box) return { x: 0, y: 0, r: 90, dropR: 150 };
  const home = P.box.userData.home || workshop.getBoxHome();
  const c = new THREE.Vector3(home.x, home.y + 0.65, home.z);
  const s = toScreen(c, workshop.camera);
  const s1 = toScreen(c.clone().add(new THREE.Vector3(1.2, 0, 0)), workshop.camera);
  const r = Math.hypot(s1.x - s.x, s1.y - s.y);
  return { x: s.x, y: s.y, r, dropR: Math.max(100, r * 1.65) };
}
function sleighScreenInfo() {
  const a = new THREE.Vector3(); workshop.stackAnchor.getWorldPosition(a); a.y += 0.7;
  const s = toScreen(a, workshop.camera);
  const s1 = toScreen(a.clone().add(new THREE.Vector3(1.5, 0, 0)), workshop.camera);
  const r = Math.hypot(s1.x - s.x, s1.y - s.y);
  return { x: s.x, y: s.y, r, dropR: Math.max(118, r * 1.9) };
}

function startItemDrag(e, it) {
  const P = G.prep; const px = e.clientX, py = e.clientY;
  const isPaper = it.userData.kind === 'paper';
  P.drag = { kind: 'item', pointerId: e.pointerId, item: it, startX: px, startY: py, x: px, y: py, lx: px, ly: py, moved: false, progress: 0, planeY: isPaper ? 1.95 : 1.62, tx: it.position.x, tz: it.position.z };
  it.userData.dragging = true; it.userData.returning = null;
  audio.sfx('hover');
  try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { }
  els.canvas.style.cursor = 'grabbing';
  showDragRing(px, py, 0, false);
}
function startFlapDrag(e, f) {
  const P = G.prep; const px = e.clientX, py = e.clientY;
  P.drag = { kind: 'flap', pointerId: e.pointerId, flap: f, startX: px, startY: py, x: px, y: py, lx: px, ly: py, moved: false, progress: 0, fold: f.fold, toward: 0 };
  audio.sfx('hover');
  try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { }
  els.canvas.style.cursor = 'grabbing';
  showDragRing(px, py, 0, false);
}
function startWrapDrag(e) {
  const P = G.prep; const px = e.clientX, py = e.clientY;
  P.drag = { kind: 'wrap', pointerId: e.pointerId, startX: px, startY: py, x: px, y: py, lx: px, ly: py, moved: false, progress: 0, threshold: 80 };
  try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { }
  showDragRing(px, py, 0, false);
}
function startBoxDrag(e) {
  const P = G.prep; const px = e.clientX, py = e.clientY; const home = P.box.userData.home;
  P.drag = { kind: 'box', pointerId: e.pointerId, startX: px, startY: py, x: px, y: py, lx: px, ly: py, moved: false, progress: 0, planeY: 1.72, tx: home.x, tz: home.z };
  P.box.userData.dragging = true; P.box.userData.returning = null; P.box.userData.velX = 0; P.box.userData.velY = 0;
  audio.sfx('hover');
  try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { }
  els.canvas.style.cursor = 'grabbing';
  showDragRing(px, py, 0, false);
}

// 정답/오답 처리 (드래그로 놓았을 때 · 키보드 1/2/3)
function keyPick(k) {
  const P = G.prep; if (!P || P.locked || P.paperAnim || P.bowAnim) return;
  if (!(P.stage === 'paper' || (P.stage === 'ribbon' && P.substep === 'pick'))) return;
  const it = P.tray[k]; if (!it || !it.userData.alive || it.userData.leaving) return;
  const now = performance.now(); if (now < it.userData.wrongUntil) return;
  if (it.userData.correct) { P.tray = P.tray.filter(x => x !== it); workshop.scene.remove(it); disposeDeep(it); }
  resolvePick(P, it);
}
function resolvePick(P, it) {
  const now = performance.now(); if (now < it.userData.wrongUntil) return;
  const order = P.orders[P.round];
  if (!it.userData.correct) {
    P.wrongSteps++; P.combo = 0; P.score = Math.max(0, P.score - 20);
    it.userData.wrongUntil = now + 650; it.userData.shakeUntil = now + 430;
    audio.sfx('wrong');
    showFloat(els.comboFloat, '-20  앗, 다른 ' + (P.stage === 'paper' ? '포장지!' : '리본!'), 'bad');
    showToast(els.toast, P.stage === 'paper' ? '주문 카드의 포장지 색·무늬를 다시 확인해요!' : '주문 카드의 리본 색을 다시 확인해요!', false, 1500);
    updatePrepHud();
    return false;
  }
  // 정답!
  P.locked = true; P.correctSteps++; P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo);
  const gain = (P.stage === 'paper' ? PREP_ROUND_PAPER_GAIN : PREP_ROUND_RIBBON_GAIN) + Math.min(56, (P.combo - 1) * 8);
  P.score += gain;
  audio.sfx(P.stage === 'paper' ? 'wrap' : 'ribbon'); audio.sfx('combo', { combo: P.combo });
  showFloat(els.comboFloat, `+${gain}${P.combo >= 2 ? ` 🔥x${P.combo}` : ''}`, 'good');
  const u = P.box.userData; const home = P.box.userData.home;
  if (P.stage === 'paper') {
    const tex = paperTexture(it.userData.val);
    u.paperMat.map = tex; u.paperMat.needsUpdate = true;
    u.bodyMat.map = tex; u.bodyMat.color.set('#ffffff'); u.bodyMat.needsUpdate = true;
    u.lidMat.map = tex; u.lidMat.color.set('#ffffff'); u.lidMat.needsUpdate = true;
    u.sheet.visible = true; u.sheet.position.y = u.topY + 1.0; u.sheet.scale.set(0.35, 1, 0.35); u.sheet.rotation.y = 0.4;
    clearTrayWithPop();
    P.stage = 'fold'; P.substep = 'fold';
    P.paperAnim = { t: 0, phase: 'sheet' };
    setOrderHint('fold'); els.ocHint.dataset.step = 'fold';
  } else {
    const info = RIBBON_COLORS[it.userData.val];
    u.ribbonMat.color.set(info.hex); u.ribbonMat.emissive.set(info.hex);
    u.bands.visible = true; u.r1.scale.y = 0.02; u.r2.scale.x = 0.02; u.t1.scale.z = 0.02; u.t2.scale.x = 0.02;
    clearTrayWithPop();
    P.stage = 'ribbon'; P.substep = 'wrap';
    P.ribbonWrap = { hDone: false, vDone: false, hProg: 0, vProg: 0, hTarget: 0, vTarget: 0, threshold: 80, bowT: 0 };
    P.locked = false;
    setOrderHint('ribbon'); els.ocHint.dataset.step = 'ribbon';
  }
  updatePrepHud();
  return true;
}
function completeFlap(P, f) {
  f.done = true; f.anim = { t: 0, dur: 0.44, from: f.fold, to: 1 };
  audio.sfx('fold');
  const wc = f.centerLocal.clone(); f.pivot.updateWorldMatrix(true, false); wc.applyMatrix4(f.pivot.matrixWorld);
  prepSparks.burst(wc.x, Math.max(wc.y, 1.5) + 0.15, wc.z, { count: 10, colors: ['#ffe066', '#fff3b0', '#ffffff'], speed: 1.7, up: 1.3, size: 0.7, life: 0.5, gravity: 2.2 });
  const remain = P.flaps.filter(x => !x.done).length;
  if (remain === 0) {
    P.locked = true; P.foldDoneAt = performance.now() + 430;
    audio.sfx('ribbon');
  } else {
    showToast(els.toast, `덮개 ${remain}장 남았어요! 화살표를 따라 끌어 접어요 ✨`, true, 1100);
  }
  setOrderHint('fold');
  updatePrepHud();
}
function completeRibbonStroke(axis) {
  const P = G.prep; if (!P || P.stage !== 'ribbon' || P.substep !== 'wrap') return;
  const rb = P.ribbonWrap;
  if (axis === 'h' && !rb.hDone) { rb.hDone = true; rb.hTarget = 1; audio.sfx('stroke'); }
  if (axis === 'v' && rb.vDone) return;
  if (axis === 'v' && !rb.vDone) { rb.vDone = true; rb.vTarget = 1; audio.sfx('stroke'); }
  P.drag = null; hideDragRing(); els.canvas.style.cursor = 'default';
  if (rb.hDone && rb.vDone) {
    // 나비 매듭 톡!
    P.locked = true; P.bowAnim = { t: 0, dur: 0.62 };
    const u = P.box.userData; u.bow.visible = true; u.bow.scale.setScalar(0.01); u.bow.rotation.y = -0.9;
    audio.sfx('ribbon');
    const home = P.box.userData.home;
    prepSparks.burst(home.x, home.y + 1.5, home.z, { count: 18, colors: ['#ffe066', '#fff3b0', '#ffffff', '#ff9f1c'], speed: 2.4, up: 2.0, size: 0.8, life: 0.6, gravity: 2.2 });
    setOrderHint('load');
  } else {
    setOrderHint('ribbon');
  }
  updatePrepHud();
}

function loadGift() {
  const P = G.prep; if (G.state !== 'prep' || !P || P.locked || P.stage !== 'load' || !P.box) return;
  P.locked = true; P.correctSteps++; P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo);
  P.drag = null; hideDragRing(); els.canvas.style.cursor = 'default';
  const now = performance.now();
  const rt = (now - P.orderStart) / 1000; P.lastRoundTime = rt;
  const speedBonus = rt <= 6.0 ? 70 : rt <= 9 ? 45 : rt <= 13 ? 25 : 10;
  const comboBonus = Math.min(90, (P.combo - 1) * 10);
  const gain = 100 + speedBonus + comboBonus;
  P.score += gain;
  const order = P.orders[P.round];
  const slotIdx = P.round;
  const box = P.box; P.box = null;
  box.userData.dragging = false; box.userData.returning = null;
  box.userData.hit.visible = false;
  const from = box.position.clone(); const to = P.slotWorld[slotIdx].clone();
  P.flying.push(box);
  box.userData.fly = { t: 0, dur: 0.55, from, to, slotIdx, order };
  els.prepPrompt.classList.add('hidden');
  if (P.guides) { if (P.guides.sleighZone) P.guides.sleighZone.visible = false; if (P.guides.path) P.guides.path.visible = false; if (P.guides.shadow) P.guides.shadow.visible = false; }
  audio.sfx('whoosh');
  showFloat(els.comboFloat, `+${gain}${P.combo >= 2 ? ` 🔥x${P.combo}` : ''}  ${rt <= 6 ? '⚡빠름!' : ''}`, 'good');
  updatePrepHud();
}

function finishFlying(box, fl) {
  const P = G.prep;
  const order = fl.order;
  const gft = createPatternGift(order.paper, RIBBON_COLORS[order.ribbon].hex, 0.42);
  gft.position.copy(fl.to); gft.rotation.y = workshop.stackYaw; gft.scale.setScalar(0.01);
  gft.userData = { born: performance.now(), arrived: true };
  workshop.scene.add(gft); P.stackGifts.push(gft);
  workshop.scene.remove(box); disposeDeep(box);
  P.flying = P.flying.filter(b => b !== box);
  audio.sfx('land');
  workshop.bounceSleigh(-1.25);
  prepSparks.burst(fl.to.x, fl.to.y + 0.3, fl.to.z, { count: 18, colors: ['#ffe066', '#ffd166', '#ffffff'], speed: 2.4, up: 1.8, size: 0.85, life: 0.65, gravity: 2.5 });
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
  clearGuides(P);
  P.letter = null; P.letterSolved = false;
  els.letterOverlay.classList.add('hidden');
  updatePrepHud();
  G.state = 'departing'; G.depart = { t: 0, burst: 0 };
  els.orderCard.classList.add('hidden'); els.prepPrompt.classList.add('hidden'); els.toast.classList.remove('show');
  showBanner('🚀 썰매 출발!', `${displayTargetsText()} · 준비 ${P.prepTime}초 · 정확도 ${Math.round(P.accuracy * 100)}%`, 1700);
  audio.sfx('depart'); audio.sfx('fanfare');
  const sp = workshop.stackAnchor.getWorldPosition(new THREE.Vector3());
  prepSparks.burst(sp.x, 3, sp.z, { count: 60, colors: ['#ffe066', '#ff8c1a', '#ffffff', '#22ff88'], speed: 5, up: 4.5, size: 1.2, life: 1.1, gravity: 2.2 });
}
function displayTargetsText() { const P = G.prep; return `${P.orders.length}채 집 배달`; }
function setOrderHint(stage) {
  const P = G.prep; const remain = P ? P.flaps.filter(f => !f.done).length : 0;
  const rb = P ? P.ribbonWrap : { hDone: false, vDone: false };
  const wrapText = rb.vDone ? '④ 나비 매듭 완성!' : rb.hDone ? '④ 이제 상자 위를 <b>세로로 드래그</b>해서 리본을 완성!' : '④ 상자 위를 <b>가로로 드래그</b>해서 리본을 감아요!';
  const hints = {
    paper: '① 주문과 같은 포장지를 <b>상자 위로 드래그</b>! <span class="kbdhint"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></span>',
    fold: `② 빛나는 <b>화살표 덮개</b>를 <b>상자 가운데로 드래그</b>해 접기! (남은 덮개 ${remain}장)`,
    ribbon: P && P.substep === 'wrap' ? wrapText : '③ 주문과 같은 색 리본을 <b>상자 위로 드래그</b>! <span class="kbdhint"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></span>',
    load: '⑤ 완성된 선물을 <b>썰매 위로 드래그</b>해 싣기! <span class="kbdhint"><kbd>Space</kbd></span>'
  };
  els.ocHint.innerHTML = hints[stage] || '';
}

function enterDelivery() {
  const P = G.prep;
  // 입장 방식(굴뚝/창문)을 골고루 섞는다 — 시작은 랜덤, 이후 번갈아(연속 같은 방식 방지)
  const startType = G.lastEntryType === 'chimney' ? 'window' : G.lastEntryType === 'window' ? 'chimney' : (Math.random() < 0.5 ? 'chimney' : 'window');
  const targets = P.orders.map((o, k) => ({ houseIdx: o.houseIdx, child: o.child, wish: o.wish, giftEmoji: o.giftEmoji, styleIdx: o.styleIdx, themeIdx: o.themeIdx, themeName: o.themeName, pet: o.pet, family: o.family, order: o, done: false, entryType: k % 2 === 0 ? startType : (startType === 'chimney' ? 'window' : 'chimney') }));
  const D = {
    pos: new THREE.Vector3(0, 28, 0), yaw: 0, pitch: 0, roll: 0, speed: 26,
    timeLeft: MAX_DELIVERY_TIME, score: 0, combo: 0, maxCombo: 0, delivered: 0,
    boost: P.boostMax, boostMax: P.boostMax, boosting: false,
    targets,
    dropCool: 0, startTime: performance.now(), endTime: 0, trailAcc: 0, enterCool: 0
  };
  G.del = D; G.state = 'delivery'; G.cutscene = null; G.entering = false; G.fpvLook.yaw = 0; G.fpvLook.pitch = 0; G.lookDrag = null;
  els.hudPrep.classList.add('hidden'); els.orderCard.classList.remove('hidden');
  els.hudDel.classList.remove('hidden'); els.hudInt.classList.add('hidden');
  els.aimPrompt.classList.add('hidden'); els.prepPrompt.classList.add('hidden');
  audio.setMusic('delivery');
  village.setMode('chase'); village.titleSleigh.visible = false;
  village.reset(D.targets.map(t => t.houseIdx));
  deliverySleigh.visible = true;
  for (const c of [...deliverySleigh.userData.stackAnchor.children]) if (c.userData && c.userData.isStackGift) deliverySleigh.userData.stackAnchor.remove(c);
  D.targets.forEach((t, k) => {
    const gft = createPatternGift(t.order.paper, RIBBON_COLORS[t.order.ribbon].hex, 0.42);
    const layer = k >= 4 ? 1 : 0, col = k % 4;
    gft.position.set((col - 1.5) * 0.5, 0.36 + layer * 0.44, 0.1); gft.rotation.y = Math.PI;
    gft.userData.isStackGift = true; deliverySleigh.userData.stackAnchor.add(gft);
  });
  const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
  village.snapChase(D.pos, fwd);
  fpvRig.visible = false;
  updateDropBtn(); updateTouchVisibility(); updateViewBtn(); updateHudDelivery();
  const nCh = targets.filter(t => t.entryType === 'chimney').length, nWn = targets.length - nCh;
  showBanner('🎁 선물 배달 시작!', `빛기둥 집 위에서 Enter / 🚪 들어가기 (굴뚝 ${nCh}채 · 창문 ${nWn}채) · V 1인칭`, 2100);
}

// ═══════════════════════════════════════════════════════════════════════════
// 2단계 · 도시 비행 + 집 안 입장 (v3: 랜덤 굴뚝/창문 컷신 · 1인칭)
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
  D.timeLeft -= dt;
  if (D.timeLeft <= 0) { D.timeLeft = 0; timeUp(); return; }
  // 조종 — 카메라 시선(+fwd) 기준: D = 화면 오른쪽(−yaw), A = 화면 왼쪽(+yaw)
  const keyLeft = keys.has('KeyA') || keys.has('ArrowLeft') || touch.left;
  const keyRight = keys.has('KeyD') || keys.has('ArrowRight') || touch.right;
  const keyUp = keys.has('KeyQ') || keys.has('ArrowUp') || touch.up;
  const keyDown = keys.has('ArrowDown') || touch.down;
  const boostKey = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.boost;
  const wantBoost = boostKey && D.boost > 0.5;
  D.boosting = wantBoost;
  if (wantBoost) { D.boost = Math.max(0, D.boost - dt * 24); } else { D.boost = Math.min(D.boostMax, D.boost + dt * 5.5); }
  const pend = pendingHouses();
  let near = null, nd = Infinity;
  for (const p of pend) { const dx = p.h.x - D.pos.x, dz = p.h.z - D.pos.z; const d = Math.hypot(dx, dz); if (d < nd) { nd = d; near = p; } }
  if (!wantBoost && nd <= TARGET_RADIUS + 5) D.speed += (13 - D.speed) * Math.min(1, dt * 4.5);
  const turn = (keyRight ? 1 : 0) - (keyLeft ? 1 : 0);
  D.yaw -= turn * dt * 1.95; // D(오른쪽)를 누르면 화면 오른쪽(−X 쪽)으로 선회
  const alt = ((keyUp ? 1 : 0) - (keyDown ? 1 : 0)) * dt * 15;
  D.pos.y = clamp(D.pos.y + alt, FLIGHT_MIN_Y, FLIGHT_MAX_Y);
  let targetSpeed = D.speed;
  if (wantBoost) targetSpeed = 46; else if (keys.has('KeyS')) targetSpeed = 15; else if (keys.has('KeyW')) targetSpeed = 36;
  D.speed += (targetSpeed - D.speed) * Math.min(1, dt * 3.2);
  if (wantBoost && Math.random() < 0.25) audio.sfx('boost');
  // 선회 시 부드러운 롤/피치 틸팅 (오른쪽 선회 = 오른쪽이 아래로)
  D.roll += (turn * 0.4 - D.roll) * Math.min(1, dt * 5);
  const targetPitch = (keyUp ? -0.16 : keyDown ? 0.13 : 0) + (wantBoost ? -0.05 : 0);
  D.pitch += (targetPitch - D.pitch) * Math.min(1, dt * 4);
  const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
  D.pos.addScaledVector(fwd, D.speed * dt);
  const rXZ = Math.hypot(D.pos.x, D.pos.z);
  if (rXZ > ARENA_RADIUS) {
    const k = ARENA_RADIUS / rXZ; D.pos.x *= k; D.pos.z *= k;
    if (rXZ - ARENA_RADIUS > 0.01) { showToast(els.delToast, '도시 밖이에요! 빛기둥 쪽으로 돌아와요 🎄', true, 1300); }
  }
  // 썰매 자세
  deliverySleigh.position.copy(D.pos); deliverySleigh.position.y += Math.sin(t * 2.2) * 0.25;
  deliverySleigh.rotation.set(D.pitch + Math.sin(t * 1.7) * 0.02, D.yaw, D.roll);
  deliverySleigh.userData.santa.visible = G.view !== 'first';
  deliverySleigh.updateMatrixWorld(true);
  animateReindeer(deliverySleigh, t, 1, { speed: clamp(D.speed / 26, 0.6, 1.6) });
  // 눈보라 꼬리 트레일
  D.trailAcc -= dt;
  if (D.trailAcc <= 0) {
    D.trailAcc = 0.028;
    const back = tmpV1.copy(D.pos).addScaledVector(fwd, -1.6);
    for (let k = 0; k < 2; k++) {
      village.sparks.spawn(back.x + (Math.random() - 0.5) * 1.6, back.y - 0.2 + (Math.random() - 0.5) * 0.6, back.z + (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.0, 0.4 + Math.random() * 0.7, (Math.random() - 0.5) * 1.0, Math.random() < 0.5 ? '#ffe066' : (Math.random() < 0.5 ? '#ffffff' : '#bfe0ff'), 0.8 + Math.random() * 0.8, 0.7, 0.15, 0.55);
    }
  }
  // 조준 링 & 안내
  const inRange = !!near && nd <= TARGET_RADIUS && D.pos.y >= TARGET_MIN_Y - 0.5;
  village.setRing(near ? near.h : null, inRange);
  G._near = near; G._nd = nd; G._inRange = inRange;
  els.aimPrompt.classList.toggle('hidden', !inRange);
  els.dropBtn.classList.toggle('ready', inRange);
  if (inRange) {
    const icon = near.t.entryType === 'window' ? '🪟' : '🧱';
    els.aimPrompt.innerHTML = `🚪 <b>Enter</b> / <b>🚪 버튼</b> — ${near.t.child}의 집으로 들어가기! ${icon}`;
  }
  updateHudDelivery();
  if (now - (G._lastHud || 0) > 90) { G._lastHud = now; updateCompassAndGuide(pend, nd, near); drawRadar(pend, inRange); }
}

function tryEnterHouse() {
  const D = G.del; if (G.state !== 'delivery' || !D || G.entering || G.cutscene) return;
  const near = G._near;
  const ok = near && G._nd <= TARGET_RADIUS + 6 && D.pos.y >= TARGET_MIN_Y - 2;
  if (!ok) {
    showToast(els.delToast, '빛기둥이 빛나는 집 위(초록 링)에서 들어갈 수 있어요!', true, 1300);
    return;
  }
  enterHouse(near.t.houseIdx);
}

const tmpV1 = new THREE.Vector3(); const tmpA = new THREE.Vector3();
function enterHouse(houseIdx) {
  if (G.state !== 'delivery' || G.entering || G.cutscene) return;
  const D = G.del; const tgt = D.targets.find(x => x.houseIdx === houseIdx && !x.done); if (!tgt) return;
  const h = village.houses[houseIdx];
  const type = tgt.entryType || (Math.random() < 0.5 ? 'chimney' : 'window');
  tgt.entryType = type; G.lastEntryType = type;
  G.entering = true;
  G.cutscene = { target: tgt, houseIdx, type, t: 0, switched: false, fadeShown: false };
  cutscene.reset();
  const cap = cutscene.start(h, type);
  els.cutCaption.textContent = cap; els.cutCaption.classList.remove('hidden');
  els.aimPrompt.classList.add('hidden'); els.dropBtn.classList.remove('ready');
  els.toast.classList.remove('show'); els.delToast.classList.remove('show');
  deliverySleigh.visible = false; fpvRig.visible = false;
  village.setRing(null, false);
  audio.sfx('door');
  audio.sfx(type === 'chimney' ? 'whoosh' : 'slide');
  updateViewBtn();
}

function updateFpvFlightCamera(D, dt, t) {
  const look = G.fpvLook;
  if (!look.dragging) { look.yaw += (0 - look.yaw) * Math.min(1, dt * 2.4); look.pitch += (0 - look.pitch) * Math.min(1, dt * 2.4); }
  const santa = deliverySleigh.userData.santa;
  const eye = tmpA.set(0, 1.235, 0.35);
  santa.localToWorld(eye);
  const yaw = D.yaw + look.yaw;
  const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const pitch = -0.15 + look.pitch + D.pitch * 0.4;
  const target = eye.clone().addScaledVector(dir, 10);
  target.y += Math.tan(pitch) * 10;
  // 살짝 오른손잡이 시점 오프셋? 아니오 — 눈높이 그대로
  const cam = village.camera;
  cam.position.copy(eye);
  cam.up.set(0, 1, 0);
  cam.lookAt(target);
  cam.rotateZ(-D.roll * 0.6);
}

async function beginInteriorFromCutscene(cs) {
  const D = G.del; const tgt = cs.target; const houseIdx = cs.houseIdx;
  const h = village.houses[houseIdx];
  cutscene.reset(); G.cutscene = null;
  const theme = ROOM_THEMES[((tgt.themeIdx || 0) % ROOM_THEMES.length + ROOM_THEMES.length) % ROOM_THEMES.length];
  G.interior = { houseIdx, child: tgt.child, wish: tgt.wish, giftEmoji: tgt.giftEmoji, themeName: theme.name, themeId: theme.id, pet: tgt.pet || null, family: !!tgt.family, styleIdx: tgt.styleIdx, order: tgt.order, enteredAt: performance.now(), placed: false, inZone: false, wasInZone: false, exiting: false, autoExitAt: 0, entryType: cs.type };
  const sty = CHILD_STYLES[tgt.styleIdx % CHILD_STYLES.length];
  interior.enter({ themeIdx: tgt.themeIdx || 0, child: sty, pet: tgt.pet || null, family: !!tgt.family, landing: cs.type, paper: tgt.order.paper, ribbon: RIBBON_COLORS[tgt.order.ribbon].hex });
  interior.resize(window.innerWidth / window.innerHeight);
  G.state = 'interior';
  els.hudDel.classList.add('hidden'); els.aimPrompt.classList.add('hidden'); els.dropBtn.classList.remove('ready');
  els.hudInt.classList.remove('hidden');
  const petText = tgt.pet === 'cat' ? '와 고양이' : tgt.pet === 'dog' ? '와 강아지' : (tgt.family ? '와 가족' : '');
  els.intHouse.textContent = `🏠 ${tgt.child}네 ${theme.name} · 잠자는 ${tgt.child}${petText}`;
  els.intWish.textContent = `${tgt.giftEmoji || '🎁'} ${tgt.wish}`;
  els.intToast.classList.remove('show'); els.intToast.textContent = ''; void h;
  els.intCombo.textContent = D.combo;
  els.intPrompt.textContent = cs.type === 'chimney' ? '🧱 굴뚝에서 착지하는 중...' : '🪟 창문으로 살금 들어오는 중...';
  els.intPrompt.classList.remove('done', 'inzone');
  audio.setMusic('title');
  updateDropBtn(); updateTouchVisibility(); updateViewBtn();
  els.intFloat.classList.remove('show');
  interior.setView(G.view);
  if (G.view === 'first') interior.faceFpTo(-0.2, 0.8);
  setTimeout(() => { fadeOn(false); }, 80);
  audio.sfx(cs.type === 'chimney' ? 'poof' : 'bell');
}

function updateInterior(dt, t, now) {
  const I = G.interior; if (!I) return;
  const landingNow = interior.landingActive;
  if (G.entering && !landingNow) {
    G.entering = false;
    els.cutCaption.classList.add('hidden');
    els.intPrompt.textContent = '🚶 트리 앞 빛나는 곳으로 걸어가서 선물을 놓아요!';
    els.intPrompt.classList.remove('done', 'inzone');
    audio.sfx('bell');
    updateViewBtn();
  }
  const s = interior.santa.position;
  let mx = 0, mz = 0;
  const canMove = !I.exiting && !landingNow && !G.entering;
  if (canMove) {
    if (interior.view === 'first') {
      // 1인칭: 카메라(시선) 기준 상대 이동. A/D = 화면 좌/우, W/S = 앞/뒤. ←/→ 는 시선 회전.
      const yaw = interior.fpYaw;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // 카메라 앞
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);  // 카메라 오른쪽
      let f = 0, r = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp') || touch.up) f += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown') || touch.down) f -= 1;
      if (keys.has('KeyD') || touch.right) r += 1;
      if (keys.has('KeyA') || touch.left) r -= 1;
      if (keys.has('ArrowLeft')) interior.turnFp(1.9 * dt);
      if (keys.has('ArrowRight')) interior.turnFp(-1.9 * dt);
      mx = fx * f + rx * r; mz = fz * f + rz * r;
    } else {
      if (keys.has('KeyW') || keys.has('ArrowUp') || touch.up) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown') || touch.down) mz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight') || touch.right) mx += 1;
    }
  }
  const moving = (mx !== 0 || mz !== 0);
  interior.walkMoving = moving;
  if (moving) {
    const len = Math.hypot(mx, mz); mx /= len; mz /= len;
    const sp = 4.4;
    s.x = clamp(s.x + mx * sp * dt, -4.9, 4.9);
    s.z = clamp(s.z + mz * sp * dt, -3.15, 3.35);
    if (interior.view === 'third') {
      const ty = Math.atan2(mx, mz);
      let diff = ty - interior.santa.rotation.y; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      interior.santa.rotation.y += diff * Math.min(1, dt * 12);
    }
  }
  const dist = Math.hypot(s.x - interior.zone.x, s.z - interior.zone.z);
  const inZone = dist <= interior.zone.r;
  I.inZone = inZone; I.dist = dist;
  interior.update(dt, t);
  if (!I.placed) {
    if (landingNow || G.entering) {
      // 착지 연출 중에는 안내 유지
      els.dropBtn.classList.remove('ready');
    } else if (inZone) {
      if (!I.wasInZone) { I.wasInZone = true; audio.sfx('hover'); }
      els.intPrompt.textContent = '🎁 Space 또는 놓기 버튼 — 선물을 트리 밑에 놓기!';
      els.intPrompt.classList.add('inzone'); els.intPrompt.classList.remove('done');
      els.dropBtn.classList.toggle('ready', !interior.placing);
    } else {
      els.intPrompt.textContent = '🚶 트리 앞 빛나는 곳으로 걸어가서 선물을 놓아요!';
      els.intPrompt.classList.remove('inzone', 'done');
      els.dropBtn.classList.remove('ready');
    }
  } else {
    if (!I.autoExitAt) I.autoExitAt = now + 4200;
    if (now >= I.autoExitAt && !I.exiting) exitHouse();
    els.dropBtn.classList.toggle('ready', !I.exiting);
  }
}

function placeGift() {
  const I = G.interior; if (!I || G.state !== 'interior' || I.placed || I.exiting || G.entering) return;
  if (interior.landingActive) return;
  if (!I.inZone) { showFloat(els.intFloat, '빛나는 곳으로 더 가까이!', 'bad'); return; }
  const D = G.del; const o = I.order;
  I.placed = true; I.placedAt = performance.now();
  interior.placeGift(o.paper, RIBBON_COLORS[o.ribbon].hex);
  if (interior.view === 'third') interior.santa.rotation.y = Math.atan2(interior.zone.x - interior.santa.position.x, interior.zone.z - interior.santa.position.z);
  audio.sfx('whoosh'); setTimeout(() => { try { audio.sfx('bell'); } catch (e) { } }, 330);
  D.combo++; D.maxCombo = Math.max(D.maxCombo, D.combo);
  const fast = (I.placedAt - I.enteredAt) / 1000 <= 10;
  const gain = 200 + Math.min(10, D.combo - 1) * 25 + (fast ? 50 : 0);
  D.score += gain; D.delivered++;
  D.targets.find(x => x.houseIdx === I.houseIdx).done = true;
  village.markDone(I.houseIdx);
  els.intCombo.textContent = D.combo;
  showFloat(els.intFloat, `+${gain}${fast ? ' ✨신속 배달!' : ''}${D.combo >= 2 ? ` 🔥x${D.combo}` : ''}`, 'good');
  els.intPrompt.textContent = `💤 ${dispName(I.child)}는 쿨쿨 자고 있어요... 🚪 Enter / 나가기 버튼으로 다음 집으로!`;
  els.intPrompt.classList.add('done'); els.intPrompt.classList.remove('inzone');
  const giftName = I.wish || o.wish;
  showToast(els.intToast, `💌 ${I.child}가 바라던 ${giftName}${josaEul(giftName)} 잘 전해줬어요!`, true, 3200);
  updateDropBtn(); updateHudDelivery();
}

function exitHouse() {
  const I = G.interior; if (!I || I.exiting || G.state !== 'interior' || interior.landingActive) return;
  I.exiting = true; audio.sfx('door');
  fadeOn(true);
  const houseIdx = I.houseIdx;
  setTimeout(() => {
    const D = G.del;
    els.hudInt.classList.add('hidden'); els.intFloat.classList.remove('show'); els.cutCaption.classList.add('hidden');
    els.intPrompt.classList.remove('done', 'inzone');
    G.interior = null; G.entering = false; G.lookDrag = null;
    const h = village.houses[houseIdx];
    D.pos.set(h.x, 28, h.z); D.speed = 26; D.roll = 0; D.pitch = 0;
    D.yaw = Math.atan2(-h.x, -h.z); // 도시 중심(다음 집들)을 바라보며 출발
    const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
    village.snapChase(D.pos, fwd);
    deliverySleigh.visible = true;
    deliverySleigh.position.copy(D.pos); deliverySleigh.rotation.set(0, D.yaw, 0); deliverySleigh.userData.santa.visible = G.view !== 'first';
    deliverySleigh.updateMatrixWorld(true);
    G.fpvLook.yaw = 0; G.fpvLook.pitch = 0;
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
    updateDropBtn(); updateTouchVisibility(); updateViewBtn(); updateHudDelivery();
    showBanner('다음 집으로!', `남은 집 ${D.targets.length - D.delivered}채 · 빛기둥을 따라가요!`, 1400);
    fadeOn(false);
  }, 260);
}

function timeUp() {
  if (G.state !== 'delivery') return;
  G.state = 'timeup'; G.del.endTime = performance.now();
  audio.setMusic('off'); audio.sfx('miss');
  village.setRing(null, false); els.aimPrompt.classList.add('hidden');
  els.hudDel.classList.add('hidden'); els.touchControls.classList.add('hidden'); els.cutCaption.classList.add('hidden');
  const D = G.del; const P = G.prep;
  G.result = { total: 0, prepScore: P.score, deliveryScore: D.score, comboBonus: 0, timeBonus: 0, prepTime: P.prepTime, deliveryTime: Math.round((MAX_DELIVERY_TIME) * 10) / 10, accuracy: P.accuracy, maxCombo: Math.max(P.maxCombo, D.maxCombo), houses: D.targets.length, delivered: D.delivered, timeUp: true };
  els.rcTitle.textContent = '⏰ 시간 초과!'; els.rcSub.textContent = `${D.delivered}/${D.targets.length}채 집에 배달했어요 · 다시 도전!`;
  fillResult(); els.screenClear.classList.remove('hidden'); els.btnRegister.classList.add('hidden'); els.autoReg.parentElement.style.display = 'none';
  village.setMode('title'); updateViewBtn();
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
  els.hudDel.classList.add('hidden'); els.touchControls.classList.add('hidden'); els.cutCaption.classList.add('hidden');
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
  updateViewBtn();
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
  els.prepBar.style.width = `${Math.min(100, (P.correctSteps / (P.orders.length * 4)) * 100)}%`;
  els.prepCount.textContent = `${P.loaded} / ${P.orders.length}`;
  const chipIdx = { letter: 0, paper: 1, fold: 2, ribbon: 3, load: 4 };
  const cur = chipIdx[P.stage] !== undefined ? chipIdx[P.stage] : 0;
  els.ocSteps.querySelectorAll('.oc-step').forEach(el => { const i = chipIdx[el.dataset.step]; el.classList.toggle('active', i === cur); el.classList.toggle('done', i < cur); });
}
function updateOrderCard(order) {
  const disp = dispName(order.child);
  els.ocHouse.textContent = `${G.prep.round + 1}번째 손님 · ${order.child}네 집 (${order.themeName || ROOM_THEMES[order.themeIdx % ROOM_THEMES.length].name})`;
  els.ocWish.textContent = `💌 ${disp}의 소원: ${order.giftEmoji || '🎁'} ${order.wish}`;
  const ctx = els.ocPaperSwatch.getContext('2d'); drawPattern(ctx, PAPER_DEFS[order.paper], 40);
  els.ocPaperName.textContent = PAPER_DEFS[order.paper].name;
  els.ocRibSwatch.style.background = RIBBON_COLORS[order.ribbon].hex;
  els.ocRibName.textContent = RIBBON_COLORS[order.ribbon].name;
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

// 나침반 · 거리 안내 · 레이더 (v3: 화면 기준 좌/우/앞을 정확히)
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
  for (let i = compassDots.length - 1; i >= 0; i--) {
    if (!pendingIdx.has(i)) continue;
    const h = village.houses[i]; const d = compassDots[i];
    const bearing = Math.atan2(h.x - D.pos.x, h.z - D.pos.z); // 전방(+fwd) 기준 방위
    const rel = angleDiff(bearing, D.yaw);
    // 카메라 오른쪽 = 화면 오른쪽 → rel이 음수면 오른쪽
    const deg = -rel * 180 / Math.PI;
    if (Math.abs(deg) <= 80) { d.style.left = `${50 + (deg / 80) * 46}%`; d.style.opacity = 1; d.textContent = h.index === (near ? near.h.index : -1) ? '🎯' : '🏠'; }
    else d.style.display = 'none';
  }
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
  // 카메라(썰매) 기준: 앞 = 위(−y), 화면 오른쪽 = +x
  const s = Math.sin(D.yaw), c = Math.cos(D.yaw);
  // 전방(+fwd) 성분 = dx*s + dz*c, 오른쪽 성분 = -dx*c + dz*s
  const toXY = (wx, wz) => { const dx = wx - D.pos.x, dz = wz - D.pos.z; const right = -dx * c + dz * s; const fwd = dx * s + dz * c; return [cx + clamp(right / range, -1, 1) * R, cy - clamp(fwd / range, -1, 1) * R]; };
  for (const p of pend) {
    const [px, py] = toXY(p.h.x, p.h.z);
    const isNear = G._near && p.h.index === G._near.h.index;
    ctx.beginPath(); ctx.arc(px, py, isNear ? 8 : 5.5, 0, Math.PI * 2);
    ctx.fillStyle = isNear ? (inRange ? '#22ff88' : '#ffcc33') : '#ff6b6b'; ctx.fill();
    if (isNear) { ctx.strokeStyle = 'rgba(34,255,136,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.stroke(); }
  }
  const [ox, oy] = toXY(0, 0); ctx.beginPath(); ctx.arc(ox, oy, 3, 0, Math.PI * 2); ctx.fillStyle = '#8ac926'; ctx.fill();
  // 북쪽(−Z) 표시
  const nRight = -(-1) * c + 0; // dx=0,dz=-1 → right = dz*s = -s? 정확히: right=-dx*c+dz*s = -s, fwd = dx*s+dz*c = -c
  const nRx = -0 * c + (-1) * s, nFx = 0 * s + (-1) * c;
  ctx.fillStyle = '#cfe0ff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('N', cx + clamp(nRx, -1, 1) * R * 0.86, cy - clamp(nFx, -1, 1) * R * 0.86 + 5);
  // 내 썰매 (항상 위를 향하는 화살표)
  ctx.beginPath();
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
  G.cutscene = null; G.lookDrag = null; cutscene.reset();
  deliverySleigh.visible = false; fpvRig.visible = false;
  els.screenClear.classList.add('hidden'); els.hudPrep.classList.add('hidden'); els.hudDel.classList.add('hidden'); els.hudInt.classList.add('hidden');
  els.screenTitle.classList.remove('hidden'); els.touchControls.classList.add('hidden');
  els.orderCard.classList.remove('hidden');
  els.banner.classList.add('hidden'); els.cutCaption.classList.add('hidden'); hideDragRing();
  els.letterOverlay.classList.add('hidden'); els.hudInt.classList.add('hidden'); els.intToast.classList.remove('show');
  village.titleSleigh.visible = true; village.setMode('title');
  const t8 = pickSpreadTargets(8); village.setTargets(t8);
  village.setRing(null, false); village.sparks.clear();
  els.nickTitle.value = G.nick;
  refreshTitleBest();
  updateViewBtn();
  fadeOn(false);
}

// ═══════════════════════════════════════════════════════════════════════════
// 메인 루프
// ═══════════════════════════════════════════════════════════════════════════
function frame(now) {
  requestAnimationFrame(frame);
  if (window.devicePixelRatio !== lastDpr) { lastDpr = window.devicePixelRatio; onResize(); }
  const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000)); last = now;
  const t = now / 1000; clock.t = t;
  if (G.state === 'title' || G.state === 'clear' || G.state === 'timeup') {
    village.setMode('title');
    updateTitleSleigh(dt, t);
    village.update(dt, t, village.camera);
    village.updateCamera(dt, t, null, null);
    if (G.state === 'clear') updateFireworks(dt, t);
    syncDroneCamera(village.camera);
    fpvRig.visible = false;
    renderer.render(village.scene, village.camera);
  } else if (G.state === 'prep' || G.state === 'departing') {
    workshop.update(dt, t);
    updatePrep(dt, t, now);
    prepSparks.update(dt);
    renderer.render(workshop.scene, workshop.camera);
  } else if (G.state === 'delivery') {
    if (G.cutscene) {
      const cs = G.cutscene; cs.t += dt;
      cutscene.update(dt, t);
      if (cs.t >= cutscene.state.fadeAt && !cs.fadeShown) { cs.fadeShown = true; fadeOn(true); }
      village.update(dt, t, village.camera);
      fpvRig.visible = false;
      renderer.render(village.scene, village.camera);
      if (cs.t >= cutscene.state.switchAt && !cs.switched) { cs.switched = true; beginInteriorFromCutscene(cs); }
    } else {
      updateDelivery(dt, t, now);
      if (G.state === 'delivery') {
        const D = G.del; const fwd = new THREE.Vector3(Math.sin(D.yaw), 0, Math.cos(D.yaw));
        village.update(dt, t, village.camera);
        if (G.view === 'first') { updateFpvFlightCamera(D, dt, t); fpvRig.visible = true; }
        else { fpvRig.visible = false; village.updateCamera(dt, t, D.pos, fwd); }
        syncDroneCamera(village.camera);
        renderer.render(village.scene, village.camera);
      } else fpvRig.visible = false;
    }
  } else if (G.state === 'interior') {
    updateInterior(dt, t, now);
    renderer.render(interior.scene, interior.camera);
  }
  if (G.state === 'prep') els.prepTimer.textContent = ((now - G.prep.startTime) / 1000).toFixed(1);
}

// 카메라 fov 연출 (부스터 / 1인칭)
function syncDroneCamera(cam) {
  const D = G.del;
  if (G.state === 'delivery' && D && !G.cutscene) {
    const fpv = G.view === 'first';
    const targetFov = fpv ? (D.boosting ? 74 : 64) : (D.boosting ? 66 : 58);
    cam.fov += (targetFov - cam.fov) * 0.12; cam.updateProjectionMatrix();
  } else if (G.state !== 'delivery' && cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); }
}

function updateTitleSleigh(dt, t) {
  const sl = village.titleSleigh; if (!sl.visible) return;
  const a = t * 0.12;
  const R = 52;
  sl.position.set(Math.sin(a) * R, 30 + Math.sin(t * 0.5) * 2.5, Math.cos(a) * R);
  sl.rotation.y = a + Math.PI / 2; sl.rotation.z = 0.12; sl.rotation.x = -0.04;
  animateReindeer(sl, t, 1);
  village.sparks.spawn && (Math.random() < 0.4) && village.sparks.spawn(sl.position.x + (Math.random() - 0.5) * 1.4, sl.position.y - 0.3, sl.position.z + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6, Math.random() < 0.5 ? '#ffe066' : '#fff3b0', 0.9 + Math.random() * 0.7, 0.7, 0.1, 0.7);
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
// 1단계 업데이트 (v3: 드래그 포장·접기·리본·적재 애니메이션)
// ═══════════════════════════════════════════════════════════════════════════
function fl0(g) { return g.userData.baseY ?? (g.userData.baseY = g.position.y); }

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
  // 날아가는 상자 (포물선)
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
    gft.position.y += (fl0(gft) - gft.position.y) * 0.25;
    gft.rotation.z = Math.sin(t * 2 + gft.userData.born) * 0.02;
  }
  // 트레이 아이템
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
    if (u.dragging) {
      const d = P.drag;
      if (d && d.kind === 'item' && d.item === it) {
        it.position.x += (d.tx - it.position.x) * Math.min(1, dt * 16);
        it.position.z += (d.tz - it.position.z) * Math.min(1, dt * 16);
        it.position.y += ((d.planeY + Math.sin(t * 9) * 0.05) - it.position.y) * Math.min(1, dt * 16);
        it.rotation.z = clamp(-(u.velX || 0) * 0.012, -0.5, 0.5);
        it.rotation.x = (isPaper ? -0.35 : 0) + clamp((u.velY || 0) * 0.01, -0.35, 0.35);
        it.rotation.y += dt * 1.4;
        it.scale.setScalar(1.12 * pop);
        u.velX *= (1 - Math.min(1, dt * 10)); u.velY *= (1 - Math.min(1, dt * 10));
      }
      continue;
    }
    if (u.returning) {
      const r = u.returning; r.t += dt; const k = Math.min(1, r.t / 0.28); const e = easeOutCubic(k);
      it.position.set(lerp(r.from.x, home.x, e), lerp(r.from.y, baseY, e), lerp(r.from.z, home.z, e));
      it.rotation.z = (isPaper ? 0 : 0); it.rotation.x = isPaper ? -0.22 : 0; it.rotation.y = lerp(it.rotation.y, 0, e);
      it.scale.setScalar(lerp(1.1, 1, e) * pop);
      if (k >= 1) u.returning = null;
      continue;
    }
    let x = home.x, y = baseY + Math.sin(t * 2.1 + u.idx * 2.1) * 0.05, sc = pop;
    let rz = 0;
    if (now < u.shakeUntil) { x += Math.sin(now * 0.06) * 0.12; rz = Math.sin(now * 0.05) * 0.12; }
    if (now < u.wrongUntil) sc *= 0.88;
    if (G.hoverIdx === u.idx && !P.locked) sc *= 1.1;
    it.position.set(x, y, home.z);
    it.rotation.y = Math.sin(t * 1.3 + u.idx * 1.9) * 0.09;
    it.scale.setScalar(sc);
    it.rotation.z = rz;
    it.rotation.x = isPaper ? -0.22 : 0;
  }

  // 상자 & 가이드
  const box = P.box;
  const guides = P.guides;
  if (box) {
    const u = box.userData; const home = box.userData.home;
    const age = (now - u.born) / 1000;
    const pop = age < 0.28 ? easeOutBack(age / 0.28) : 1;
    box.scale.setScalar(pop);
    // 포장지 펼침 → 덮개 팝
    if (P.paperAnim) {
      const pa = P.paperAnim; pa.t += dt;
      if (pa.phase === 'sheet') {
        const k = Math.min(1, pa.t / 0.3);
        u.sheet.visible = true;
        u.sheet.position.y = lerp(u.topY + 1.0, u.topY + 0.06, k * k);
        u.sheet.rotation.y += dt * 2.6;
        const sc = lerp(0.35, 1.15, easeOutCubic(k)); u.sheet.scale.set(sc, 1, sc);
        if (k >= 1) {
          u.sheet.visible = false; u.sheet.scale.set(1, 1, 1); u.tape.visible = false;
          pa.phase = 'pop'; pa.t = 0;
          audio.sfx('fold');
          prepSparks.burst(home.x, home.y + 1.5, home.z, { count: 16, colors: ['#ffe066', '#fff3b0', '#ffffff'], speed: 2.4, up: 1.6, size: 0.85, life: 0.55, gravity: 2.4 });
        }
      } else if (pa.phase === 'pop') {
        const k = Math.min(1, pa.t / 0.34); const e = easeOutBack(k);
        for (const f of P.flaps) { f.pivot.visible = true; f.pivot.scale.setScalar(Math.max(0.02, e)); }
        u.skirt.visible = true; u.skirt.scale.setScalar(Math.max(0.02, e));
        if (k >= 1) {
          P.paperAnim = null; P.locked = false;
          for (const f of P.flaps) { f.pivot.scale.set(1, 1, 1); }
          u.skirt.scale.set(1, 1, 1);
          setOrderHint('fold');
        }
      }
    }
    // 플랩 접힘/드래그 미리보기 + 화살표 가이드
    if (P.flaps.length) {
      for (const f of P.flaps) {
        if (f.anim) {
          f.anim.t += dt; const k = Math.min(1, f.anim.t / f.anim.dur);
          f.fold = f.anim.to === 1 ? f.anim.from + (1 - f.anim.from) * easeOutBack(k) : f.anim.from * (1 - easeOutCubic(k));
          if (k >= 1) { f.fold = f.anim.to; f.anim = null; }
        } else if (P.drag && P.drag.kind === 'flap' && P.drag.flap === f) {
          f.fold = P.drag.fold || 0;
        } else if (!f.done) {
          f.fold += (0 - f.fold) * Math.min(1, dt * 10);
        }
        u.applyFlap(f);
        if (f.arrow) {
          const show = P.stage === 'fold' && !f.done && !P.paperAnim;
          f.arrow.visible = show;
          if (show) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 6 + f.ph);
            f.arrow.material.opacity = 0.35 + 0.6 * pulse;
            const off = 0.04 + 0.15 * pulse;
            f.arrow.position.copy(f.centerLocal).addScaledVector(f.inward, off); f.arrow.position.y = 0.09;
            f.arrow.userData.tex.offset.x = -t * 1.4;
          }
        }
      }
      if (P.foldDoneAt && now >= P.foldDoneAt) {
        P.foldDoneAt = 0; P.locked = false;
        P.stage = 'ribbon'; P.substep = 'pick';
        const order = P.orders[P.round];
        spawnTray('ribbon', order.ribbonOpts, order.ribbon);
        setOrderHint('ribbon'); els.ocHint.dataset.step = 'ribbon';
        updatePrepHud();
      }
    }
    // 리본 띠 진행도
    if (P.stage === 'ribbon' || P.stage === 'load') {
      const rb = P.ribbonWrap;
      rb.hProg += ((rb.hDone ? 1 : rb.hTarget) - rb.hProg) * Math.min(1, dt * 10);
      rb.vProg += ((rb.vDone ? 1 : rb.vTarget) - rb.vProg) * Math.min(1, dt * 10);
      u.r2.scale.x = Math.max(0.02, rb.hProg); u.t2.scale.x = Math.max(0.02, rb.hProg);
      u.r1.scale.y = Math.max(0.02, rb.vProg); u.t1.scale.z = Math.max(0.02, rb.vProg);
    }
    // 나비 매듭 팝
    if (P.bowAnim) {
      const ba = P.bowAnim; ba.t += dt; const k = Math.min(1, ba.t / ba.dur);
      u.bow.visible = true;
      u.bow.scale.setScalar(Math.max(0.01, easeOutBack(k)));
      u.bow.rotation.y = lerp(-0.9, 0, easeOutCubic(k));
      if (k >= 1) {
        P.bowAnim = null; P.stage = 'load'; P.substep = null; P.locked = false;
        setOrderHint('load'); els.ocHint.dataset.step = 'load';
        els.prepPromptText.textContent = '🛷 완성된 선물을 썰매 위로 드래그!';
        els.prepPrompt.classList.remove('hidden');
        audio.sfx('bell');
        updatePrepHud();
      }
    }
    // 상자 위치: 대기 / 드래그 / 복귀
    if (P.drag && P.drag.kind === 'box') {
      const d = P.drag;
      box.position.x += (d.tx - box.position.x) * Math.min(1, dt * 16);
      box.position.z += (d.tz - box.position.z) * Math.min(1, dt * 16);
      box.position.y += ((d.planeY + Math.sin(t * 8) * 0.06) - box.position.y) * Math.min(1, dt * 16);
      box.rotation.z = clamp(-(u.velX || 0) * 0.01, -0.4, 0.4);
      box.rotation.x = clamp((u.velY || 0) * 0.008, -0.3, 0.3);
      u.velX *= (1 - Math.min(1, dt * 10)); u.velY *= (1 - Math.min(1, dt * 10));
    } else if (u.returning) {
      const r = u.returning; r.t += dt; const k = Math.min(1, r.t / 0.3); const e = easeOutCubic(k);
      box.position.set(lerp(r.from.x, home.x, e), lerp(r.from.y, home.y, e), lerp(r.from.z, home.z, e));
      box.rotation.z = lerp(box.rotation.z, 0, e); box.rotation.x = lerp(box.rotation.x, 0, e);
      if (k >= 1) u.returning = null;
    } else if (P.stage === 'load' && !P.bowAnim && !P.locked) {
      box.position.set(home.x, home.y + 0.14 + Math.sin(t * 3.2) * 0.08, home.z);
      box.rotation.y = Math.sin(t * 1.7) * 0.4;
      box.rotation.x = 0; box.rotation.z = 0;
      u.ringGlow.material.opacity = 0.5 + Math.sin(t * 5) * 0.25;
    } else if (!P.drag || P.drag.kind !== 'box') {
      box.position.set(home.x, home.y + Math.sin(t * 1.8) * 0.02, home.z);
      box.rotation.y = Math.sin(t * 0.8) * 0.12;
      box.rotation.x = 0; box.rotation.z = 0;
      u.ringGlow.material.opacity = 0;
    }
  }

  // 가이드 업데이트
  if (guides) {
    const showDrop = (P.stage === 'paper' || (P.stage === 'ribbon' && P.substep === 'pick')) && !P.paperAnim;
    guides.drop.visible = showDrop;
    guides.dropArrow.visible = showDrop;
    if (showDrop) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      guides.drop.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
      guides.dropRing1.material.opacity = 0.55 + 0.4 * pulse;
      guides.dropRing2.material.opacity = 0.3 + 0.35 * (1 - pulse);
      guides.dropArrow.position.y = (P.box ? P.box.userData.home.y : 1.24) + 2.0 + Math.sin(t * 3.2) * 0.16;
      guides.dropArrow.material.opacity = 0.65 + 0.3 * pulse;
    }
    // 리본 가이드
    if (guides.wrapH) {
      const rb = P.ribbonWrap;
      const showH = P.stage === 'ribbon' && P.substep === 'wrap' && !rb.hDone;
      const showV = P.stage === 'ribbon' && P.substep === 'wrap' && rb.hDone && !rb.vDone;
      guides.wrapH.visible = showH; guides.wrapV.visible = showV;
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      if (showH) { guides.wrapH.material.opacity = 0.5 + 0.45 * pulse; guides.wrapH.userData.tex.offset.x = -t * 1.6; guides.wrapH.scale.setScalar(1 + Math.sin(t * 6) * 0.04); }
      if (showV) { guides.wrapV.material.opacity = 0.5 + 0.45 * pulse; guides.wrapV.userData.tex.offset.x = -t * 1.6; guides.wrapV.scale.setScalar(1 + Math.sin(t * 6) * 0.04); }
    }
    // 썰매 드롭존 & 길 안내
    const showSleigh = P.stage === 'load';
    const anchor = tmpV2.set(0, 0, 0); workshop.stackAnchor.getWorldPosition(anchor);
    guides.sleighZone.visible = showSleigh;
    guides.path.visible = showSleigh;
    if (showSleigh) {
      const dragging = P.drag && P.drag.kind === 'box';
      guides.sleighZone.position.set(anchor.x, anchor.y + 0.75, anchor.z);
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      guides.sleighRing1.scale.setScalar(1 + Math.sin(t * 5) * (dragging ? 0.12 : 0.06));
      guides.sleighRing2.scale.setScalar(1.5 - Math.sin(t * 5) * 0.35);
      guides.sleighRing1.material.opacity = (dragging ? 0.8 : 0.5) + 0.35 * pulse;
      guides.sleighArrow.position.y = 2.5 + Math.sin(t * 3.4) * 0.16;
      guides.sleighHalo.material.opacity = (dragging ? 0.65 : 0.35) + 0.3 * pulse;
      guides.sleighHalo.scale.setScalar((dragging ? 7.5 : 5.5) + Math.sin(t * 5) * 0.5);
      guides.sleighArrow.scale.setScalar(dragging ? 2.1 : 1.5);
      guides.sleighArrow.material.opacity = 0.75 + 0.25 * pulse;
      guides.path.material.opacity = dragging ? 0.95 : 0.5 + 0.25 * pulse;
      guides.path.userData.tex.offset.x = -t * 1.5;
    }
    // 드래그 그림자
    const sh = guides.shadow; const dragKind = P.drag && P.drag.kind;
    if (P.drag && (dragKind === 'item' || dragKind === 'box' || dragKind === 'flap')) {
      let sx, sz;
      if (dragKind === 'item') { sx = P.drag.item.position.x; sz = P.drag.item.position.z; }
      else if (dragKind === 'box' && P.box) { sx = P.box.position.x; sz = P.box.position.z; }
      else { const wc = P.drag.flap.centerLocal.clone(); P.drag.flap.pivot.updateWorldMatrix(true, false); wc.applyMatrix4(P.drag.flap.pivot.matrixWorld); sx = wc.x; sz = wc.z; }
      sh.visible = true; sh.position.set(sx, 1.245, sz);
      sh.scale.setScalar(dragKind === 'flap' ? 0.5 : 0.85);
    } else sh.visible = false;
  }
}
const tmpV2 = new THREE.Vector3();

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
    const camDir = new THREE.Vector3(); cam.getWorldDirection(camDir);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const hudPrep = !els.hudPrep.classList.contains('hidden'), hudDel = !els.hudDel.classList.contains('hidden'), hudInt = !els.hudInt.classList.contains('hidden');
    const r2 = v => Math.round(v * 100) / 100;
    let prep = null;
    if (P) {
      let box = null; let flaps = [];
      if (P.box) {
        P.box.updateMatrixWorld(true);
        const bs = boxScreenInfo();
        const u = P.box.userData;
        box = { hasWrap: u.bodyMat.map !== null, ribbonVisible: u.bands.visible, bowVisible: u.bow.visible, x: bs.x, y: bs.y, r: r2(bs.r), dropR: r2(bs.dropR), pos: { x: r2(P.box.position.x), y: r2(P.box.position.y), z: r2(P.box.position.z) } };
        P.flaps.forEach(f => {
          f.pivot.updateWorldMatrix(true, true);
          const sc = flapScreen(f);
          const wc = f.centerLocal.clone().applyMatrix4(f.pivot.matrixWorld);
          flaps.push({ id: f.id, done: f.done, fold: r2(f.fold), arrow: !!(f.arrow && f.arrow.visible), screen: sc, world: { x: r2(wc.x), y: r2(wc.y), z: r2(wc.z) } });
        });
      }
      const rb = P.ribbonWrap;
      const ss = sleighScreenInfo();
      prep = {
        round: P.round, total: P.orders.length, stage: P.stage, substep: P.substep, step: P.stage, score: P.score, combo: P.combo, maxCombo: P.maxCombo, correctSteps: P.correctSteps, wrongSteps: P.wrongSteps, locked: P.locked,
        prepTime: P.prepTime, accuracy: P.accuracy, loaded: P.loaded, stacked: P.stackGifts.length, flying: P.flying.length,
        anim: P.paperAnim ? P.paperAnim.phase : (P.bowAnim ? 'bow' : null), pendingStep: null, trayAll: P.tray.length,
        order: P.orders[P.round] ? { child: P.orders[P.round].child, wish: P.orders[P.round].wish, giftEmoji: P.orders[P.round].giftEmoji, themeIdx: P.orders[P.round].themeIdx, themeName: P.orders[P.round].themeName, pet: P.orders[P.round].pet, family: P.orders[P.round].family, houseIdx: P.orders[P.round].houseIdx, paper: P.orders[P.round].paper, ribbon: P.orders[P.round].ribbon, paperOpts: P.orders[P.round].paperOpts, ribbonOpts: P.orders[P.round].ribbonOpts, paperName: PAPER_DEFS[P.orders[P.round].paper].name, ribbonName: RIBBON_COLORS[P.orders[P.round].ribbon].name } : null,
        letter: P.letter ? {
          visible: !els.letterOverlay.classList.contains('hidden'), opened: els.letterOverlay.classList.contains('open'), solved: !!P.letterSolved,
          child: (P.orders[P.round] || {}).child || '', body: P.letter.body, sign: P.letter.sign, giftName: P.letter.giftName, emoji: P.letter.emoji, keywords: P.letter.keywords,
          house: els.lcHouse.textContent, feedback: els.lcFeedback.textContent, feedbackClass: els.lcFeedback.className,
          stampShown: els.lcStamp.classList.contains('show'), hintMarked: !!els.lcText.querySelector('mark.hint'),
          options: [...els.lcGifts.querySelectorAll('.gift-opt')].map((b, i) => {
            const r = b.getBoundingClientRect(); const o = P.letter.options[i] || {};
            return { idx: i, name: o.name, emoji: o.emoji, correct: !!o.correct, wrong: b.classList.contains('wrong'), correctClass: b.classList.contains('correct'), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) };
          })
        } : null,
        tray: P.tray.filter(t => t.userData.alive && !t.userData.leaving).map(t => ({ idx: t.userData.idx, kind: t.userData.kind, val: t.userData.val, correct: t.userData.correct, dragging: !!t.userData.dragging, ...toScreen(t.position.clone().add(new THREE.Vector3(0, t.userData.kind === 'paper' ? 0 : 0.4, 0)), workshop.camera) })),
        box, flaps,
        ribbonWrap: { hDone: rb.hDone, vDone: rb.vDone, hProg: r2(rb.hProg), vProg: r2(rb.vProg), threshold: Math.max(56, boxScreenInfo().r * 1.05) },
        drag: P.drag ? { kind: P.drag.kind, x: P.drag.x, y: P.drag.y, moved: !!P.drag.moved, progress: r2(P.drag.progress || 0), itemIdx: P.drag.item ? P.drag.item.userData.idx : null, itemCorrect: P.drag.item ? !!P.drag.item.userData.correct : null, flapId: P.drag.flap ? P.drag.flap.id : null } : null,
        boxScreen: boxScreenInfo(),
        sleighZone: P.stage === 'load' ? { x: ss.x, y: ss.y, r: r2(ss.r), dropR: r2(ss.dropR) } : null,
        guides: { dropVisible: !!(P.guides && P.guides.drop && P.guides.drop.visible), wrapH: !!(P.guides && P.guides.wrapH && P.guides.wrapH.visible), wrapV: !!(P.guides && P.guides.wrapV && P.guides.wrapV.visible), sleighZone: !!(P.guides && P.guides.sleighZone && P.guides.sleighZone.visible), path: !!(P.guides && P.guides.path && P.guides.path.visible) },
        promptVisible: !els.prepPrompt.classList.contains('hidden'), promptText: els.prepPromptText.textContent,
        ocText: els.orderCard.innerText.replace(/\s+/g, ' ').slice(0, 240),
        hintText: els.ocHint.innerText.replace(/\s+/g, ' '),
        dragRing: !els.dragRing.classList.contains('hidden') ? { p: els.dragRing.style.getPropertyValue('--p'), ready: els.dragRing.classList.contains('ready') } : null,
        targets: P.targets.map(t => ({ houseIdx: t.houseIdx, child: t.child, wish: t.wish, giftEmoji: t.giftEmoji, themeIdx: t.themeIdx, themeName: t.themeName, pet: t.pet, family: t.family, styleIdx: t.styleIdx, name: village.houses[t.houseIdx].name }))
      };
    }
    return {
      state: G.state, nick: G.nick, entering: G.entering, view: G.view,
      viewBtn: { hidden: els.viewBtn.classList.contains('hidden'), text: els.viewBtn.textContent },
      screen: { prep: hudPrep, delivery: hudDel, interior: hudInt, clear: !els.screenClear.classList.contains('hidden'), lb: !els.screenLb.classList.contains('hidden'), title: !els.screenTitle.classList.contains('hidden'), touch: !els.touchControls.classList.contains('hidden') },
      cam: { x: r2(cam.position.x), y: r2(cam.position.y), z: r2(cam.position.z), fov: r2(cam.fov), right: { x: r2(camRight.x), y: r2(camRight.y), z: r2(camRight.z) }, fwd: { x: r2(camDir.x), y: r2(camDir.y), z: r2(camDir.z) } },
      prep,
      cutscene: G.cutscene ? { active: true, type: G.cutscene.type, t: r2(G.cutscene.t), caption: els.cutCaption.textContent, captionVisible: !els.cutCaption.classList.contains('hidden'), faded: els.fade.classList.contains('on') } : null,
      cutCaption: { visible: !els.cutCaption.classList.contains('hidden'), text: els.cutCaption.textContent },
      delivery: D ? {
        delivered: D.delivered, total: D.targets.length, score: D.score, combo: D.combo, maxCombo: D.maxCombo, timeLeft: Math.round(D.timeLeft * 10) / 10, boost: Math.round(D.boost), boostMax: D.boostMax,
        pos: { x: D.pos.x, y: D.pos.y, z: D.pos.z }, yaw: D.yaw, pitch: D.pitch, roll: D.roll, speed: D.speed, inRange: !!G._inRange, nearestDist: G._nd !== undefined ? Math.round(G._nd * 10) / 10 : null,
        nearestChild: G._near ? G._near.t.child : null, nearestType: G._near ? G._near.t.entryType : null,
        aimVisible: !els.aimPrompt.classList.contains('hidden'), aimText: els.aimPrompt.textContent, guideText: els.targetGuide.textContent,
        targets: D.targets.map(t => ({ houseIdx: t.houseIdx, child: t.child, wish: t.wish, giftEmoji: t.giftEmoji, styleIdx: t.styleIdx, themeIdx: t.themeIdx, themeName: t.themeName, pet: t.pet, family: t.family, done: t.done, entryType: t.entryType, name: village.houses[t.houseIdx].name, x: village.houses[t.houseIdx].x, z: village.houses[t.houseIdx].z })),
        sleighPos: { x: r2(deliverySleigh.position.x), y: r2(deliverySleigh.position.y), z: r2(deliverySleigh.position.z) },
        fpvLook: { yaw: r2(G.fpvLook.yaw), pitch: r2(G.fpvLook.pitch) },
        compass: compassDots.map((d, i) => d.style.display !== 'none' ? { i, left: d.style.left, text: d.textContent } : null).filter(Boolean)
      } : null,
      interior: I ? {
        houseIdx: I.houseIdx, child: I.child, wish: I.wish, placed: I.placed, inZone: I.inZone, dist: I.dist !== undefined ? Math.round(I.dist * 100) / 100 : null, exiting: I.exiting, entryType: I.entryType,
        landing: interior.landingActive ? interior.landingType : null, placing: interior.placing, view: interior.view, fpYaw: r2(interior.fpYaw), fpPitch: r2(interior.fpPitch),
        santa: { x: Math.round(interior.santa.position.x * 100) / 100, y: Math.round(interior.santa.position.y * 100) / 100, z: Math.round(interior.santa.position.z * 100) / 100, screen: toScreen(interior.santa.position.clone().add(new THREE.Vector3(0, 1.2, 0)), interior.camera) },
        zone: { x: interior.zone.x, z: interior.zone.z, r: interior.zone.r, screen: toScreen(new THREE.Vector3(interior.zone.x, 0.3, interior.zone.z), interior.camera) },
        prompt: els.intPrompt.textContent, promptClass: els.intPrompt.className,
        intHouse: els.intHouse.textContent, intWish: els.intWish.textContent, intCombo: els.intCombo.textContent,
        themeName: interior.theme.name, themeId: interior.theme.id, pet: I.pet || null, family: !!I.family, childStyle: CHILD_STYLES[I.styleIdx % CHILD_STYLES.length],
        intToast: els.intToast.textContent, intToastVisible: els.intToast.classList.contains('show'),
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
