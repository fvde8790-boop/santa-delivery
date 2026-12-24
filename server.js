// 산타의 크리스마스 배달 (Santa Delivery 3D) - 서버
// 실행: npm install && npm start  →  http://localhost:3000
// 정적 파일 서빙 + 리더보드 API (GET/POST /api/leaderboard) + 상태 (/status)
const express = require('express');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const VERSION = '1.0.0';
const GAME_NAME = '산타의 크리스마스 배달';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'leaderboard.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_ENTRIES = 300;      // 저장해 두는 원본 기록 수 (최고 기록만 순위표에 노출)
const MAX_NICK = 16;          // 닉네임 최대 글자 수
const MAX_HOUSES = 24;        // 한 판의 집 수 상한 (게임은 12채)
const MAX_SCORE = 100000;     // 비정상 점수 상한
const MAX_TIME = 1800;        // 초 단위 시간 상한 (30분)
const MIN_INTERVAL_MS = 1200; // 같은 접속에서 연속 제출 최소 간격

// ---------------------------------------------------------------------------
// 저장소: data/leaderboard.json (Render 무료 플랜은 디스크가 임시라 재배포·슬립 시
// 초기화될 수 있어요. 파일이 없거나 깨져 있으면 빈 순위표로 시작해요.)
// ---------------------------------------------------------------------------
let store = { version: 1, updatedAt: null, entries: [] };
let saveChain = Promise.resolve();

function sanitizeLoaded(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) return [];
  const out = [];
  for (const e of raw.entries) {
    if (!e || typeof e !== 'object') continue;
    const v = validateEntry(e, true);
    if (v.ok) out.push(v.entry);
  }
  return out.slice(0, MAX_ENTRIES);
}

function loadStore() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    store.entries = sanitizeLoaded(raw);
    store.updatedAt = raw.updatedAt || null;
    console.log(`[leaderboard] 불러오기 완료: ${store.entries.length}개 기록 (${DATA_FILE})`);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn('[leaderboard] 저장 파일을 읽지 못했어요. 빈 순위표로 시작합니다:', err.message);
      try { fs.copyFileSync(DATA_FILE, DATA_FILE + '.corrupt-' + Date.now()); } catch (_) {}
    } else {
      console.log('[leaderboard] 새 저장 파일을 만들어요:', DATA_FILE);
    }
    store.entries = [];
  }
}

function saveStore() {
  // 순서대로 저장해서 마지막 상태가 항상 남도록 체인으로 묶어요.
  saveChain = saveChain.then(async () => {
    const payload = JSON.stringify(store, null, 2);
    const dir = path.dirname(DATA_FILE);
    await fsp.mkdir(dir, { recursive: true });
    const tmp = DATA_FILE + '.tmp-' + process.pid;
    await fsp.writeFile(tmp, payload, 'utf8');
    await fsp.rename(tmp, DATA_FILE);
  }).catch(err => { console.error('[leaderboard] 저장 실패:', err.message); });
  return saveChain;
}

// ---------------------------------------------------------------------------
// 유효성 검사 & 정렬
// ---------------------------------------------------------------------------
function cleanNickname(s) {
  if (typeof s !== 'string') return '';
  // 제어 문자 제거, 앞뒤 공백 정리, 연속 공백 하나로
  let n = s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '')
    .replace(/\s+/g, ' ').trim();
  // 이모지·한글 등 유니코드 문자 단위로 길이 제한
  const chars = Array.from(n);
  if (chars.length > MAX_NICK) n = chars.slice(0, MAX_NICK).join('').trim();
  return n;
}

function toNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '') return Number(v);
  return NaN;
}

