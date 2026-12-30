/* ═══════════════════════════════════════════════════════════════════
 * v19-213: 📅 플래너 «어제 장 + 오늘 장»을 낸 날은 오늘 장 기준으로 제출 점수
 *   원장 2026-12-10 「플래너 지각기준은 다음날인 새벽3시이다 … 2번은 오늘 장 기준으로 점수 주자」
 *   [무엇이 문제였나] 지각 기준(플래너 날짜 다음 날 새벽 3시)은 맞게 돌고 있었다. 다만 학생이 «어제 것(D-1) + 오늘 것(D)» 두 장을
 *     D일(새벽 3시 전까지)에 내면, 앞 장(D-1)을 그날 플래너로 보고 «지각 1점»을 줬다. 오늘 장은 제때 낸 것이다.
 *   [규칙] 앞 장 = 제출일 − 1, 뒤 장 = 제출일 일 때만 → 오늘 장 한 장을 제때 낸 것으로 본다(1장 제출 점수 · 정시).
 *     제출일 = 올린 시각의 날짜, 새벽 3시 전이면 전날(학생앱 마감과 같은 규칙). 며칠 치를 몰아서 낸 것은 그대로 지각.
 *   [12월 다시 계산] plToday213Fix — 12월에 이미 승인된 세트 가운데 이 경우만, 저장된 점수가 «지각 기준 합계» 그대로일 때만
 *     새 합계로 바꾼다(원장님이 손으로 고친 점수는 건드리지 않는다). 기기마다 한 번. 다른 기기에서 이미 바뀌었으면 아무것도 안 한다.
 * ═══════════════════════════════════════════════════════════════════ */
function plToday213Exp(stamp){
  var m = String(stamp || '').match(/^(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})/); if (!m) return null;
  var d = new Date(+m[1], +m[2] - 1, +m[3]); if ((+m[4]) * 100 + (+m[5]) < (getPlannerConfig().deadlineHour || 3) * 100) d.setDate(d.getDate() - 1);
  return d;
}
function plToday213(dateStr, stamp, nextStr){
  try {
    var a = parsePlannerDateStr(dateStr), b = parsePlannerDateStr(nextStr), e = plToday213Exp(stamp); if (!a || !b || !e) return false;
    var da = new Date(a.y, a.m - 1, a.d), db = new Date(b.y, b.m - 1, b.d), y = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 1);
    return db.getTime() === e.getTime() && da.getTime() === y.getTime();
  } catch(err){ return false; }
}
var _plCalc213 = calcPlannerScoreByPlannerDate, _plTiming213 = classifyPlannerTiming, PL213_LAST = {};
calcPlannerScoreByPlannerDate = function(plannerDateStr, submitStamp, fileCount, nextDateStr){
  if (fileCount >= 1 && plToday213(plannerDateStr, submitStamp, nextDateStr)){ PL213_LAST[submitStamp] = nextDateStr; return _plCalc213(nextDateStr, submitStamp, 1, ''); }   /* 오늘 장 한 장 · 정시 */
  return _plCalc213(plannerDateStr, submitStamp, fileCount, nextDateStr);
};
classifyPlannerTiming = function(plannerDateStr, submitStamp){
  /* 화면의 «정시/지각» 딱지 — 날짜만 받는 함수라, 같은 세트의 점수 계산(바로 앞에서 불림)이 오늘 장 기준이었으면 정시 */
  if (PL213_LAST[submitStamp]) return 'ontime';
  return _plTiming213(plannerDateStr, submitStamp);
};
window.plToday213Fix = function(force){
  var KEY = 'pl_today213_fix';
  try { if (!force && localStorage.getItem(KEY)) return null; } catch(e){}
  if (typeof students === 'undefined' || !students || !students.length) return null;
  var n = 0, who = {};
  students.forEach(function(st){
    if (!st || !st.lumen_planner) return;
    (st.lumen_planner_photos || []).forEach(function(p){
      var a = p && p.analysis; if (!a || !p.reviewed || String(p.setId || '').indexOf('202612') !== 0) return;
      if (!plToday213(a.date, p.setId, a.dateNext)) return;
      var fc = plFileCount(p); if (fc < 1) return;
      var num = function(k){ return parseInt(a[k], 10) || 0; }, parts = num('studyScore') + num('practiceScore') + num('specificScore') + num('feedbackScore');
      var lateSub = fc >= 1 ? (typeof plLatePts === 'function' ? plLatePts(a.date) : 1) : 0;
      var oldT = plUseManual(p, lateSub + parts), newT = plUseManual(p, calcPlannerScoreByPlannerDate(a.date, p.setId, fc, a.dateNext) + parts);
      if (newT === oldT || st.lumen_planner[a.date] !== oldT) return;   /* 손으로 고친 점수 · 이미 바뀐 점수는 그대로 */
      plSetScore(st, a.date, newT, '오늘 장 기준(12월 다시 계산)'); n++; who[st.id] = st;
    });
  });
  try { localStorage.setItem(KEY, new Date().toISOString() + ' · ' + n); } catch(e){}
  if (n){
    try { saveStudents(); } catch(e){}
    try { if (typeof publishPlannerDataForStudent === 'function') Object.keys(who).forEach(function(k){ publishPlannerDataForStudent(who[k]); }); } catch(e){}
    try { plToast('📅 12월 플래너 ' + n + '건 — «어제+오늘 장»을 오늘 장 기준(정시)으로 다시 계산했어요'); } catch(e){}
    try { if (typeof render === 'function') render(); } catch(e){}
  }
  return n;
};
/* 등록부가 올라온 뒤 한 번 (서버와 맞춘 다음이 좋아 조금 기다린다) */
setTimeout(function(){ try { plToday213Fix(); } catch(e){} }, 20000);
