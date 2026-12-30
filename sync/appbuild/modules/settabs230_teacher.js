/* ═══ v19-230 · ⚙️ 설정 — 왼쪽 탭으로 나누기 · 자동 잠금을 설정으로 (원장 2026-12-27) ═══
 * 원장 「자동잠금은 설정으로 옮기고, 설정의 여러기능을 보기편하게 왼쪽탭을 사용해서 분류하자」
 *  · 설정 화면이 그린 칸들을 그대로 두고(입력 칸 id·단추 동작 그대로) 묶음별로 나눠 왼쪽 탭으로 보여 준다
 *    — 고르지 않은 묶음은 숨기기만 한다(지우지 않음 → 저장 단추가 다른 칸을 읽어도 안전)
 *  · «🔐 보안» 탭 = 이 기기 자동 잠금(v19-229) + 앱 비밀번호 변경·로그아웃(레벨관리에서 옮김)
 *  · 어느 묶음에도 안 맞는 칸은 «🧩 기타»에 모은다(새 칸이 생겨도 사라지지 않게)
 *  문자열 연결로만(템플릿 리터럴 금지) · 서버 쓰기 없음 */
var ST30 = { KEY: 'lumen_settings_tab', tab: '',
  cats: [
    { k: 'backup', i: '💾', t: '백업·파일',  re: /^(💾 데이터 백업|📁 다운로드 폴더|📅 월간 리포트 생성|📋 버전 메모장)/ },
    { k: 'school', i: '🏫', t: '학원 기본',  re: /^(🏫 학원 정보|👥 반\(그룹\) 관리|🏫 학교 목록 관리|📝 시험 종류 관리)/ },
    { k: 'plan',   i: '📓', t: '플래너·숙제', re: /^(📓 플래너 채점 기준|💬 플래너 선생님 코멘트|📓 숙제 체크 표시 설정|🎙️ 녹음 그리드)/ },
    { k: 'prompt', i: '✨', t: 'AI 문장',    re: /^(✨ AI 피드백 프롬프트|📊 매쓰플랫 월간 리포트 코멘트 프롬프트|🏫 학교성적 학부모 피드백 프롬프트)/ },
    { k: 'keys',   i: '🔑', t: '열쇠·연결',  re: /^(🔑 서버 열쇠|🔑 API 키|⚡ GitHub 토큰)/ },
    { k: 'sec',    i: '🔐', t: '보안',       re: /^(🖥 이 기기 자동 잠금|🔐 앱 비밀번호 변경)/ },
    { k: 'etc',    i: '🧩', t: '기타',       re: null } ] };
