/* ═══ v19-224 · 📘 루멘 리포트 여섯 칸 — 칸마다 «양호 · 보통 · 부족» 색 (원장 2026-12-23) ═══
 * 원장 「각 칸마다 양호 부족 평균 등을 바로 알 수 있게 색깔로 · 아하노트 해결 건수는 우선 삭제(아직 잘 안 맞는다) ·
 *        플래너가 31일이면 총 몇 번 중에 제출인지 애매하다 · 리커버리는 녹색 칸으로 강조(학원에서 그만큼 신경 써 준 것)」
 *  기준(한 곳에 모음 · 고치려면 LR4 만):
 *   푼 문제  : 보이는 평균(학원·학년)을 모두 넘으면 양호 · 모두의 80% 아래면 부족 · 그 사이 보통
 *   정답률   : 보이는 평균을 모두 넘으면 양호 · 모두보다 5%p 넘게 낮으면 부족 (평균을 끄면 80% / 65%)
 *   리커버리 : (v19-225) 날짜로 센다 — 불린 토요일 대비 참여한 토요일 100% 양호 · 60% 이상 보통 · 아래 부족 — 칸은 늘 녹색
 *   아하노트 : 한 주 1건 이상 양호 · 1건이라도 있으면 보통 · 0건 부족
 *   녹음     : 매주 냈거나 한 주 2회 이상 양호 · 2주에 1회 이상 보통 · 아래 부족
 *   플래너   : 기간 날수 대비 70% 이상 양호 · 40% 이상 보통 · 아래 부족
 *  문자열 연결로만(템플릿 리터럴 금지) · 색은 인쇄에도 나가게 줄마다 직접 넣는다 */
var LR4 = { nLow: 0.8, rateGap: 5, rateGood: 80, rateBad: 65, rcMid: 0.6, ahaWk: 1, recWk: 2, recMid: 0.5, plGood: 0.7, plMid: 0.4,
  col: { g: ['#0d9488', '#e6f6f1', '양호'], m: ['#475569', '#eef2f7', '보통'], b: ['#c2410c', '#fff1e7', '부족'] } };
