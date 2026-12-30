/* ═══════════════════════════════════════════════════════════════════
 * v19-210: 🚑 리커버리 — «학생앱에 떴는지» 한눈에 (원장 2026-12-04 「학생앱 리커버리 카드는 리커버리 화면에서 어떤 것을 눌러야 표기되나? 알기 편하게 보여줘야 한다」)
 *  [까닭] 학생앱 빨간 카드는 ① 왼쪽 ✓(호출 확정) → ② 🛠 도구 서랍 안 «📣 학생앱에 알리기» 를 눌러야 뜬다.
 *         주·숙 체크만으로는 안 뜨고, 📣 버튼은 서랍에 숨어 있었다. 실제로 마지막 알림이 10/9 였다.
 *  [고침] ① 보드 맨 위 띠: «호출 n명 중 학생앱에 뜬 학생 m명» + 바로 누르는 «📣 학생앱에 알리기» + 3단계 안내
 *         ② 호출 칸에 학생마다 📱 칩 — «📱 떠 있음» / «📱 아직» / «📱 바뀜»(알린 뒤 사유·시간이 바뀜 → 다시 알리기)
 *         ③ 화면을 열 때 서버의 rc_calls_pub 를 읽는다(1분에 한 번) · 알리기 뒤 바로 다시 읽는다
 *  ※ 바탕 함수는 감싸기만 한다. 문자열 연결로만 HTML.
 * ═══════════════════════════════════════════════════════════════════ */
