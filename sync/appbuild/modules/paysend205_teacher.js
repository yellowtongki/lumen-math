/* ═══════════════════════════════════════════════════════════════════
 * v19-205: 💳 결제선생 자료 가져오기 — 반자동 (원장 2026-12-01 «1번 · 결제선생이 API 를 주기 전까지 임시»)
 *  결제선생이 10월 말 내부 주소를 바꾸고 로그인에 휴대폰 보안문자를 넣어 새벽 자동 수집이 멈췄다(워크플로 payssam-collect 끔).
 *  이제: 수강료 화면 «💳 결제선생 자료 가져오기» → 창 → «① 결제선생 열기»(새 창) → 원장님 로그인(보안문자) →
 *        결제선생 «결제 내역»에서 즐겨찾기 «💳 루멘 수납 보내기»(docs/payssam_send.html · 변환 sync/payssam_v4.js) →
 *        그 탭이 이 창으로 postMessage(자료만, 열쇠 없음) → 여기서 pay_payments · pay_bills · pay_monthly · pay_students 저장 → 화면 새로고침.
 *  다른 곳에서 결제선생을 열었으면 즐겨찾기가 자료를 복사해 두니 «붙여넣기» 칸에 붙여 넣는다.
 *  받는 곳은 https://manager.payssam.kr 에서 온 «lumen-payssam-v4» 쪽지만. 미납은 «등록 청구서 × 달» 추정(파일 머리 설명 참고).
 *  ※ 문자열 연결로만.
 * ═══════════════════════════════════════════════════════════════════ */
