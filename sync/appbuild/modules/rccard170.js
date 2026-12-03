/* v2-170: 🚑 리커버리 카드에 «왜 불렸는지» — 학원앱 v19-209 의 rc_calls_pub 새 칸(why · hw · test)을 읽는다
 * (원장 2026-12-03 «학생앱도 v2-170으로 만들어» · 시안 docs/mockup_student_rccard.html)
 *  why 't' = 주간테스트 · 'h' = 숙제 · 'th' = 둘 다 · 없으면(옛 발행) 지금 카드 그대로.
 *  숙제 근거 hw = [{d:날짜, t:종합%, s:'T'|'S'|'N'}] 오래된 것부터 → 작은 칸 3개(✗ = 안 낸 날 · 60 미만은 테두리).
 *  숙제만이면 아이콘 📚 · 제목 «숙제 리커버리». 보충일 이틀 뒤 숨김은 그대로. */
function rcv170Md(iso){ var d = new Date(String(iso) + 'T00:00:00'); if (isNaN(d)) return ''; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ['일','월','화','수','목','금','토'][d.getDay()]; }
function rcv170Esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
rcvHomeLoad = async function(){
  var el = document.getElementById('h3-rcv'); if (!el) return;
  el.style.display = 'none';
  if (isTest || !studentInfo) return;
  var myCode = String(studentInfo.lumen_rec_code || ''); if (!myCode) return;
  try {
    if (!sb) return;
    var r = await sb.from('lumen_store').select('value').eq('key', 'rc_calls_pub').single();
    var v = r && r.data && r.data.value; if (typeof v === 'string') { try { v = JSON.parse(v); } catch(e){ v = null; } }
    if (!v || !v.items || !v.date) return;
    var me = v.items[myCode]; if (!me) return;
    var d = new Date(v.date); if (isNaN(d)) return;
    if (Date.now() > d.getTime() + 2 * 86400000) return;
    var yo = ['일','월','화','수','목','금','토'][d.getDay()];
    var day = (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + yo + ')' + (me.slot ? ' ' + me.slot : '');
    var why = String(me.why || ''), T = why.indexOf('t') >= 0, H = why.indexOf('h') >= 0;
    var ic = el.querySelector('.ic'), tt = document.getElementById('h3-rcv-tt'), dd = document.getElementById('h3-rcv-dd');
    var old = document.getElementById('h3-rcv-x'); if (old) old.parentNode.removeChild(old);
    if (ic) ic.textContent = (H && !T) ? '📚' : '🔥';
    tt.textContent = (ic ? '' : (H && !T ? '📚 ' : '🔥 ')) + day + (H && !T ? ' 숙제 리커버리' : ' 리커버리 수업');
    var units = (me.units && me.units.length) ? me.units.join(' · ') : '';
    if (!why) {   /* 옛 발행 — 지금 문구 그대로 */
      dd.textContent = units ? ('함께 다질 부분: ' + units) : '선생님이 꼭 챙기고 싶은 부분이 있어 불렀어요. 꼭 와주세요!';
      el.style.display = 'flex'; return;
    }
    var hw = Array.isArray(me.hw) ? me.hw : [], bad = hw.filter(function(x){ return (Number(x.t) || 0) < 60; }).length;
    var x = '<span class="rcv170-tags">';
    if (T) x += '<span class="rcv170-tag">📝 주간테스트' + (me.test && me.test.score != null ? ' ' + rcv170Esc(me.test.score) + '점' : '') + '</span>';
    if (H) x += '<span class="rcv170-tag">📚 숙제 ' + (hw.length ? hw.length + '번 중 ' + bad + '번' + (T ? '' : ' 덜 끝남') : '미흡') + '</span>';
    x += '</span>';
    if (H && hw.length) {
      x += '<span class="rcv170-hw">' + hw.map(function(h){
        var n = h.s === 'N' ? '✗' : String(Number(h.t) || 0);
        return '<span class="rcv170-d' + ((Number(h.t) || 0) < 60 ? ' bad' : '') + '">' + rcv170Esc(rcv170Md(h.d)) + '<b>' + n + '</b></span>';
      }).join('') + '</span>';
    }
    var box = document.createElement('span'); box.id = 'h3-rcv-x'; box.innerHTML = x;
    tt.parentNode.insertBefore(box, dd);
    if (H && T) dd.textContent = '밀린 숙제부터 마무리하고' + (units ? ', ' + units + ' 부분을 다시 풀어요.' : ', 시험에서 틀린 문제를 다시 풀어요.');
    else if (H) dd.textContent = '밀린 채점·오답 정리를 학원에서 같이 끝내요. 다음 숙제는 혼자 끝까지!';
    else dd.textContent = units ? ('함께 다질 부분: ' + units) : '선생님이 꼭 챙기고 싶은 부분이 있어 불렀어요. 꼭 와주세요!';
    el.style.display = 'flex';
  } catch(e){}
};
