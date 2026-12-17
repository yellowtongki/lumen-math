/* ═════════════════════════════════════════════════════════════════
 * v19-218: 🙈 «지금 정답 보기» 스위치 + 학생별 «정답 보기 누른 횟수»
 *   (원장 2026-12-17 「초등부 디딤돌의 경우 정답이 바로 보이나? 아이들이 답만 보고 고치는 것 같다」 → 1·3번)
 *   짝: 학생앱 v2-176 (초등부는 1차에 틀린 문항의 「지금 정답 보기」 단추가 없다)
 *
 *  ① 🎛 학생앱 기능 켜고 끄기 에 «지금 정답 보기» 한 줄 — 설정을 저장한 적이 없으면 초등 학년은 꺼진 채로 보인다
 *     (학생앱도 설정이 없으면 «초등 끔 · 중고등 켬»으로 본다 → 두 앱이 같은 그림)
 *  ② 숙제체크 › 📗 교재 채점 맨 위에 «🙈 최근 7일 정답 보기» 표
 *     학생마다 1차에 틀린 문항 · 그중 정답을 먼저 본 문항(seen) · 틀린 뒤 1분 안에 본 문항
 *     근거: hw_scores_<코드>.items 의 r='X' · at · seen (학생앱이 「정답 보기」·「여기까지」·「정답과 해설 보기」 때 남김)
 * ═════════════════════════════════════════════════════════════════ */
if (typeof SF_LIST !== 'undefined' && Array.isArray(SF_LIST) && !SF_LIST.some(function(f){ return f.k === 'seeans'; })){
  SF_LIST.push({ k:'seeans', ic:'🙈', n:'지금 정답 보기 (1차에 틀린 문항)',
    d:'1차에 틀린 문항의 「지금 정답 보기」와 다시 도전 중 「정답 보기 · 여기까지」 단추. 끈 학년은 다시 도전에서 맞히거나 기회를 다 써야(3차까지) 정답이 열립니다. 저장한 적이 없으면 초등부는 꺼져 있습니다.' });
}
if (typeof sfaOf === 'function'){
  sfaOf = (function(o){ return function(k){
    if (k === 'seeans' && !(SFA.cfg && SFA.cfg.seeans)){
      if (!SFA.cfg) SFA.cfg = {};
      var off = []; try { off = sfaGrades().filter(function(g){ return g.charAt(0) === '초'; }); } catch(e){}
      ['초1','초2','초3','초4','초5','초6'].forEach(function(g){ if (off.indexOf(g) < 0) off.push(g); });
      SFA.cfg.seeans = { on:true, off:off };
    }
    return o.apply(this, arguments);
  }; })(sfaOf);
}

