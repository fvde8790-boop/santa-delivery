// 서버 API 테스트: 저장·정렬·유효성·재시작 복원
// 실행: node tests/server.test.js
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const PORT = 3900 + Math.floor(Math.random() * 80);
const DATA = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'santa-test-')), 'leaderboard.json');
const BASE = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function startServer() {
  const p = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_FILE: DATA }, stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {});
  p.stderr.on('data', (d) => process.stderr.write('[srv] ' + d));
  return p;
}
async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE + '/healthz'); if (r.ok) return; } catch (e) {}
    await sleep(120);
  }
  throw new Error('server did not start');
}
async function post(body) {
  const r = await fetch(BASE + '/api/leaderboard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, body: j };
}
function entry(over = {}) {
  return { nickname: '테스트산타', score: 3000, prepScore: 1200, deliveryScore: 1600, bonusScore: 200, prepTime: 12.3, deliveryTime: 30.5, houses: 12, combo: 8, accuracy: 1, ...over };
}
let passed = 0;
function ok(cond, msg) { assert.ok(cond, msg); passed++; console.log('  ✓ ' + msg); }

(async () => {
  let p = startServer();
  try {
    await waitUp();
    console.log('1) 상태 & 빈 순위표');
    let r = await fetch(BASE + '/status'); let j = await r.json();
    ok(r.status === 200 && j.ok && j.players === 0 && j.records === 0, '/status 200, 빈 순위표');
    ok(typeof j.persist === 'string' && j.store === 'data/leaderboard.json', '/status 저장 방식 명시(파일)');
    r = await fetch(BASE + '/api/leaderboard'); j = await r.json();
    ok(r.status === 200 && j.ok && Array.isArray(j.entries) && j.entries.length === 0 && j.total === 0, '빈 리더보드 GET');
    r = await fetch(BASE + '/'); const html = await r.text();
    ok(r.status === 200 && html.includes('산타의') && html.includes('importmap'), '/ 첫 화면 HTML 200');
    r = await fetch(BASE + '/vendor/three/build/three.module.js');
    ok(r.status === 200 && r.headers.get('content-type').includes('javascript'), 'three.js 로컬 번들 200');

    console.log('2) 유효성 검사');
    const bad = [
      [entry({ nickname: '' }), '빈 닉네임'],
      [entry({ nickname: '   ' }), '공백 닉네임'],
      [entry({ score: -5 }), '음수 점수'],
      [entry({ score: 999999999 }), '비정상 고득점'],
      [entry({ prepTime: -1 }), '음수 준비시간'],
      [entry({ deliveryTime: 99999 }), '비정상 배달시간'],
      [entry({ houses: 0 }), '집 수 0'],
      [entry({ houses: 12.5 }), '정수 아닌 집 수'],
      [entry({ combo: 500 }), '비정상 콤보'],
      [entry({ score: 50, prepScore: 1200, deliveryScore: 800 }), '점수 구성 불일치']
    ];
    for (const [b, why] of bad) {
      const res = await post(b);
      ok(res.status === 400 && res.body && res.body.ok === false && typeof res.body.error === 'string', '거절: ' + why + ' → ' + res.status);
      await sleep(1250);
    }
    r = await fetch(BASE + '/api/nope');
    ok(r.status === 404, '없는 API는 404 JSON');

    console.log('3) 등록 & 정렬 & 닉네임별 최고 기록');
    let res = await post(entry({ nickname: '루돌프', score: 3200, prepScore: 1300, deliveryScore: 1700, bonusScore: 200, deliveryTime: 28.2, combo: 9 }));
    ok(res.status === 201 && res.body.ok && res.body.rank === 1, '첫 기록 등록 → 1위');
    await sleep(1250);
    res = await post(entry({ nickname: '산타할아버지', score: 4800, prepScore: 1500, deliveryScore: 2900, bonusScore: 400, deliveryTime: 20.1, combo: 12 }));
    ok(res.status === 201 && res.body.ok && res.body.rank === 1, '더 높은 점수 → 1위');
    await sleep(1250);
    res = await post(entry({ nickname: '루돌프', score: 2600, prepScore: 1000, deliveryScore: 1400, bonusScore: 200 }));
    ok(res.status === 201 && res.body.ok && res.body.rank === 2, '같은 닉네임 낮은 점수 → 순위표엔 최고 기록 유지(2위)');
    await sleep(1250);
    res = await post(entry({ nickname: '  ✨반짝이  ', score: 3200, prepScore: 1300, deliveryScore: 1700, bonusScore: 200, deliveryTime: 25.0, combo: 9 }));
    ok(res.status === 201 && res.body.ok && res.body.entry.nickname === '✨반짝이' && res.body.rank === 2, '닉네임 정리(공백 제거) + 동점 시 빠른 기록 우선 → 2위');
    await sleep(1250);
    // 속도 제한 확인 (바로 연속 제출)
    const fast1 = await post(entry({ nickname: '빠른요청1', score: 1000, prepScore: 500, deliveryScore: 500, bonusScore: 0 }));
    const fast2 = await post(entry({ nickname: '빠른요청2', score: 1000, prepScore: 500, deliveryScore: 500, bonusScore: 0 }));
    ok(fast1.status === 201 && fast2.status === 429, '연속 제출 제한(429)');

    r = await fetch(BASE + '/api/leaderboard'); j = await r.json();
    ok(j.ok && j.total === 4, '순위표 인원 4명(닉네임별 최고 기록)');
    ok(j.entries[0].nickname === '산타할아버지' && j.entries[0].score === 4800, '1위 산타할아버지 4800');
    ok(j.entries[1].nickname === '✨반짝이' && j.entries[2].nickname === '루돌프' && j.entries[3].nickname === '빠른요청1', '동점·기록 순서 정렬 확인');
    ok(j.entries[2].score === 3200, '루돌프는 최고 기록 3200 유지');
    r = await fetch(BASE + '/api/leaderboard?limit=2'); j = await r.json();
    ok(j.entries.length === 2 && j.total === 4, 'limit 파라미터 동작');
    ok(fs.existsSync(DATA), 'data 파일 생성됨');

    console.log('4) 재시작 후 복원');
    p.kill('SIGTERM'); await sleep(600);
    p = startServer(); await waitUp();
    r = await fetch(BASE + '/api/leaderboard'); j = await r.json();
    ok(j.ok && j.total === 4 && j.entries[0].nickname === '산타할아버지' && j.entries[0].score === 4800, '재시작 후 기록 4명 그대로 복원');
    r = await fetch(BASE + '/status'); j = await r.json();
    ok(j.players === 4 && j.top && j.top.nickname === '산타할아버지', '/status players 4, top 반영');

    console.log('5) 깨진 저장 파일 복구');
    p.kill('SIGTERM'); await sleep(600);
    fs.writeFileSync(DATA, '{broken json');
    p = startServer(); await waitUp();
    r = await fetch(BASE + '/api/leaderboard'); j = await r.json();
    ok(r.status === 200 && j.ok && j.total === 0, '깨진 파일이면 빈 순위표로 정상 시작');

    console.log(`\n✅ 서버 테스트 ${passed}개 모두 통과`);
  } finally {
    try { p.kill('SIGKILL'); } catch (e) {}
    try { fs.rmSync(path.dirname(DATA), { recursive: true, force: true }); } catch (e) {}
  }
})().catch(e => { console.error('❌ 테스트 실패:', e); process.exit(1); });