function lr4Card(o){
  var c = o.st ? LR4.col[o.st] : null, rc = !!o.green;
  var box = 'position:relative;border-radius:10px;padding:9px 11px;min-width:0;'
    + (rc ? 'background:#e6f6f1;border:2px solid #0d9488;' : 'background:#fff;border:1px solid #e3e7ee;' + (c ? 'border-top:4px solid ' + c[0] + ';' : ''));
  var chip = c ? '<i style="position:absolute;top:8px;right:9px;font-style:normal;font-size:11px;font-weight:900;line-height:1;padding:4px 8px;border-radius:999px;color:' + (rc ? '#fff' : c[0]) + ';background:' + (rc ? c[0] : c[1]) + '">' + (o.word || c[2]) + '</i>' : '';
  return '<div style="' + box + '"><span' + (rc ? ' style="color:#0f766e;font-weight:800"' : '') + '>' + o.t + '</span>' + chip + '<b' + (rc ? ' style="color:#0f766e;display:block;margin-top:7px"' : '') + '>' + o.v + '</b><small' + (rc ? ' style="color:#0f766e;font-weight:700"' : '') + '>' + (o.sub || '&nbsp;') + '</small></div>';
}
function lr4Cards(X){
  var I = X.avgInfo || {}, m = LR.avgMode, A = I.A, G = I.G, g = I.g || '';
  var refs = []; if (A && (m === 'both' || m === 'acad' || (m === 'grade' && !G))) refs.push(['학원 평균', A]); if (G && (m === 'both' || m === 'grade')) refs.push([lrE(g) + ' 평균', G]);
  var ln = function(f, v, unit){ return refs.filter(function(r){ return r[1][f] != null; }).map(function(r){ var up = v != null && v >= r[1][f];
    return '<span style="display:block;font-size:11.5px;font-weight:700;color:' + (up ? '#0d9488' : '#b45309') + '">' + r[0] + ' ' + (unit ? r[1][f] + unit : lrN(r[1][f])) + ' ' + (up ? '▲' : '▼') + '</span>'; }).join(''); };
  var vs = function(f){ return refs.map(function(r){ return r[1][f]; }).filter(function(x){ return x != null; }); };
  /* 푼 문제 */
  var rn = vs('n'), sN = null; if (rn.length) sN = rn.every(function(a){ return X.n >= a; }) ? 'g' : (rn.every(function(a){ return X.n < a * LR4.nLow; }) ? 'b' : 'm');
  /* 정답률 */
  var rr = vs('rate'), sR = null;
  if (X.rate != null){ if (rr.length) sR = rr.every(function(a){ return X.rate >= a; }) ? 'g' : (rr.every(function(a){ return X.rate < a - LR4.rateGap; }) ? 'b' : 'm');
    else sR = X.rate >= LR4.rateGood ? 'g' : (X.rate >= LR4.rateBad ? 'm' : 'b'); }
  /* 리커버리 */
  var q = X.rcCall ? X.rcDone / X.rcCall : null, sC = q == null ? null : (q >= 1 ? 'g' : (q >= LR4.rcMid ? 'm' : 'b'));
  /* 아하 · 녹음 · 플래너 */
  var wk = Math.max(1, X.days / 7), aw = X.aha.n / wk, sA = aw >= LR4.ahaWk ? 'g' : (X.aha.n ? 'm' : (X.n >= 100 ? 'b' : null));
  var rw = X.rec.n / wk, sH = (X.rec.wkAll || rw >= LR4.recWk) ? 'g' : (rw >= LR4.recMid ? 'm' : 'b');
  var end = X.P.to, td = ''; try { td = crToday(); } catch(e){} if (td && td < end) end = td;
  var dd = Math.max(1, end >= X.P.from ? lrDays(X.P.from, end) : X.days), pq = X.pl.days / dd, sP = pq >= LR4.plGood ? 'g' : (pq >= LR4.plMid ? 'm' : 'b');
  var r1 = function(v){ return Math.round(v * 10) / 10; };
  return '<div class="lr-sum">'
    + lr4Card({ t: '푼 문제', v: lrN(X.n), sub: ln('n', X.n) || ('채점한 날 ' + X.actDays + '일'), st: sN })
    + lr4Card({ t: '정답률', v: X.rate == null ? '—' : X.rate + '%', sub: ln('rate', X.rate, '%') || ('맞음 ' + lrN(X.ok)), st: sR })
    + (X.rcCall ? lr4Card({ t: '🚑 리커버리', v: X.rcDone + '일 참여<em style="font-style:normal;font-size:13px;font-weight:700"> / 불린 ' + X.rcCall + '일</em>', sub: '학원이 따로 챙긴 보충<br>학습지 시도 ' + (X.rcSheetN || 0) + '번 · ' + lrN(X.rcQ || 0) + '문제', st: sC, green: true, word: sC === 'g' ? '모두 참여' : (sC === 'm' ? '참여 보통' : '참여 부족') })
      : lr4Card({ t: '리커버리', v: '없음', sub: '따로 부를 일이 없었습니다' }))
    + lr4Card({ t: '아하노트', v: X.aha.n + '건', sub: X.aha.n ? '한 주에 ' + r1(aw) + '건꼴' : '질문이 없었습니다', st: sA })
    + lr4Card({ t: '하브루타 녹음', v: X.rec.n + '회', sub: X.rec.wkAll ? X.rec.wkAll + '주 연속 제출' : '한 주에 ' + r1(rw) + '회꼴', st: sH })
    + lr4Card({ t: '플래너', v: X.pl.days + '일<em style="font-style:normal;font-size:13px;font-weight:700;color:#5f6b80"> / ' + dd + '일 중</em>', sub: Math.round(pq * 100) + '% 제출' + (X.pl.avg == null ? '' : ' · 평균 ' + X.pl.avg + '점'), st: sP })
    + '</div>';
}
if (typeof lrCompute === 'function'){ var _lrCompute224 = lrCompute; lrCompute = function(st, d){
  var X = _lrCompute224(st, d);
  try { if (X) X.cardsHtml = lr4Cards(X); } catch(e){ try { console.error('[루멘 리포트 칸]', e); } catch(_){} }
  return X;
}; }