function hwb218Seen(){
  var since = hwbSinceIso(HWB_SELF_DAYS), gone = {}, byCode = {};
  try { gone = hwbGoneCodes() || {}; } catch(e){}
  (students || []).forEach(function(s){ if (s && s.lumen_rec_code && !s.withdrawn) byCode[String(s.lumen_rec_code)] = s; });
  var out = [];
  Object.keys(HWB.scores || {}).forEach(function(code){
    if (gone[code]) return;
    var items = HWB.scores[code] || {}, x = 0, seen = 0, fast = 0;
    Object.keys(items).forEach(function(k){
      var it = items[k]; if (!it || it.r !== 'X' || String(it.at || '') < since) return;
      x++;
      if (it.seen){
        seen++;
        var d = Date.parse(it.seen) - Date.parse(it.at || '');
        if (isFinite(d) && d < 60000) fast++;
      }
    });
    if (!x) return;
    var st = byCode[code];
    out.push({ code:code, name: st ? st.name : ('코드 ' + code), grade: (st && st.grade) || '', x:x, seen:seen, fast:fast });
  });
  out.sort(function(a, b){ return (b.seen - a.seen) || (b.x - a.x); });
  return out;
}
function hwb218Box(){
  var rows = hwb218Seen();
  if (!rows.length) return '';
  var open = !!HWB.seenOpen, tx = 0, ts = 0;
  rows.forEach(function(r){ tx += r.x; ts += r.seen; });
  var h = '<div style="background:#fff;border:1px solid #e8eef8;border-radius:14px;margin-bottom:14px;overflow:hidden">';
  h += '<div onclick="HWB.seenOpen=!HWB.seenOpen;render()" style="display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;background:#fbfcfe;flex-wrap:wrap">'
    + '<span style="font-size:13px;font-weight:900;color:#0d2240">🙈 최근 ' + HWB_SELF_DAYS + '일 정답 보기</span>'
    + '<span style="font-size:11.5px;font-weight:800;color:#64748b">1차에 틀린 ' + hwbNum(tx) + '문항 가운데 <b style="color:#b45309">' + hwbNum(ts) + '문항(' + (tx ? Math.round(ts * 100 / tx) : 0) + '%)</b>은 정답을 먼저 봤어요</span>'
    + '<span style="flex:1"></span><span style="font-size:11px;color:#cbd5e1">' + (open ? '▲' : '▼') + '</span></div>';
  if (open){
    h += '<div style="padding:4px 14px 12px">';
    h += '<div style="font-size:10.5px;font-weight:700;color:#94a3b8;margin:4px 0 8px;line-height:1.6">«정답 보기»는 1차에 틀린 뒤 다시 풀지 않고 정답을 연 문항입니다(「지금 정답 보기」·「여기까지」·「정답과 해설 보기」). «1분 안»은 틀리자마자 본 것 — 다시 풀어 보지 않았을 가능성이 큽니다. 학년별로 단추를 없애려면 「🎛 학생앱 기능 켜고 끄기 › 🙈 지금 정답 보기」.</div>';
    h += '<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="color:#64748b;font-size:10.5px;text-align:left">'
      + '<th style="padding:5px 6px">학생</th><th style="padding:5px 6px">학년</th><th style="padding:5px 6px;text-align:right">틀림</th><th style="padding:5px 6px;text-align:right">정답 보기</th><th style="padding:5px 6px;text-align:right">1분 안</th><th style="padding:5px 6px;width:30%"></th></tr>';
    rows.forEach(function(r){
      var pc = Math.round(r.seen * 100 / r.x), col = pc >= 50 ? '#dc2626' : (pc >= 25 ? '#d97706' : '#16a34a');
      h += '<tr style="border-top:1px solid #f1f5f9">'
        + '<td style="padding:6px;font-weight:900;color:#0d2240">' + esc2(r.name) + '</td>'
        + '<td style="padding:6px;color:#64748b;font-weight:700">' + esc2(r.grade) + '</td>'
        + '<td style="padding:6px;text-align:right;font-weight:800">' + r.x + '</td>'
        + '<td style="padding:6px;text-align:right;font-weight:900;color:' + col + '">' + r.seen + ' <span style="font-size:10.5px">(' + pc + '%)</span></td>'
        + '<td style="padding:6px;text-align:right;font-weight:800;color:#64748b">' + r.fast + '</td>'
        + '<td style="padding:6px"><div style="height:7px;background:#f1f5f9;border-radius:9px;overflow:hidden"><div style="height:100%;width:' + pc + '%;background:' + col + '"></div></div></td></tr>';
    });
    h += '</table></div>';
  }
  return h + '</div>';
}
if (typeof rHwBook === 'function'){
  rHwBook = (function(o){ return function(){
    var h = o.apply(this, arguments);
    if (!HWB.loaded) return h;
    var mark = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">';
    var i = h.indexOf(mark);
    var box = ''; try { box = hwb218Box(); } catch(e){ console.warn('정답 보기 표', e); }
    return i < 0 ? h + box : h.slice(0, i) + box + h.slice(i);
  }; })(rHwBook);
}
