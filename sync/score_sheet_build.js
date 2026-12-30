#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
 * 기출 점수 기록지 만들기  (2026-12-04 원장님 지시)
 * ═══════════════════════════════════════════════════════════════════
 * 학생마다 «자기가 푼 기출 시험지 점수»를 손으로 적어 두는 출력물.
 * 학원앱 「기출 해설집」 목록(lumen_store 의 lumen_haesol_catalog)에 있는
 * 시험지를 학년별로 모아 score_sheet.html 안의 목록 자리에 넣는다.
 *
 *   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
 *     node sync/score_sheet_build.js            # score_sheet.html 목록 새로 고침
 *     node sync/score_sheet_build.js --pdf DIR  # 학년별 빈 기록지 PDF 도 만든다
 *
 * 새 해설집을 올린 뒤 한 번 돌리면 기록지에도 그 시험이 들어간다.
 * 학생 이름은 화면에서 그때그때 적어 인쇄할 뿐, 어디에도 저장하지 않는다.
 * 환경변수: SUPABASE_URL, SUPABASE_SERVICE_KEY (저장소에 키를 넣지 않는다)
 */
const fs = require('fs'), path = require('path');
const HTML = path.join(__dirname, '..', 'score_sheet.html');
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_KEY;

const short = s => s.replace(/고등학교$/, '고').replace(/중학교$/, '중').replace(/여자고$/, '여고');
const gradeOf = g => (g || '').replace(/\s*공통$/, '').trim();
/* 「2021~2024 · 2학기 기말 대비」 같은 모음집 이름을 칸에 맞게 줄인다 → 「21~24 기말 모음」 */
const termOf = t => {
  const raw = t || ''; t = raw.replace(/\s*·\s*/g, ' ').trim();
  if (!/대비/.test(t)) return t;
  const kind = /중간/.test(t) ? '중간' : '기말';
  const r = raw.match(/20(\d\d)~20(\d\d)/) || raw.match(/(\d\d)·(\d\d)년/);
  return r ? `${r[1]}${raw.includes('~') ? '~' : '·'}${r[2]} ${kind} 모음` : t.replace(/\s*대비$/, '');
};

(async () => {
  if (!U || !K) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_KEY 환경변수가 없습니다');
  const r = await fetch(`${U}/rest/v1/lumen_store?key=eq.lumen_haesol_catalog&select=value`, { headers: { apikey: K, Authorization: 'Bearer ' + K } });
  let v = (await r.json())[0].value; if (typeof v === 'string') v = JSON.parse(v);
  const L = Array.isArray(v) ? v : (v.list || v.items || v.exams);
  const rows = L.map(e => ({ g: gradeOf(e.grade), s: short(e.school || ''), t: termOf(e.term), n: e.n || (e.qs || []).length, c: e.code }))
    .filter(x => x.g && x.s);
  const termKey = t => { const y = (t.match(/20\d\d/) || ['2100'])[0]; return y + (/1학기/.test(t) ? '1' : '2') + (/중간/.test(t) ? '1' : '2'); };
  rows.sort((a, b) => a.g.localeCompare(b.g, 'ko') || a.s.localeCompare(b.s, 'ko') || termKey(a.t).localeCompare(termKey(b.t)));
  const json = '[\n' + rows.map(x => JSON.stringify(x)).join(',\n') + '\n]';
  let h = fs.readFileSync(HTML, 'utf8');
  const a = h.indexOf('/*EXAMS*/'), b = h.indexOf('/*END*/');
  if (a < 0 || b < 0) throw new Error('score_sheet.html 에 /*EXAMS*/ … /*END*/ 자리가 없습니다');
  h = h.slice(0, a + 9) + json + h.slice(b);
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  h = h.replace(/(<span id="upd">)[^<]*/, `$1${today}`);
  fs.writeFileSync(HTML, h);
  const by = {}; rows.forEach(x => by[x.g] = (by[x.g] || 0) + 1);
  console.log('기록지 목록 갱신:', rows.length, '개 —', Object.entries(by).map(([g, n]) => g + ' ' + n).join(' · '));

  const i = process.argv.indexOf('--pdf');
  if (i > 0) {
    const out = process.argv[i + 1] || '.'; fs.mkdirSync(out, { recursive: true });
    const { chromium } = require('playwright');
    const br = await chromium.launch({ args: ['--no-sandbox'] })
      .catch(() => chromium.launch({ args: ['--no-sandbox', '--headless'], executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' }));
    const p = await br.newPage();
    for (const g of Object.keys(by)) {
      await p.goto('file://' + HTML + '#' + encodeURIComponent(g));
      await p.waitForTimeout(300);
      const f = path.join(out, `기출점수기록지_${g}.pdf`);
      await p.pdf({ path: f, format: 'A4', printBackground: true, preferCSSPageSize: true });
      console.log('PDF:', f);
    }
    await br.close();
  }
})().catch(e => { console.error('실패:', e.message); process.exit(1); });
