#!/usr/bin/env node
/* 🎓 학교성적 백업 (2026-12-13 원장 「학교성적은 백업이 필요하다. 구글클라우드나 다른 저장소로의 백업」)
 *
 *   node sync/school_scores_backup.js            오늘치 백업 (매일 06:30 구글 클라우드 감시 작업 job_watch.js 가 함께 돌린다)
 *   node sync/school_scores_backup.js --list     백업 목록
 *   node sync/school_scores_backup.js --show 2026-12-13   그날 백업의 건수(내용은 화면에 찍지 않는다)
 *
 * 왜: 학교성적(lumen_store 'school_scores')은 학원앱이 «통째로 덮어쓰는» 자료다 — 옛 자료를 든 기기가 저장하면 새 성적이 사라질 수 있다.
 * 어디에:
 *   ① 서버 비공개 보관함  storage 버킷 `backups` / school_scores/<날짜>.json · latest.json   (학원앱·학생앱은 이 버킷을 읽지 않는다)
 *   ② 구글 클라우드 저장소  gs://$LUMEN_BACKUP_BUCKET/school_scores/<날짜>.json   — 환경변수가 있고 구글 클라우드 안에서 돌 때만
 * 날마다 한 장(같은 날 다시 돌리면 덮어씀). 지우지 않는다(한 장이 몇 KB).
 * 앞 백업보다 «기록이 사라졌으면» 텔레그램으로 알린다(TELEGRAM_BOT_TOKEN 이 있을 때) — 그날 백업도 그대로 남기므로 앞 날짜 것으로 되살릴 수 있다.
 * 되살리기는 자동으로 하지 않는다(원장 확인 뒤 채팅에서).
 * 비밀값: SUPABASE_URL · SUPABASE_SERVICE_KEY (환경변수). 학생 성적이 든 파일이므로 저장소·공개 버킷에 두지 않는다. */
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;
if (!SB || !KEY) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY 가 필요합니다'); process.exit(2); }
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
const BUCKET = 'backups', DIR = 'school_scores';
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ids = (v) => { const o = {}; Object.keys(v || {}).forEach((sid) => (v[sid] || []).forEach((r) => { if (r && r.id) o[sid + '|' + r.id] = 1; })); return o; };
const count = (v) => Object.keys(v || {}).reduce((s, k) => s + (v[k] || []).length, 0);

async function ensureBucket() {
  const r = await fetch(`${SB}/storage/v1/bucket/${BUCKET}`, { headers: H });
  if (r.ok) { const b = await r.json(); if (b.public) throw new Error('backups 버킷이 공개로 돼 있다 — 멈춤'); return; }
  const c = await fetch(`${SB}/storage/v1/bucket`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) });
  if (!c.ok) throw new Error('버킷 만들기 실패 ' + c.status + ' ' + (await c.text()).slice(0, 120));
}
async function getObj(name) { const r = await fetch(`${SB}/storage/v1/object/${BUCKET}/${DIR}/${name}`, { headers: H }); return r.ok ? r.json() : null; }
async function putObj(name, obj) {
  const r = await fetch(`${SB}/storage/v1/object/${BUCKET}/${DIR}/${name}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json', 'x-upsert': 'true' }, body: JSON.stringify(obj) });
  if (!r.ok) throw new Error('보관함 저장 실패 ' + r.status + ' ' + (await r.text()).slice(0, 120));
}
async function list() {
  const r = await fetch(`${SB}/storage/v1/object/list/${BUCKET}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: DIR + '/', limit: 1000, sortBy: { column: 'name', order: 'asc' } }) });
  return r.ok ? r.json() : [];
}
async function gcsPut(name, obj) {   // 구글 클라우드 안에서만(메타데이터 서버의 열쇠) — 밖에서는 조용히 건너뛴다
  const b = process.env.LUMEN_BACKUP_BUCKET; if (!b) return '설정 없음';
  try {
    const t = await (await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(3000) })).json();
    const r = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${b}/o?uploadType=media&name=${encodeURIComponent(DIR + '/' + name)}`, { method: 'POST', headers: { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
    return r.ok ? '저장' : '실패 ' + r.status;
  } catch (e) { return '건너뜀(' + String(e.message || e).slice(0, 40) + ')'; }
}
async function alert(text) {
  const TG = process.env.TELEGRAM_BOT_TOKEN; if (!TG) return;
  try {
    let id = process.env.TELEGRAM_CHAT_ID;
    if (!id) { const j = await (await fetch(`${SB}/rest/v1/lumen_store?key=eq.telegram_chat&select=value`, { headers: H })).json(); id = j[0] && j[0].value && j[0].value.id; }
    if (id) await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: id, text }) });
  } catch (e) {}
}

(async () => {
  const a = process.argv.slice(2);
  await ensureBucket();
  if (a[0] === '--list') { (await list()).forEach((f) => console.log(f.name, (f.metadata && f.metadata.size) || '')); return; }
  if (a[0] === '--show') { const o = await getObj(a[1] + '.json'); console.log(o ? `${a[1]} · 학생 ${Object.keys(o.value || {}).length}명 · 기록 ${count(o.value)}건 · 서버 고친 때 ${o.serverAt}` : '없음'); return; }
  const j = await (await fetch(`${SB}/rest/v1/lumen_store?key=eq.school_scores&select=value,updated_at`, { headers: H })).json();
  if (!j[0]) { console.log('서버에 school_scores 가 없다 — 백업 없음'); await alert('⚠️ 학교성적이 서버에서 사라졌습니다. Claude 에게 «학교성적 백업 확인»이라고 말해 주세요.'); process.exit(1); }
  let v = j[0].value; if (typeof v === 'string') v = JSON.parse(v);
  const day = kstDay(), snap = { day, at: new Date().toISOString(), serverAt: j[0].updated_at, n: count(v), value: v };
  const prev = await getObj('latest.json');
  let lost = 0; if (prev && prev.value) { const now = ids(v); lost = Object.keys(ids(prev.value)).filter((k) => !now[k]).length; }
  await putObj(day + '.json', snap);
  await putObj('latest.json', snap);
  const g = await gcsPut(day + '.json', snap);
  console.log(`학교성적 백업 ${day} · 학생 ${Object.keys(v).length}명 · 기록 ${snap.n}건 · 구글 저장소: ${g}` + (lost ? ` · ⚠ 앞 백업(${prev.day})에 있던 기록 ${lost}건이 없어짐` : ''));
  if (lost) await alert(`⚠️ 학교성적 기록 ${lost}건이 사라졌습니다 (앞 백업 ${prev.day} ${prev.n}건 → 지금 ${snap.n}건).\n직접 지우신 것이 아니면 Claude 에게 «학교성적 백업에서 되살려»라고 말해 주세요.`);
})().catch((e) => { console.error('학교성적 백업 실패:', e.message || e); process.exit(1); });