try { ST30.tab = localStorage.getItem(ST30.KEY) || ''; } catch (e) {}
function st30Txt(el){ return String(el.textContent || '').replace(/\s+/g, ' ').trim(); }
function st30IsSt(el){ return el.nodeType === 1 && /(^|\s)st(\s|$)/.test(el.className || ''); }
function st30Split(html){   /* 설정 화면 글 → 칸(섹션)들의 목록 [[요소…], …] */
  var d = document.createElement('div'); d.innerHTML = html; var out = [], i, j, c, kids, cur;
  for (i = 0; i < d.children.length; i++) { c = d.children[i]; kids = Array.prototype.slice.call(c.children);
    var loose = !c.id && !c.className && kids.length > 1 && !st30IsSt(kids[0]) && kids.some(st30IsSt);
    if (!loose) { out.push([c]); continue; }
    cur = null;   /* 여러 칸이 한 상자에 담긴 것은 풀어서 — 제목(.st)이 나오면 거기서부터 상자 끝까지가 한 칸 */
    for (j = 0; j < kids.length; j++) {
      if (st30IsSt(kids[j])) { cur = [kids[j]]; out.push(cur); }
      else if (cur) cur.push(kids[j]);
      else out.push([kids[j]]);
    }
  }
  return out;
}
function st30Cat(text){ for (var i = 0; i < ST30.cats.length - 1; i++) if (ST30.cats[i].re.test(text)) return ST30.cats[i].k; return 'etc'; }
function st30Rank(k, text){   /* 그 묶음의 이름 목록에서 몇 번째인가 */
  var c = ST30.cats.filter(function(x){ return x.k === k; })[0]; if (!c || !c.re) return 99;
  var names = c.re.source.replace(/^\^\(|\)$/g, '').split('|').map(function(x){ return x.replace(/\\/g, ''); });
  for (var i = 0; i < names.length; i++) if (text.indexOf(names[i]) === 0) return i; return 99;
}
function st30PwCard(levelHtml){   /* 레벨관리 화면 글에서 «앱 비밀번호 변경» 칸 찾기 → {card, rest} */
  var mark = '🔐 앱 비밀번호 변경', i = levelHtml.indexOf(mark); if (i < 0) return null;
  var j = levelHtml.lastIndexOf('<div style="background:white;border-radius:14px', i); if (j < 0) return null;
  var d = document.createElement('div'); d.innerHTML = levelHtml.slice(j); var el = d.firstElementChild; if (!el) return null;
  var card = el.outerHTML, k = levelHtml.indexOf(card, j);
  if (k !== j) return null;   /* 브라우저가 다시 쓴 글이 원문과 다르면 손대지 않는다 */
  return { card: card, rest: levelHtml.slice(0, j) + levelHtml.slice(j + card.length) };
}
function st30Tab(k){
  ST30.tab = k; try { localStorage.setItem(ST30.KEY, k); } catch (e) {}
  var ps = document.querySelectorAll('[data-st30-pane]'), bs = document.querySelectorAll('[data-st30-tab]'), i;
  for (i = 0; i < ps.length; i++) ps[i].style.display = ps[i].getAttribute('data-st30-pane') === k ? '' : 'none';
  for (i = 0; i < bs.length; i++) { var on = bs[i].getAttribute('data-st30-tab') === k; bs[i].className = 'st30-tab' + (on ? ' on' : ''); bs[i].setAttribute('aria-selected', on ? 'true' : 'false'); }
}
/* 레벨관리: 자동 잠금 칸(v19-229)과 비밀번호 칸을 빼고 «설정으로 옮겼다»는 한 줄만 남긴다 */
rLevelMgr = function(){
  var h = lk7BaseLevelMgr.apply(this, arguments); if (typeof h !== 'string') return h;
  var p = st30PwCard(h); if (!p) return h;
  return p.rest + '<div style="background:#f8fafc;border-radius:14px;border:1.5px dashed #cbd5e1;padding:14px 16px;margin-bottom:12px;font-size:12px;color:#475569;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:200px">🔐 <b>비밀번호 변경 · 자동 잠금 · 로그아웃</b>은 <b>⚙️ 설정 → 🔐 보안</b>으로 옮겼습니다.</span><button onclick="st30Tab(\'sec\');go(\'settings\')" style="padding:8px 14px;background:#0d2240;color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit">설정 열기</button></div>';
};
var st30BaseSettings = rSettings;
function st30Model(h){   /* 설정 화면 글 → { cats:[보이는 묶음], by:{묶음:글}, n:{묶음:칸 수}, cur:열린 묶음 } */
  var secs = st30Split(h), by = {}, n = {}, i, k, pw = null, list = {};
  try { pw = st30PwCard(String(lk7BaseLevelMgr())); } catch (e) {}
  var extra = document.createElement('div'); extra.innerHTML = lk7Card() + (pw ? pw.card : '');
  for (i = 0; i < extra.children.length; i++) secs.push([extra.children[i]]);
  if (!secs.length) return null;
  /* 묶음 안에서는 탭에 적은 순서대로(학원 정보 → 반 → 학교 → 시험 종류 …) */
  for (i = 0; i < secs.length; i++) { var tx = st30Txt(secs[i][0]); k = st30Cat(tx);
    (list[k] = list[k] || []).push({ r: st30Rank(k, tx), i: i, h: '<div class="st30-sec">' + secs[i].map(function(e){ return e.outerHTML; }).join('') + '</div>' }); }
  for (k in list) { list[k].sort(function(a, b){ return a.r - b.r || a.i - b.i; }); by[k] = list[k].map(function(x){ return x.h; }).join(''); n[k] = list[k].length; }
  var cats = ST30.cats.filter(function(c){ return by[c.k]; });
  return { cats: cats, by: by, n: n, cur: by[ST30.tab] ? ST30.tab : cats[0].k };
}
function st30Tabs(M){
  var o = '';
  M.cats.forEach(function(c){ o += '<button type="button" role="tab" class="st30-tab' + (c.k === M.cur ? ' on' : '') + '" aria-selected="' + (c.k === M.cur) + '" data-st30-tab="' + c.k + '" onclick="st30Tab(\'' + c.k + '\')"><span>' + c.i + '</span><span>' + c.t + '</span><span class="c">' + M.n[c.k] + '</span></button>'; });
  return o;
}
function st30LeftOn(){ try { return typeof perViewLeftNav === 'function' && typeof l3LeftHead === 'function' && isDesktop(); } catch (e) { return false; } }
function st30Left(){   /* 컴퓨터 화면: 탭을 왼쪽 남색 칸(화면 이름 아래)에 둔다 — 원장 「왼쪽 파란색 빈공간 탭에 넣어라」 */
  var M = st30Model(String(st30BaseSettings()));
  var h = '<style>.st30-left{display:flex;flex-direction:column;gap:6px;margin:4px 10px 12px}'
    + '.st30-left .st30-tab{display:flex;align-items:center;gap:9px;width:100%;padding:11px 12px;background:rgba(255,255,255,.06);color:#e8eef6;border:1.5px solid rgba(255,255,255,.14);border-radius:12px;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit;text-align:left}'
    + '.st30-left .st30-tab:hover{background:rgba(255,255,255,.12)}.st30-left .st30-tab .c{margin-left:auto;font-size:11.5px;font-weight:700;color:rgba(232,238,246,.6)}'
    + '.st30-left .st30-tab.on{background:#1d6fe8;border-color:#1d6fe8;color:#fff}.st30-left .st30-tab.on .c{color:rgba(255,255,255,.85)}'
    + '.st30-left .st30-tab:focus-visible{outline:3px solid #fdc108;outline-offset:2px}</style>';
  h += l3LeftHead('settings');
  if (M) h += '<div class="l3-sec">설정 묶음</div><div class="st30-left" role="tablist" aria-label="설정 묶음">' + st30Tabs(M) + '</div>';
  return h + (typeof l3CommonFold === 'function' ? l3CommonFold() : '');
}
if (typeof perViewLeftNav === 'function'){
  perViewLeftNav = (function(o){ return function(v){
    if (v === 'settings' && st30LeftOn()) { try { return st30Left(); } catch (e) {} }
    return o.apply(this, arguments);
  }; })(perViewLeftNav);
}
rSettings = function(){
  var h = st30BaseSettings.apply(this, arguments); if (typeof h !== 'string') return h;
  try {
    var M = st30Model(h); if (!M) return h;
    var left = st30LeftOn();
    var o = '<style>.st30{display:flex;gap:16px;align-items:flex-start}.st30-nav{flex:0 0 168px;position:sticky;top:8px;display:flex;flex-direction:column;gap:6px}'
      + '.st30-nav .st30-tab{display:flex;align-items:center;gap:8px;width:100%;padding:11px 12px;background:#fff;color:#334155;border:1.5px solid #e2e8f0;border-radius:12px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;text-align:left}'
      + '.st30-nav .st30-tab .c{margin-left:auto;font-size:11px;font-weight:700;color:#94a3b8}.st30-nav .st30-tab.on{background:#0d2240;color:#fff;border-color:#0d2240}.st30-nav .st30-tab.on .c{color:#cbd5e1}'
      + '.st30-body{flex:1;min-width:0}.st30-sec{margin-bottom:18px}.st30-h{font-size:15px;font-weight:900;color:#0d2240;margin:2px 0 12px}'
      + '@media(max-width:760px){.st30{display:block}.st30-nav{position:static;flex-direction:row;overflow-x:auto;margin-bottom:12px;padding-bottom:4px}.st30-nav .st30-tab{width:auto;white-space:nowrap;flex:0 0 auto}.st30-nav .st30-tab .c{margin-left:4px}}</style>';
    o += '<div class="st30">' + (left ? '' : '<div class="st30-nav" role="tablist" aria-label="설정 묶음">' + st30Tabs(M) + '</div>') + '<div class="st30-body">';
    M.cats.forEach(function(c){ o += '<div data-st30-pane="' + c.k + '"' + (c.k === M.cur ? '' : ' style="display:none"') + '><div class="st30-h">' + c.i + ' ' + c.t + '</div>' + M.by[c.k] + '</div>'; });
    return o + '</div></div>';
  } catch (e) { return h; }   /* 나누다 문제가 생기면 예전 화면 그대로 */
};