var PS5 = { win: null, open: false, msg: '' };
var PS5_SEND_URL = 'https://yellowtongki.github.io/lumen-math/docs/payssam_send.html';
function ps5Esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
async function ps5Save(msg){
  if (!msg || msg.type !== 'lumen-payssam-v4' || !msg.payload) throw new Error('결제선생 자료 모양이 아니에요');
  var p = msg.payload, keys = ['pay_payments', 'pay_bills', 'pay_monthly', 'pay_students'];
  keys.forEach(function(k){ if (!p[k] || typeof p[k] !== 'object') throw new Error(k + ' 가 없어요'); });
  if (!Array.isArray(p.pay_payments.items) || !p.pay_monthly.byMonth) throw new Error('자료가 비었어요');
  for (var i = 0; i < keys.length; i++){ var ok = await supaSetItem(keys[i], p[keys[i]]); if (ok === false) throw new Error('서버에 저장하지 못했어요 (' + keys[i] + ')'); }
  var mm = p.pay_monthly.byMonth, ms = Object.keys(mm).sort(), last = ms[ms.length - 1];
  PS5.msg = '✅ 반영했어요 — 결제 ' + p.pay_payments.items.length + '줄 · ' + ms.join(', ') + (last ? (' · ' + last + ' 결제 ' + mm[last].paid.count + '건 ' + Number(mm[last].paid.amount).toLocaleString() + '원') : '');
  try { plToast(PS5.msg); } catch(e){}
  try { payReload(); } catch(e){}
  try { render(); } catch(e){}
}
window.addEventListener('message', function(e){
  if (e.origin !== 'https://manager.payssam.kr') return;
  var d = e.data; if (!d || d.type !== 'lumen-payssam-v4') return;
  ps5Save(d).catch(function(err){ PS5.msg = '⚠ ' + (err && err.message || err); try { render(); } catch(x){} });
});
window.ps5Open = function(){ PS5.open = true; PS5.msg = ''; render(); };
window.ps5Close = function(){ PS5.open = false; render(); };
window.ps5Launch = function(){ PS5.win = window.open('https://manager.payssam.kr/payments', 'payssam'); PS5.msg = '⏳ 결제선생 창에서 로그인 → «결제 내역»에서 즐겨찾기 «💳 루멘 수납 보내기»를 누르세요'; render(); };
window.ps5Paste = function(){
  var ta = document.getElementById('ps5-paste'), v = ta ? ta.value.trim() : ''; if (!v) return;
  var o; try { o = JSON.parse(v); } catch(e){ PS5.msg = '⚠ 붙여 넣은 글을 읽지 못했어요 — 즐겨찾기에서 «복사됐어요»가 뜬 뒤 붙여 넣어 주세요'; render(); return; }
  ps5Save(o).catch(function(err){ PS5.msg = '⚠ ' + (err && err.message || err); render(); });
};
function ps5Modal(){
  var upd = (typeof PAY !== 'undefined' && PAY.monthly && PAY.monthly.updated) ? String(PAY.monthly.updated) : '';
  var h = '<div id="ps5-ov" onclick="if(event.target===this)ps5Close()" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:30px 12px;overflow:auto">'
    + '<div style="background:#fff;border-radius:18px;max-width:560px;width:100%;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.25);line-height:1.7;font-size:14px">'
    + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b style="font-size:18px">💳 결제선생 자료 가져오기</b><button type="button" onclick="ps5Close()" style="margin-left:auto;border:0;background:transparent;font-size:18px;cursor:pointer">✕</button></div>'
    + '<div style="font-size:12px;color:#64748b;margin-bottom:10px">결제선생이 휴대폰 보안문자를 쓰게 되어 새벽 자동 수집 대신 <b>원장님이 로그인한 화면</b>에서 가져와요 (결제선생 공식 연동이 나오기 전까지 임시).' + (upd ? (' · 마지막 반영 ' + ps5Esc(upd.slice(0, 16).replace('T', ' '))) : '') + '</div>'
    + '<ol style="margin:0 0 10px;padding-left:20px">'
    + '<li><button type="button" id="ps5-launch" onclick="ps5Launch()" style="border:0;border-radius:10px;padding:7px 12px;font-weight:900;background:#f59e0b;color:#1f2937;cursor:pointer;font-family:inherit">① 결제선생 열기</button> — 새 창에서 <b>로그인</b>(휴대폰 보안문자)</li>'
    + '<li>결제선생 <b>«결제 내역»</b> 화면에서 즐겨찾기 <b>«💳 루멘 수납 보내기»</b>를 누르고, 안내가 나오면 <b>날짜를 한 번 바꾸기</b></li>'
    + '<li>«✅ 학원앱으로 보냈어요»가 뜨면 끝 — 이 화면이 저절로 새로 고쳐져요</li></ol>'
    + '<div style="font-size:12px;color:#64748b">즐겨찾기가 아직 없으면 → <a href="' + PS5_SEND_URL + '" target="_blank" rel="noopener">설치 페이지</a>에서 초록 단추를 즐겨찾기 막대로 끌어 놓기 (한 번만)</div>'
    + (PS5.msg ? '<div id="ps5-msg" style="margin-top:10px;font-weight:800;color:' + (/^✅/.test(PS5.msg) ? '#15803d' : (/^⚠/.test(PS5.msg) ? '#b91c1c' : '#b45309')) + '">' + ps5Esc(PS5.msg) + '</div>' : '')
    + '<details style="margin-top:12px"><summary style="cursor:pointer;font-size:12.5px;color:#475569;font-weight:800">결제선생을 다른 곳에서 열었을 때 · 붙여넣기</summary>'
    + '<textarea id="ps5-paste" placeholder="즐겨찾기가 «📋 복사됐어요»라고 하면 여기에 붙여 넣기" style="width:100%;min-height:70px;margin-top:6px;border:1.5px solid #e2e8f0;border-radius:10px;padding:8px;font-family:inherit;font-size:12px"></textarea>'
    + '<button type="button" onclick="ps5Paste()" style="margin-top:6px;border:0;border-radius:10px;padding:7px 12px;font-weight:900;background:#0d2240;color:#fff;cursor:pointer;font-family:inherit">붙여 넣은 자료 반영</button></details>'
    + '</div></div>';
  return h;
}
if (typeof tuLeft === 'function') tuLeft = (function(o){ return function(){
  var h = o.apply(this, arguments);
  try { h = h.replace('<button type="button" class="tu-go" id="tu-reload"', '<button type="button" class="tu-go" id="tu-ps5" onclick="ps5Open()"><span>💳 결제선생 자료 가져오기</span><span>›</span></button><button type="button" class="tu-go" id="tu-reload"'); } catch(e){}
  return h; }; })(tuLeft);
/* 창은 어느 화면 위에서든 render 끝에 붙인다 */
if (typeof render === 'function') render = (function(o){ return function(){
  var r = o.apply(this, arguments);
  try { var po = document.getElementById('pay-open-payssam'); if (po && !document.getElementById('pay-ps5')) po.insertAdjacentHTML('afterend', ' <button type="button" id="pay-ps5" onclick="ps5Open()" style="border:0;padding:7px 13px;border-radius:9px;background:#16a34a;color:#fff;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit">💳 결제선생 자료 가져오기</button>'); } catch(e){}
  try { var ex = document.getElementById('ps5-wrap'); if (PS5.open) { if (!ex) { ex = document.createElement('div'); ex.id = 'ps5-wrap'; document.body.appendChild(ex); } ex.innerHTML = ps5Modal(); } else if (ex) ex.remove(); } catch(e){}
  return r; }; })(render);
