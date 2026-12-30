/* ═══ v19-229 · 🔐 자동 잠금 손보기 (원장 2026-12-26) ═══
 * 원장 「맥미니로 연동해서 작업해야하는데 자꾸 잠겨서 불편하다」
 *  ① «이 기기는 자동 잠금 끄기» — 기기마다 따로 정한다(브라우저에만 저장 · 서버로 안 감). 켠 기기는 한 번 로그인하면
 *     30분이 지나도 · 새로고침해도 · 새 탭으로 열어도 비밀번호를 다시 묻지 않는다. «로그아웃»을 누르면 다시 묻는다.
 *  ② 쓰는 동안은 유지 — 예전엔 로그인한 지 30분이 지나면 계속 쓰고 있었어도 새로고침(새 판 받기) 때 다시 물었다.
 *     이제 마우스·키보드·터치가 있을 때마다 만료 시각을 뒤로 민다(30분 «가만히 둔 때»만 잠김 — 다른 기기는 그대로).
 *  문자열 연결로만(템플릿 리터럴 금지) · 서버 쓰기 없음 */
var LK7 = { KEY: 'lumen_nolock_device', KEEP: 'lumen_login_keep', last: 0 };
function lk7NoLock(){ try { return localStorage.getItem(LK7.KEY) === '1'; } catch (e) { return false; } }
function lk7Kept(){ try { return localStorage.getItem(LK7.KEEP) === '1'; } catch (e) { return false; } }
var lk7BaseIsLoggedIn = isLoggedIn, lk7BaseSet = setLoginSession, lk7BaseReset = resetActivityTimer, lk7BaseLogout = logout;
isLoggedIn = function(){
  if (lk7NoLock() && lk7Kept()) return true;
  return lk7BaseIsLoggedIn();
};
setLoginSession = function(){
  lk7BaseSet();
  if (lk7NoLock()) { try { localStorage.setItem(LK7.KEEP, '1'); } catch (e) {} }
};
resetActivityTimer = function(){
  if (lk7NoLock()) { if (_loginActivityTimer) { clearTimeout(_loginActivityTimer); _loginActivityTimer = null; } return; }
  var now = Date.now();
  if (now - LK7.last > 20000) {   /* 마우스가 움직일 때마다 쓰지 않게 20초에 한 번만 */
    LK7.last = now;
    try { if (sessionStorage.getItem(LOGIN_SESSION_KEY)) sessionStorage.setItem(LOGIN_SESSION_KEY, JSON.stringify({ expires: now + LOGIN_TIMEOUT_MS })); } catch (e) {}
  }
  lk7BaseReset();
};
logout = function(){
  try { localStorage.removeItem(LK7.KEEP); } catch (e) {}
  lk7BaseLogout();
};
function lk7Set(on){
  try {
    if (on) { localStorage.setItem(LK7.KEY, '1'); if (lk7BaseIsLoggedIn() || lk7Kept()) localStorage.setItem(LK7.KEEP, '1'); }
    else { localStorage.removeItem(LK7.KEY); localStorage.removeItem(LK7.KEEP); LK7.last = 0; lk7BaseSet(); }
  } catch (e) {}
  resetActivityTimer();
  var el = document.getElementById('lk7-card'); if (el) el.outerHTML = lk7Card();
}
function lk7Card(){
  var on = lk7NoLock();
  var h = '<div id="lk7-card" style="background:white;border-radius:14px;border:1.5px solid ' + (on ? '#99f6e4' : '#e2e8f0') + ';padding:18px;margin-bottom:12px">';
  h += '<div style="font-size:13px;font-weight:800;color:#0d2240;margin-bottom:6px">🖥 이 기기 자동 잠금</div>';
  h += '<div style="font-size:12px;color:#475569;line-height:1.6;margin-bottom:10px">' + (on
    ? '<b style="color:#0f766e">꺼짐</b> — 이 기기에서는 시간이 지나도 · 새로고침해도 비밀번호를 다시 묻지 않습니다. 원장님만 쓰는 컴퓨터에서만 켜 두세요.'
    : '<b>켜짐</b> — 30분 동안 손대지 않으면 잠깁니다(쓰는 동안에는 잠기지 않습니다).') + '</div>';
  h += '<button onclick="lk7Set(' + (on ? 'false' : 'true') + ')" style="width:100%;padding:11px;background:' + (on ? 'white' : '#0f766e') + ';color:' + (on ? '#0f766e' : 'white') + ';border:1.5px solid #0f766e;border-radius:10px;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit">' + (on ? '🔒 다시 30분 뒤 잠기게 하기' : '🔓 이 기기는 자동 잠금 끄기') + '</button>';
  h += '<div style="font-size:11px;color:#94a3b8;margin-top:8px;line-height:1.5">이 설정은 이 브라우저에만 저장됩니다. 다른 컴퓨터·태블릿·폰은 바뀌지 않습니다. «로그아웃»을 누르면 이 기기도 다시 비밀번호를 묻습니다.</div>';
  return h + '</div>';
}
var lk7BaseLevelMgr = rLevelMgr;
rLevelMgr = function(){
  var h = lk7BaseLevelMgr.apply(this, arguments), mark = '🔐 앱 비밀번호 변경';
  if (typeof h !== 'string') return h;
  var i = h.indexOf(mark), j = i < 0 ? -1 : h.lastIndexOf('<div style="background:white;border-radius:14px', i);
  return j < 0 ? h + lk7Card() : h.slice(0, j) + lk7Card() + h.slice(j);
};
