#!/usr/bin/env node
/* 🏫 우리 학교 기출(학생앱) 자료 만들기 — ms_exams_<학교>(수학비서 기출 DB) → sx_<학교>_<학년>
 *   원장 2026-12-01 「순서대로 진행 · 시험이 얼마 안 남아서 3번까지」(docs/mockup_ideas_other_app.html ③)
 *   학생앱이 자기 학교·학년 것 하나만 읽게 «학기·시험 종류»를 골라 가볍게 만든다(문항 그림 주소 · 정답 · 배점 · 단원 · 유형).
 *   기본: 2학기 기말 · 2022년부터.   실행: node sync/sx_publish.js [--sem 2] [--term 기말] [--from 2022] [--dry]
 *   ⚠️ 그림 주소는 ms_exams 의 서명 주소(365일) 그대로 — 만료 전에 ms_exams 를 다시 서명하면 이 스크립트도 다시 돌린다.
 *   ⚠️ 학생앱에는 «자기 학교 · 자기 학년» 것만 보인다(다른 학교 시험지는 안 보여 준다). */
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_KEY;
if (!U || !K) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY 필요'); process.exit(1); }
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' };
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const SEM = String(arg('sem', '2')), TERM = arg('term', '기말'), FROM = +arg('from', '2022'), DRY = process.argv.includes('--dry');
const SCHOOLS = ['옥길중', '범박중', '범박고', '소사고'];
const strip = (s) => String(s || '').replace(/^\d+\s*/, '').replace(/^(성질|유형)\d+\s*/, '').trim();
const sub = (x) => { const m = String(x || '').match(/\(([^()]+)\)\s*$/); return m ? m[1].trim() : strip(x).replace(/\d+$/, '').trim(); };   /* «상대도수8 (총도수가 …)» → 괄호 안 설명만 */
const get = async (k) => { const r = await fetch(U + '/rest/v1/lumen_store?key=eq.' + encodeURIComponent(k) + '&select=value', { headers: H }); const j = await r.json(); return j[0] && j[0].value; };
(async () => {
  for (const sch of SCHOOLS) {
    const v = await get('ms_exams_' + sch); if (!v || !Array.isArray(v.exams)) { console.log(sch, '자료 없음'); continue; }
    const by = {};
    v.exams.filter((e) => e.term === TERM && String(e.semester) === SEM && +e.year >= FROM).forEach((e) => { (by[e.grade] = by[e.grade] || []).push(e); });
    for (const g of Object.keys(by).sort()) {
      const exams = by[g].sort((a, b) => b.year - a.year), items = [];
      exams.forEach((e) => (e.cells || []).forEach((c) => {
        if (!c.imgUrl) return; const ch = c.chapters || [];
        items.push({ k: e.id + '/' + c.no, y: +e.year, no: c.no, sc: c.score || 0, a: c.answer == null ? '' : String(c.answer), at: c.answerType || '', d: c.difficulty || 0, img: c.imgUrl, u: strip(ch[1]), t: strip(ch[2]), s: sub(ch[3] || ch[2]) });
      }));
      const val = { school: sch, grade: g, sem: SEM, term: TERM, at: new Date().toISOString(), exams: exams.map((e) => ({ id: e.id, y: +e.year, n: (e.cells || []).length })), items };
      const key = 'sx_' + sch + '_' + g;
      /* 학원앱(v19-207)에서 숨긴 문항 · 고친 정답은 다시 만들어도 지킨다 */
      const old = await get(key); const keep = {}; ((old && old.items) || []).forEach((x) => { if (x.hide || x.ed) keep[x.k] = x; });
      items.forEach((x) => { const o = keep[x.k]; if (!o) return; if (o.hide) x.hide = true; if (o.ed) { x.a = o.a; x.ed = 1; } });
      console.log(key, '시험', exams.length, '문항', items.length, '단원', [...new Set(items.map((x) => x.u))].join(' · '), (JSON.stringify(val).length / 1024).toFixed(0) + 'KB');
      if (DRY) continue;
      const r = await fetch(U + '/rest/v1/lumen_store?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H), body: JSON.stringify({ key, value: val, updated_at: val.at }) });
      if (!r.ok) console.log('  ❌', r.status, await r.text());
    }
  }
})();
