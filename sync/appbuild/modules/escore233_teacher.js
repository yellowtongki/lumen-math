/* ═══════════════════ v19-233: ✍️ 서술형 첨삭 — 검토 화면 점수 칸이 소수 배점을 받는다 ═══════════════════
 * 바탕의 esRvScoreSet 이 점수를 정수로 반올림해서 4.4점·5.8점 같은 학교 시험 배점에 부분 점수를 줄 수 없었다.
 * 여기서 같은 이름으로 다시 정의한다(뒤 것이 쓰인다): 소수 둘째 자리까지 · 0 ~ 배점 사이 · 합계도 둘째 자리로 정리.
 * − / + 단추는 그대로 1점씩(배점을 넘으면 배점, 0 아래면 0). */
function es33R(x){ var n = Number(x); if(!isFinite(n)) return 0; return Math.round(n * 100 + 1e-7) / 100; }
function es33Clamp(v, max){ var m = Number(max); if(!isFinite(m) || m < 0) m = 0; var n = Number(v); if(!isFinite(n)) n = 0; return es33R(Math.max(0, Math.min(m, n))); }
function esRvRecalc(){ var d=ESR.data; d.total=es33R(d.items.reduce(function(s,i){ return s+esNum(i.score); },0)); d.maxTotal=es33R(d.items.reduce(function(s,i){ return s+esNum(i.maxScore); },0)); }
function esRvScore(dlt){ var it=ESR&&ESR.data.items[ESR.qi]; if(!it) return; esRvScoreSet(esNum(it.score)+dlt); }
function esRvScoreSet(v){ var it=ESR&&ESR.data.items[ESR.qi]; if(!it) return; var sc=es33Clamp(esNum(v), it.maxScore); it.score=sc; it.verdict=sc>=it.maxScore?'O':(sc>0?'△':'X'); ESR.dirty=true; esRvRecalc(); esRvRender(); }
try { window.esRvScore = esRvScore; window.esRvScoreSet = esRvScoreSet; window.es33R = es33R; window.es33Clamp = es33Clamp; } catch (e) {}