function validateEntry(body, fromLoad) {
  if (!body || typeof body !== 'object') return { ok: false, error: '잘못된 요청이에요.' };
  const nickname = cleanNickname(body.nickname);
  if (Array.from(nickname).length < 1) return { ok: false, error: '닉네임을 1~16글자로 적어 주세요.' };
  if (/^[\s]+$/.test(nickname)) return { ok: false, error: '닉네임을 1~16글자로 적어 주세요.' };

  const score = toNumber(body.score);
  const prepTime = toNumber(body.prepTime);
  const deliveryTime = toNumber(body.deliveryTime);
  const houses = toNumber(body.houses);
  const combo = toNumber(body.combo == null ? 0 : body.combo);
  const prepScore = toNumber(body.prepScore == null ? 0 : body.prepScore);
  const deliveryScore = toNumber(body.deliveryScore == null ? 0 : body.deliveryScore);
  const bonusScore = toNumber(body.bonusScore == null ? 0 : body.bonusScore);
  const accuracy = toNumber(body.accuracy == null ? 1 : body.accuracy);

  if (!Number.isFinite(score) || score < 0 || score > MAX_SCORE) return { ok: false, error: `점수는 0~${MAX_SCORE} 사이여야 해요.` };
  if (!Number.isFinite(prepTime) || prepTime < 0 || prepTime > MAX_TIME) return { ok: false, error: '준비 시간이 올바르지 않아요.' };
  if (!Number.isFinite(deliveryTime) || deliveryTime < 0 || deliveryTime > MAX_TIME) return { ok: false, error: '배달 시간이 올바르지 않아요.' };
  if (!Number.isInteger(houses) || houses < 1 || houses > MAX_HOUSES) return { ok: false, error: `집 수는 1~${MAX_HOUSES} 사이의 정수여야 해요.` };
  if (!Number.isFinite(combo) || combo < 0 || combo > 200) return { ok: false, error: '콤보 값이 올바르지 않아요.' };

  const round = v => Math.round(v);
  const intScore = round(score);
  const intPrep = round(Math.max(0, prepScore));
  const intDeliv = round(Math.max(0, deliveryScore));
  const intBonus = round(Math.max(0, bonusScore));

  // 상식적인 범위 검사 (집 하나당 얻을 수 있는 점수 상한을 넉넉히 잡아 둬요)
  const plausibleMax = houses * 1200 + 5000;
  if (intScore > plausibleMax) return { ok: false, error: '점수가 게임 규칙과 맞지 않아요.' };
  if (!fromLoad && intScore + 1 < intPrep + intDeliv) return { ok: false, error: '점수 구성이 올바르지 않아요.' };

  const entry = {
    id: typeof body.id === 'string' && /^[a-f0-9]{8,32}$/.test(body.id) ? body.id : crypto.randomBytes(8).toString('hex'),
    nickname,
    score: intScore,
    prepScore: intPrep,
    deliveryScore: intDeliv,
    bonusScore: intBonus,
    prepTime: round(prepTime * 10) / 10,
    deliveryTime: round(deliveryTime * 10) / 10,
    houses: round(houses),
    combo: round(combo),
    accuracy: Math.round(Math.min(1, Math.max(0, accuracy)) * 100) / 100,
    date: typeof body.date === 'string' && !isNaN(Date.parse(body.date)) ? new Date(body.date).toISOString() : new Date().toISOString()
  };
  return { ok: true, entry };
}

function compareEntries(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  const ta = a.prepTime + a.deliveryTime, tb = b.prepTime + b.deliveryTime;
  if (ta !== tb) return ta - tb;
  if (b.combo !== a.combo) return b.combo - a.combo;
  return String(a.date).localeCompare(String(b.date));
}

// 닉네임별 최고 기록만 남긴 순위표
function buildBoard(entries) {
  const best = new Map();
  for (const e of entries) {
    const key = e.nickname.toLowerCase();
    const cur = best.get(key);
    if (!cur || compareEntries(e, cur) < 0) best.set(key, e);
  }
  const list = Array.from(best.values()).sort(compareEntries);
  return list.map((e, i) => ({
    rank: i + 1,
    nickname: e.nickname,
    score: e.score,
    prepScore: e.prepScore,
    deliveryScore: e.deliveryScore,
    bonusScore: e.bonusScore,
    prepTime: e.prepTime,
    deliveryTime: e.deliveryTime,
    houses: e.houses,
    combo: e.combo,
    accuracy: e.accuracy,
    date: e.date
  }));
}

