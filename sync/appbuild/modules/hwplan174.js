/* v2-174: 📅 오늘의 과제 — 원장님이 학원앱 «과제 계획»에서 정한 날짜별 과제를 홈에 보여 준다
 *  (원장 2026-12-10 「하루에 몇문제를 풀면 이문제집이 끝나는지를 학원,학생앱에 보여주는 기능」 · 체크는 학생 직접 + 매쓰플랫 채점 자동 둘 다 · 계획은 원장만)
 *  읽기: lumen_store hwplan_<코드> {show,start,end,books[],days{날짜:[{k,t,n,x,q,e}]},redoAt} · mf_answer_records(내 채점 O/X)
 *  쓰기: lumen_store hwplan_done_<코드> {날짜:{책:1}} — 내가 누른 ✓ 뿐. 계획은 못 바꾼다.
 *  홈 «📌 오늘 할 일» 바로 위에 카드 하나. 계획이 없거나 숨김이면 카드도 없다. ES5 · 문자열 연결만. */
(function(){
  try {
    var css = document.createElement('style');
    css.textContent = '.hwp174{background:#fff;border-radius:18px;padding:13px 13px 11px;margin-bottom:10px;box-shadow:0 1px 4px rgba(15,23,42,.06)}'
      + '.hwp174-hd{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:900;color:#0d2240}.hwp174-hd small{font-size:12px;color:#64748b;font-weight:700}'
      + '.hwp174-nav{margin-left:auto;display:flex;gap:6px}.hwp174-nav button{border:none;background:#f1f5f9;border-radius:50%;width:30px;height:30px;font-size:13px;color:#0d2240;cursor:pointer;font-family:inherit;line-height:1}'
      + '.hwp174-sum{display:flex;align-items:center;gap:11px;margin:10px 0 4px}.hwp174-ring{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}.hwp174-ring span{background:#fff;width:39px;height:39px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#0d2240}'
      + '.hwp174-sum b{font-size:19px;color:#0d2240}.hwp174-sum small{display:block;font-size:12px;color:#64748b;font-weight:700}'
      + '.hwp174-it{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:none;background:#f8fafc;border-radius:13px;padding:10px 11px;margin-top:7px;font-family:inherit;cursor:pointer;border-left:5px solid #1d6fe8}'
      + '.hwp174-ck{width:26px;height:26px;border-radius:8px;border:2px solid #cbd5e1;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:14px;background:#fff}.hwp174-it.done .hwp174-ck{background:#16a34a;border-color:#16a34a}'
      + '.hwp174-t{flex:1;min-width:0;font-size:12.5px;color:#475569;font-weight:700;line-height:1.4}.hwp174-t b{display:block;font-size:14px;color:#0f172a}.hwp174-n{font-size:19px;font-weight:900;color:#0d2240;text-align:right;flex:none}.hwp174-n small{display:block;font-size:10.5px;color:#94a3b8;font-weight:700}'
      + '.hwp174-mf{display:inline-block;margin-top:3px;font-size:11px;font-weight:800;border-radius:6px;padding:1px 7px;background:#eff6ff;color:#1d6fe8}'
      + '.hwp174-late{margin-top:8px;background:#fff7ed;border:1px solid #fdba74;border-radius:11px;padding:7px 11px;font-size:12.5px;font-weight:800;color:#9a3412}'
      + '.hwp174-end{margin-top:9px;border-top:1px dashed #e2e8f0;padding-top:8px;font-size:12px;font-weight:700;color:#64748b}.hwp174-end div{display:flex;justify-content:space-between;margin-top:3px}.hwp174-end b{color:#0d2240}'
      + '.hwp174-rest{margin-top:10px;text-align:center;font-size:13px;font-weight:800;color:#94a3b8;padding:12px 0}';
    (document.head || document.documentElement).appendChild(css);
  } catch(e){}
})();
var HWP174 = { plan: null, done: {}, solved: {}, day: '', code: '', busy: false, at: 0 };
var HWP174_COL = ['#6b3fb8', '#2e8b57', '#d35400', '#1d6fe8', '#be185d', '#0f766e'];
function hwp174E(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function hwp174Today(){ return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
function hwp174Add(s, n){ var t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function hwp174Md(s){ var t = new Date(s + 'T00:00:00Z'); return (t.getUTCMonth() + 1) + '/' + t.getUTCDate() + ' (' + '일월화수목금토'.charAt(t.getUTCDay()) + ')'; }
function hwp174Bid(k){ var m = String(k).match(/^mf(\d+)$/); return m ? m[1] : ''; }
function hwp174Sb(){ try { if (!window.sb && window.supabase && typeof SUPA_URL !== 'undefined') window.sb = window.supabase.createClient(SUPA_URL, SUPA_KEY); return window.sb; } catch(e){ return null; } }
/* 그 칸에서 아직 남은 문제 수: 내가 ✓ 했으면 0 · 아니면 매쓰플랫에 채점 안 된 번호 수 (+ 번호 없는 필수·발전) */
function hwp174Left(d, en){
  if ((HWP174.done[d] || {})[en.k]) return 0;
  var sv = HWP174.solved[hwp174Bid(en.k)] || {}, left = 0, q = en.q || [], i;
  for (i = 0; i < q.length; i++) if (!sv[q[i]]) left++;
  return left + ((en.e && (left > 0 || !q.length)) ? en.e : 0);
}
function hwp174Behind(){ var p = HWP174.plan, t = hwp174Today(), sum = 0, d, i; for (d in p.days){ if (d >= t || (p.redoAt && d < p.redoAt)) continue; for (i = 0; i < p.days[d].length; i++) sum += hwp174Left(d, p.days[d][i]); } return sum; }
function hwp174Box(){
  var el = document.getElementById('hwp174'); if (el) return el;
  var td = document.querySelector('#screen-home .td4'); if (!td || !td.parentNode) return null;
  el = document.createElement('div'); el.id = 'hwp174'; el.className = 'hwp174'; el.style.display = 'none'; td.parentNode.insertBefore(el, td); return el;
}
function hwp174Paint(){
  var el = hwp174Box(); if (!el) return; var p = HWP174.plan;
  if (!p || !p.show || !p.days){ el.style.display = 'none'; return; }
  var t = hwp174Today(), d = HWP174.day || t, keys = [], k; for (k in p.days) keys.push(k); keys.sort();
  if (!keys.length || t > hwp174Add(keys[keys.length - 1], 3)){ el.style.display = 'none'; return; }
  var row = p.days[d] || [], tot = 0, left = 0, i, h, colOf = {};
  for (i = 0; i < (p.books || []).length; i++) colOf[p.books[i].key] = HWP174_COL[i % HWP174_COL.length];
  for (i = 0; i < row.length; i++){ tot += row[i].n; left += hwp174Left(d, row[i]); }
  var pct = tot ? Math.round((tot - left) / tot * 100) : 0;
  h = '<div class="hwp174-hd">📅 ' + (d === t ? '오늘의 과제' : '과제') + ' <small>' + hwp174Md(d) + '</small><span class="hwp174-nav"><button type="button" onclick="hwp174Go(-1)" aria-label="앞 날">◀</button>' + (d !== t ? '<button type="button" onclick="hwp174Go(0)" aria-label="오늘로" style="width:auto;border-radius:99px;padding:0 10px;font-weight:800">오늘</button>' : '') + '<button type="button" onclick="hwp174Go(1)" aria-label="다음 날">▶</button></span></div>';
  if (!row.length) h += '<div class="hwp174-rest">이 날은 과제가 없어요 🙂</div>';
  else {
    h += '<div class="hwp174-sum"><div class="hwp174-ring" style="background:conic-gradient(#16a34a ' + pct + '%,#e2e8f0 0)"><span>' + pct + '%</span></div><div><b>' + tot + '문제</b><small>' + (left === 0 ? '다 했어요! 🎉' : (tot - left) + '문제 끝 · ' + left + '문제 남음') + '</small></div></div>';
    for (i = 0; i < row.length; i++){
      var en = row[i], l = hwp174Left(d, en), mine = !!(HWP174.done[d] || {})[en.k], q = en.q || [], sv = HWP174.solved[hwp174Bid(en.k)] || {}, gr = 0, j; for (j = 0; j < q.length; j++) if (sv[q[j]]) gr++;
      h += '<button type="button" class="hwp174-it' + (l === 0 ? ' done' : '') + '" style="border-left-color:' + (colOf[en.k] || '#1d6fe8') + '" onclick="hwp174Check(\'' + d + '\',' + i + ')"><span class="hwp174-ck">' + (l === 0 ? '✓' : '') + '</span><span class="hwp174-t"><b>' + hwp174E(en.t) + '</b>' + hwp174E(en.x)
        + (gr ? '<br><span class="hwp174-mf">매쓰플랫 채점 ' + gr + ' / ' + q.length + '</span>' : '') + (mine ? '' : '') + '</span><span class="hwp174-n">' + en.n + '<small>문제</small></span></button>';
    }
  }
  var behind = hwp174Behind(); if (behind > 0) h += '<div class="hwp174-late">⏰ 지난 과제 ' + behind + '문제가 남아 있어요 — ◀ 로 돌아가서 확인해 보세요</div>';
  var ends = '', b, last; for (i = 0; i < (p.books || []).length; i++){ b = p.books[i]; last = ''; for (j = keys.length - 1; j >= 0 && !last; j--){ for (k = 0; k < p.days[keys[j]].length; k++) if (p.days[keys[j]][k].k === b.key){ last = keys[j]; break; } } if (last) ends += '<div><span>' + hwp174E(String(b.title).replace(/\s*-\s*/, ' ')) + '</span><b>' + hwp174Md(last) + '</b></div>'; }
  if (ends) h += '<div class="hwp174-end">이대로 하면 끝나는 날' + ends + '</div>';
  el.innerHTML = h; el.style.display = 'block';
}
window.hwp174Go = function(n){ var t = hwp174Today(); HWP174.day = n === 0 ? t : hwp174Add(HWP174.day || t, n); hwp174Paint(); };
/* ✓ 누르기: 그 날 그 책을 «다 했다 / 취소». 서버의 내 체크 줄을 다시 읽어 합친 뒤 쓴다 */
window.hwp174Check = function(d, i){
  var p = HWP174.plan; if (!p || !p.days[d] || !p.days[d][i]) return; var en = p.days[d][i], code = HWP174.code, sb = hwp174Sb();
  var on = !(HWP174.done[d] || {})[en.k];
  if (!on && hwp174Left(d, en) === 0 && !(HWP174.done[d] || {})[en.k]) return;   /* 매쓰플랫 채점으로 이미 ✓ 인 칸은 그대로 */
  HWP174.done[d] = HWP174.done[d] || {}; if (on) HWP174.done[d][en.k] = 1; else delete HWP174.done[d][en.k];
  hwp174Paint();
  if (!sb || !code || (typeof isTest !== 'undefined' && isTest)) return;
  sb.from('lumen_store').select('value').eq('key', 'hwplan_done_' + code).maybeSingle().then(function(r){
    var v = (r && r.data && r.data.value) || {}; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = {}; } }
    v[d] = v[d] || {}; if (on) v[d][en.k] = 1; else delete v[d][en.k];
    return sb.from('lumen_store').upsert({ key: 'hwplan_done_' + code, value: v, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  }).then(function(){}, function(){});
};
function hwp174Load(){
  var code = (typeof studentInfo !== 'undefined' && studentInfo && studentInfo.lumen_rec_code) || ''; if (!code) return;
  if (HWP174.busy || (HWP174.code === code && Date.now() - HWP174.at < 60000)){ hwp174Paint(); return; }
  var sb = hwp174Sb(); if (!sb) return; HWP174.busy = true; HWP174.code = code;
  sb.from('lumen_store').select('key,value').in('key', ['hwplan_' + code, 'hwplan_done_' + code]).then(function(r){
    var plan = null, done = {}, rows = (r && r.data) || [], i, v;
    for (i = 0; i < rows.length; i++){ v = rows[i].value; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } } if (!v) continue; if (rows[i].key === 'hwplan_' + code) plan = v; else done = v; }
    HWP174.plan = plan; HWP174.done = done || {}; HWP174.at = Date.now(); HWP174.busy = false; hwp174Paint();
    if (!plan || !plan.show) return;
    var bids = []; for (i = 0; i < (plan.books || []).length; i++){ var b = hwp174Bid(plan.books[i].key); if (b) bids.push(b); } if (!bids.length) return;
    var solved = {}, off = 0;
    (function page(){
      sb.from('mf_answer_records').select('book_id,number,result').eq('lumen_rec_code', code).in('book_id', bids).range(off, off + 999).then(function(q){
        var rs = (q && q.data) || [], j, n; for (j = 0; j < rs.length; j++){ if (rs[j].result !== 'O' && rs[j].result !== 'X') continue; n = parseInt(rs[j].number, 10); if (!n) continue; (solved[rs[j].book_id] = solved[rs[j].book_id] || {})[n] = 1; }
        if (rs.length === 1000 && off < 20000){ off += 1000; page(); } else { HWP174.solved = solved; hwp174Paint(); }
      }, function(){});
    })();
  }, function(){ HWP174.busy = false; });
}
(function(){
  try {
    var old = window.rcvHomeLoad;
    window.rcvHomeLoad = function(){ try { hwp174Load(); } catch(e){} return typeof old === 'function' ? old.apply(this, arguments) : undefined; };
  } catch(e){}
})();
