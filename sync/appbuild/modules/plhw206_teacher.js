/* ═══════════════════════════════════════════════════════════════════
 * v19-206: 📚 숙제 점수 → 플래너 랭킹 합산 (원장 결정 2026-12-01 「144점 합산으로 하자. 추천대로 만들어」)
 *   [왜] 플래너만 내고 숙제는 안 해오는 학생이 상금을 받았다(11월 1위 숙제 확정 3회 · 3위는 이행도 93%).
 *   [규칙] 12월부터. 원장님이 숙제체크에서 «확정»한 날(등록부 lumen_hw[날짜])마다
 *     회당 점수 = 회당 만점 × (풀이 + 채점 + 오답) ÷ 300 (반올림) · 아하노트 칸은 안 넣는다
 *     회당 만점 = 144 ÷ 한 달 수업 횟수 — 주 3일 반 12회 → 12점 · 주 2일 반(초등 화목) 8회 → 18점 (한 달 만점 144 로 같다)
 *     학생이 내기만 하고 선생님 값이 없는 날 = 0점. 한 달 144점을 넘지 않는다.
 *   [합계] 월 랭킹 = 매일 + 계획 + 순공 + 숙제. 발행 랭킹(planner_ranking_<달>) 줄에 hw·hwN·hwPer 를 더 담는다
 *     → 학생앱 랭킹 · 📔 플래너 리그(상금) · 입력 표 합계 · 🏆 랭킹 화면이 같은 숫자.
 *   [확정하면 바로] hwcSave(숙제체크 칸 저장) 뒤 몇 초 모았다가 이번 달·지난달 랭킹을 다시 올린다.
 *   [무료 플래너] 기준 200 → 300점(PHW.FREE). 🏆 랭킹 줄에 🎁 표시만 — 지급은 원장님이.
 *   ※ 문자열 연결로만 쓴다(템플릿 리터럴 금지). 11월까지의 점수는 한 글자도 안 바뀐다.
 * ═══════════════════════════════════════════════════════════════════ */
var PHW = { FROM: '2026-12', MAX: 144, N3: 12, N2: 8, FALLBACK2: { T3: 1 }, FREE: 300, FREE_OLD: 200, timer: 0, busy: 0, again: 0 };
/* 한 달 수업 횟수 — 반 수업 요일(lumen_group_days)이 2일이면 8회, 아니면 12회. 요일 자료가 없으면 초등 화목반(T3)만 8회 */
function phwN(st){
  var g = String((st && st.group) || '').trim(), d = null;
  try { if (typeof PWB !== 'undefined' && PWB.days) d = PWB.days[g]; } catch(e){}
  if (d && d.length) return d.length <= 2 ? PHW.N2 : PHW.N3;
  return PHW.FALLBACK2[g] ? PHW.N2 : PHW.N3;
}
function phwPer(st){ return PHW.MAX / phwN(st); }
/* 한 칸(선생님 값) → 점수. 값이 없으면 null */
function phwCellPt(v, per){
  var n = (typeof hwcNorm === 'function') ? hwcNorm(v) : v; if (!n) return null;
  return Math.round(per * ((Number(n.p) || 0) + (Number(n.c) || 0) + (Number(n.w) || 0)) / 300);
}
/* 한 달('YYYY-MM') 숙제 점수 — { pt, n(확정 횟수), per, rows:[{d,p,c,w,pt}] } */
function phwMonth(st, ym){
  var per = phwPer(st), out = { pt: 0, n: 0, per: per, rows: [] };
  ym = String(ym || '').replace('.', '-');
  if (!st || ym < PHW.FROM) return out;
  var h = st.lumen_hw || {};
  Object.keys(h).sort().forEach(function(iso){
    if (iso.slice(0, 7) !== ym) return;
    var pt = phwCellPt(h[iso], per); if (pt == null) return;
    var n = hwcNorm(h[iso]);
    out.rows.push({ d: iso, p: n.p, c: n.c, w: n.w, pt: pt }); out.pt += pt; out.n++;
  });
  if (out.pt > PHW.MAX) out.pt = PHW.MAX;
  return out;
}
/* 기간(sIso~eIso) 숙제 점수 — 달마다 144 상한 */
function phwRange(st, sIso, eIso){
  if (!st || !sIso || !eIso) return 0;
  var a = sIso.slice(0, 7), b = eIso.slice(0, 7), sum = 0, guard = 0;
  while (a <= b && guard++ < 36){
    if (a >= PHW.FROM){
      var m = phwMonth(st, a), s = 0;
      m.rows.forEach(function(r){ if (r.d >= sIso && r.d <= eIso) s += r.pt; });
      sum += Math.min(s, PHW.MAX);
    }
    var y = +a.slice(0, 4), mo = +a.slice(5, 7) + 1; if (mo > 12){ mo = 1; y++; }
    a = y + '-' + (mo < 10 ? '0' : '') + mo;
  }
  return sum;
}