function rankOf(board, entry) {
  const idx = board.findIndex(b => b.nickname.toLowerCase() === entry.nickname.toLowerCase());
  return idx >= 0 ? idx + 1 : null;
}

// ---------------------------------------------------------------------------
// Express 앱
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});
app.use(express.json({ limit: '8kb' }));

// 세 가지(three.js) 번들: node_modules에서 그대로 서빙 (CDN 차단/오프라인 문제 없음)
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three'), { maxAge: '7d', immutable: true }));
// 정적 클라이언트
app.use(express.static(PUBLIC_DIR, { maxAge: 0, etag: true, index: 'index.html' }));

app.get('/healthz', (req, res) => { res.type('text/plain').send('ok'); });

app.get('/status', (req, res) => {
  const board = buildBoard(store.entries);
  res.set('Cache-Control', 'no-store');
  res.json({
    ok: true,
    game: GAME_NAME,
    version: VERSION,
    persist: 'file(임시): Render 무료 플랜은 재배포·슬립 시 data/leaderboard.json 이 초기화될 수 있어요',
    store: 'data/leaderboard.json',
    records: store.entries.length,
    players: board.length,
    top: board.length ? { nickname: board[0].nickname, score: board[0].score } : null,
    updatedAt: store.updatedAt,
    uptime: Math.round(process.uptime()),
    now: new Date().toISOString()
  });
});

app.get('/api/leaderboard', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const limitRaw = Number(req.query.limit);
  const limit = Number.isFinite(limitRaw) ? Math.min(100, Math.max(1, Math.floor(limitRaw))) : 50;
  const board = buildBoard(store.entries);
  res.json({ ok: true, total: board.length, records: store.entries.length, entries: board.slice(0, limit), updatedAt: store.updatedAt });
});

// 간단한 남용 방지: 같은 IP에서 너무 잦은 제출은 잠시 거절해요.
const lastSubmit = new Map();
app.post('/api/leaderboard', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const prev = lastSubmit.get(ip) || 0;
  if (now - prev < MIN_INTERVAL_MS) {
    return res.status(429).json({ ok: false, error: '너무 빨리 제출했어요. 잠시 후 다시 시도해 주세요.' });
  }
  const v = validateEntry(req.body, false);
  if (!v.ok) return res.status(400).json({ ok: false, error: v.error });

  lastSubmit.set(ip, now);
  if (lastSubmit.size > 5000) { // 오래된 항목 정리
    for (const [k, t] of lastSubmit) if (now - t > 600000) lastSubmit.delete(k);
  }

  const entry = v.entry;
  // 같은 요청이 두 번 들어와도(재시도) 같은 기록이 중복 저장되지 않도록 같은 id는 교체해요.
  const existingIdx = store.entries.findIndex(e => e.id === entry.id);
  if (existingIdx >= 0) store.entries.splice(existingIdx, 1);
  store.entries.push(entry);
  store.entries.sort(compareEntries);
  if (store.entries.length > MAX_ENTRIES) store.entries.length = MAX_ENTRIES;
  store.updatedAt = new Date().toISOString();
  await saveStore();

  const board = buildBoard(store.entries);
  const rank = rankOf(board, entry);
  res.status(201).json({ ok: true, rank, total: board.length, entry: board.find(b => b.nickname.toLowerCase() === entry.nickname.toLowerCase()) || entry });
});

app.use('/api', (req, res) => res.status(404).json({ ok: false, error: '없는 API예요.' }));

// 그 밖의 GET 경로는 게임 첫 화면으로 (정적 파일이 있으면 위에서 이미 처리됨)
app.get('*', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// ---------------------------------------------------------------------------
// 시작
// ---------------------------------------------------------------------------
loadStore();

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`🎅 ${GAME_NAME} 서버가 http://localhost:${PORT} 에서 켜졌어요`);
  });
  let closing = false;
  const shutdown = async (sig) => {
    if (closing) return; closing = true;
    console.log(`\n[${sig}] 저장을 마치고 종료해요...`);
    await saveChain;
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = { app, validateEntry, buildBoard, cleanNickname, sanitizeLoaded, compareEntries, DATA_FILE };