(function(){
  try {
    var css = document.createElement('style');
    css.textContent = '.rp210{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 10px;padding:10px 12px;border-radius:12px;border:1.5px solid #fecaca;background:#fff7f7}'
      + '.rp210.ok{border-color:#bbf7d0;background:#f0fdf4}.rp210.none{border-color:#e2e8f0;background:#f8fafc}'
      + '.rp210-t{font-weight:900;color:#0d2240;font-size:13px}.rp210-s{font-weight:800;font-size:12.5px;color:#b91c1c}.rp210.ok .rp210-s{color:#15803d}.rp210.none .rp210-s{color:#64748b}'
      + '.rp210-go{border:none;border-radius:9px;padding:7px 12px;background:#dc2626;color:#fff;font-family:inherit;font-size:12.5px;font-weight:900;line-height:1;cursor:pointer}.rp210.ok .rp210-go{background:#fff;color:#15803d;border:1.5px solid #86efac}'
      + '.rp210-go:focus-visible{outline:2px solid #1d4ed8;outline-offset:2px}'
      + '.rp210-steps{flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;font-weight:700;color:#475569}.rp210-steps b{color:#0d2240}'
      + '.rb174-pill.rp210-on{background:#ecfdf5;color:#15803d;border:1px solid #bbf7d0}.rb174-pill.rp210-no{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}.rb174-pill.rp210-ch{background:#fffbeb;color:#b45309;border:1px solid #fde68a}';
    (document.head || document.documentElement).appendChild(css);
  } catch(e){}
})();
var RP210 = { pub: null, at: 0, busy: false };
function rp210Load(force){
  if (RP210.busy || (!force && Date.now() - RP210.at < 60000)) return;
  var sb = null; try { sb = getSupaClient(); } catch(e){} if (!sb) return;
  RP210.busy = true;
  Promise.resolve(sb.from('lumen_store').select('value').eq('key', 'rc_calls_pub')).then(function(r){
    RP210.busy = false; RP210.at = Date.now();
    var v = r && r.data && r.data[0] && r.data[0].value;
    var old = JSON.stringify(RP210.pub); RP210.pub = v || {};
    if (JSON.stringify(RP210.pub) !== old && VIEW === 'recovery') { try { render(); } catch(e){} }
  }, function(){ RP210.busy = false; RP210.at = Date.now(); });
}
/* 학생 한 명이 학생앱에 어떻게 떠 있는지 — 'on' 떠 있음 · 'no' 아직 · 'ch' 바뀜 · '' 호출 아님 */
function rp210State(k, row, e){
  e = e || {};
  if (!e.on || e.done || e.noshow) return '';
  var P = RP210.pub; if (!P) return '';
  var st = null; try { st = rh209Stu(k); } catch(x){}
  var code = st && (st.lumen_rec_code || st.code); if (!code) return 'no';
  var wk = ''; try { wk = rcWeekKey(); } catch(x){}
  var it = (P.week === wk && P.items) ? P.items[String(code)] : null;
  if (!it) return 'no';
  var why = ''; try { var f = rh209Flags(k, row, e, rh209Info(st)); why = (f.T ? 't' : '') + (f.H ? 'h' : ''); } catch(x){}
  if ((it.slot || '') !== (e.slot || '') || (it.why !== undefined && why && it.why !== why)) return 'ch';
  return 'on';
}
function rp210Pill(s){
  if (s === 'on') return rb174Pill('rp210-on', '📱 떠 있음', '학생앱 홈에 리커버리 카드가 떠 있어요');
  if (s === 'ch') return rb174Pill('rp210-ch', '📱 바뀜', '알린 뒤 사유나 시간이 바뀌었어요 — 위 «📣 학생앱에 알리기»를 다시 눌러 주세요');
  if (s === 'no') return rb174Pill('rp210-no', '📱 아직', '호출은 했지만 학생앱에는 아직 안 떴어요 — 위 «📣 학생앱에 알리기»를 눌러 주세요');
  return '';
}
function rp210Md(iso){ var m = String(iso || '').match(/^\d{4}-(\d\d)-(\d\d)T(\d\d):(\d\d)/); if (!m) return ''; var d = new Date(iso); var z = new Date(d.getTime() + 9 * 3600000); return (z.getUTCMonth() + 1) + '/' + z.getUTCDate() + ' ' + String(z.getUTCHours()).padStart(2, '0') + ':' + String(z.getUTCMinutes()).padStart(2, '0'); }
function rp210Bar(all){
  var n = 0, on = 0, no = 0, ch = 0;
  all.forEach(function(x){ var s = rp210State(x.k, x.row, x.e); if (!s) return; n++; if (s === 'on') on++; else if (s === 'ch') ch++; else no++; });
  var P = RP210.pub, wk = ''; try { wk = rcWeekKey(); } catch(e){}
  var last = (P && P.updated) ? rp210Md(P.updated) : '';
  var cls = '', msg;
  if (!P) msg = '불러오는 중…';
  else if (!n) { cls = ' none'; msg = '아직 호출 확정한 학생이 없어요 — 학생앱에 뜬 카드 없음'; }
  else if (!no && !ch) { cls = ' ok'; msg = '✅ 호출 ' + n + '명 모두 학생앱에 떠 있어요'; }
  else msg = '⚠ 호출 ' + n + '명 중 ' + (no + ch) + '명은 학생앱에 아직 안 떴어요' + (ch ? ' (바뀜 ' + ch + ')' : '');
  var h = '<div class="rp210' + cls + '" data-rp210="1"><span class="rp210-t">📱 학생앱 리커버리 카드</span><span class="rp210-s" data-rp210-msg="1">' + rb174Q(msg) + '</span>';
  if (n) h += '<button type="button" class="rp210-go" data-rp210-go="1" onclick="rcPublishCalls()">📣 학생앱에 알리기 (' + n + '명)</button>';
  h += '<span class="rb174-dim" style="font-size:11px">' + (last ? '마지막 알림 ' + rb174Q(last) + (P.week && P.week !== wk ? ' · 지난 주 것' : '') : (P ? '아직 알린 적 없음' : '')) + '</span>';
  h += '<span class="rp210-steps"><span><b>①</b> 왼쪽 ✓ 를 눌러 «호출» 확정</span><span>→ <b>②</b> 주 · 숙 사유 확인</span><span>→ <b>③</b> 📣 학생앱에 알리기</span><span>— 그래야 학생 홈 화면에 빨간 카드가 떠요. 주·숙 체크만으로는 안 떠요.</span></span>';
  return h + '</div>';
}
if (typeof rb174Chips === 'function') rb174Chips = (function(orig){ return function(all){
  var h = orig.apply(this, arguments);
  try { h = rp210Bar(all || []) + h; } catch(e){ try { console.warn('[학생앱 카드 띠]', e); } catch(_){} }
  return h;
}; })(rb174Chips);
if (typeof rb174Row === 'function') rb174Row = (function(orig){ return function(x, dt){
  var h = orig.apply(this, arguments);
  try {
    var p = rp210Pill(rp210State(x.k, x.row, x.e));
    if (p) { var j = h.indexOf('</td><td class="rb174-tm">'); if (j > 0) h = h.slice(0, j) + ' ' + p + h.slice(j); }
  } catch(e){}
  return h;
}; })(rb174Row);
if (typeof rcPublishCalls === 'function') window.rcPublishCalls = (function(orig){ return async function(){
  var r = await orig.apply(this, arguments);
  RP210.at = 0; rp210Load(true);
  return r;
}; })(window.rcPublishCalls);
if (typeof rRecovery === 'function') rRecovery = (function(orig){ return function(){
  try { rp210Load(false); } catch(e){}
  return orig.apply(this, arguments);
}; })(rRecovery);