/* ── ① 발행 랭킹: 합계에 숙제 점수 (원래 calcPlannerRankingForMonth 와 같은 순서·같은 동점 규칙) ── */
calcPlannerRankingForMonth = function(ym){
  var activeStudents = (typeof students !== 'undefined' ? students : []).filter(function(s){ return !s.withdrawn && s.name; });
  var masks = buildMaskedNameMap(activeStudents);
  var hwOn = String(ym || '') >= PHW.FROM;
  var scored = activeStudents.map(function(s){
    var r = sumPlannerScoresForMonth(s, ym);
    var _wk = (typeof plwMonthWeekly === 'function') ? plwMonthWeekly(s, ym) : 0;
    var row = { id: s.id, code: s.lumen_rec_code || '',
      maskedName: (typeof nickOf === 'function') ? (nickOf(s) || '○○○') : (masks[s.id] || s.name),
      total: r.total + _wk, daily: r.total, weekly: _wk, days: r.days, max: r.max };
    if (hwOn){ var m = phwMonth(s, ym); row.hw = m.pt; row.hwN = m.n; row.hwPer = m.per; row.total += m.pt; }
    return row;
  }).filter(function(r){ return r.total > 0; });
  scored.sort(function(a, b){ return b.total - a.total; });
  var ranked = [], lastScore = null, lastRank = 0;
  scored.forEach(function(r, idx){
    if (r.total !== lastScore){ lastRank = idx + 1; lastScore = r.total; }
    r.rank = lastRank; ranked.push(r);
  });
  return ranked;
};
window.calcPlannerRankingForMonth = calcPlannerRankingForMonth;

/* ── ② 플래너 입력 표 합계 칸 ── */
plrGridTotal = function(st, ym, daily, tColor){
  if (ym < '2026.10') return String(daily);
  var a = 0, b = 0;
  try { if (PWB.loaded && st && st.lumen_rec_code) plwMonthWeeks(ym.replace('.', '-')).forEach(function(W){ var sp = plrSplit(plwScore(st, W)); a += sp.plan; b += sp.sg; }); } catch(e){}
  var hw = (ym.replace('.', '-') >= PHW.FROM) ? phwMonth(st, ym).pt : null;
  return '<div style="line-height:1.1">' + (daily + a + b + (hw || 0)) + '</div><div style="font-size:9px;font-weight:700;color:#94a3b8;white-space:nowrap">매일 ' + daily + ' · <span style="color:#1d4ed8">계획 ' + a + '</span> · <span style="color:#7c3aed">순공 ' + b + '</span>'
    + (hw == null ? '' : ' · <span class="phw-g" style="color:#0f9d6b">숙제 ' + hw + '</span>') + '</div>';
};
window.plrGridTotal = plrGridTotal;

/* ── ③ 🏆 랭킹 화면 줄 아래 나눔 · 안내 글 (rPlannerRanking 의 줄 계산은 build_app.py v19-206 rep 로 hw 를 더한다) ── */
rk113Split = function(r){
  var hw = (typeof r.hw === 'number');
  return '<div style="font-size:9.5px;font-weight:700;color:#94a3b8;white-space:nowrap">매일 ' + r.daily + ' · <span style="color:#1d4ed8">계획 ' + r.plan + '</span> · <span style="color:#7c3aed">순공 ' + r.sg + '</span>'
    + (hw ? ' · <span class="phw-rk" style="color:#0f9d6b">숙제 ' + r.hw + '</span>' : '')
    + (hw && r.free ? ' <span class="phw-free" title="무료 플래너 기준 ' + PHW.FREE + '점 이상">🎁</span>' : '') + '</div>';
};
var _phwNoteBase = rk113Note;
rk113Note = function(weeks){
  var base = _phwNoteBase(weeks);
  return base + '<div class="phw-note" style="margin-top:6px;font-size:11px;font-weight:700;color:#0b6b4a;background:#e8f8f0;border:1px solid #b7e6cf;border-radius:10px;padding:7px 10px;line-height:1.55">'
    + '📚 12월부터 합계에 <b>숙제 점수</b>를 더해요 — 숙제체크에서 확정한 날마다 (풀이 + 채점 + 오답 평균) × 회당 만점 · 주 3일 반 12점 · 주 2일 반 18점 · 한 달 만점 ' + PHW.MAX + '점<br>'
    + '<span style="color:#3f7d63;font-weight:600">확정 안 한 날은 0점 · 확정하면 몇 초 뒤 학생앱 랭킹에 들어가요 · 🎁 = 무료 플래너 기준 ' + PHW.FREE + '점 이상(전에는 ' + PHW.FREE_OLD + '점)</span></div>';
};

/* ── ④ 확정하면 바로: hwcSave 뒤 몇 초 모았다가 이번 달·지난달 랭킹 다시 올리기 ── */
async function phwRepublish(){
  if (PHW.busy){ PHW.again = 1; return; }
  PHW.busy = 1;
  try {
    try { if (typeof plwLoad === 'function') await plwLoad(); } catch(e){}
    if (typeof PWB === 'undefined' || !PWB.loaded) return;   /* 주간 점수 자료 없이 올리면 합계가 줄어든다 — 올리지 않는다 */
    var sb = plSb(); if (!sb) return;
    var now = new Date(), ymThis = getCurrentYearMonth(), pd = new Date(); pd.setDate(1); pd.setMonth(pd.getMonth() - 1);
    var ymPrev = pd.getFullYear() + '-' + String(pd.getMonth() + 1).padStart(2, '0');
    var yms = [ymThis]; if (ymPrev >= PHW.FROM) yms.push(ymPrev);
    for (var i = 0; i < yms.length; i++){
      var rows = calcPlannerRankingForMonth(yms[i]); if (!rows.length && i > 0) continue;
      await sb.from('lumen_store').upsert({ key: 'planner_ranking_' + yms[i], value: { month: yms[i], ranking: rows, updatedAt: now.toISOString() }, updated_at: now.toISOString() }, { onConflict: 'key' });
    }
    if (typeof lgPlannerPublish === 'function'){ try { await lgPlannerPublish(); } catch(e2){} }
  } catch(e){ try { console.warn('[숙제 점수 → 랭킹] 다시 올리기 실패', e); } catch(_){} }
  finally { PHW.busy = 0; if (PHW.again){ PHW.again = 0; phwQueue(); } }
}
function phwQueue(){ if (PHW.timer) clearTimeout(PHW.timer); PHW.timer = setTimeout(function(){ PHW.timer = 0; phwRepublish(); }, 4000); }
(function(){
  if (typeof hwcSave !== 'function') return;
  var orig = hwcSave;
  hwcSave = function(st, iso, obj){
    var r = orig.apply(this, arguments);
    try { if (String(iso || '').slice(0, 7) >= PHW.FROM) phwQueue(); } catch(e){}
    return r;
  };
  window.hwcSave = hwcSave;
})();
