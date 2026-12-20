/* ═══════════════════════════════════════════════════════════════
 * v19-221: 📱 핸드폰·아이패드 「저장 공간이 가득 찼습니다」 (원장 2026-12-20 «핸드폰에서 학원앱 확인하는데 동기화가 안된다»)
 *   실측: 앱이 켜질 때 서버에서 약 15MB 를 받고, 그중 약 2.5MB 를 기기 저장소에 쓴다
 *   (등록부 슬림본 0.4~0.6MB + 아하 점수 · 해설 목록 · 플래너 스캔 · 모의고사 · 리커버리 · 수납 · 할 일 · 주간 계획 …).
 *   PC 크롬은 넉넉하지만 아이폰 사파리는 한도가 작아 매번 넘친다 → 빨간 경고가 뜨고 자료가 «메모리 보관»으로 돈다.
 *   [고침 — 핸드폰·아이패드에서만]
 *   ① 서버에서 받은 20KB 넘는 칸은 기기에 쓰지 않고 메모리로만 쓴다(그 칸을 고쳐도 서버로는 그대로 올라간다)
 *      → 받은 칸 이름을 작은 목록(mob221_keys)에 적어 두고, 다음에 켤 때 그 칸의 기기 사본을 비운다.
 *   ② 등록부는 «작은 슬림본»(플래너 사진 14일 · AI 분석 5일)만 기기에.
 *   ③ 빨간 경고는 «정말 저장이 안 될 때»만, 그것도 하루 한 번만. 문구도 바르게(자료는 서버에 계속 올라간다).
 *   PC 는 하나도 바뀌지 않는다.
 * ═══════════════════════════════════════════════════════════════ */
(function(){
  var ua = (navigator.userAgent || '');
  var MOB = /iPhone|iPad|iPod|Android/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  window.__mob221 = { mobile: MOB };
  if (!MOB) return;
  var BIG = 20000, LKEY = 'mob221_keys';
  var big = {};
  try { (JSON.parse(_origGetItem(LKEY) || '[]') || []).forEach(function(k){ big[k] = 1; }); } catch(e){}
  function saveList(){ try { _origSetItem(LKEY, JSON.stringify(Object.keys(big))); } catch(e){} }

  /* ① 받은 큰 칸 = 메모리 전용 (고치면 scheduleSync 로 서버에 그대로 올라간다 — _lsHookSet 의 메모리 전용 길) */
  var baseMem = isMemOnlyKey;
  isMemOnlyKey = function(k){ k = String(k || ''); return baseMem(k) || (k !== 'or_studentdb' && big[k] === 1); };

  var baseSafe = safePullSetItem;
  safePullSetItem = function(key, value){
    var v = String(value);
    if (key !== 'or_studentdb' && key !== LKEY && v.length > BIG) {
      _memStore[key] = v;
      try { _origRemoveItem(key); } catch(e){}
      if (big[key] !== 1) { big[key] = 1; saveList(); }
      return true;
    }
    if (key === 'or_studentdb' && v.length > 450000) {   /* ② 등록부는 작은 슬림본만 (메모리에는 전체본이 이미 있다) */
      try { var a = JSON.parse(v); if (Array.isArray(a)) v = JSON.stringify(trimStudentDbForLocal(a, true)); } catch(e){}
    }
    return baseSafe(key, v);
  };
  window.safePullSetItem = safePullSetItem;

  /* 켤 때: 지난번에 «큰 칸»으로 적힌 것의 기기 사본 → 메모리로 옮기고 기기에서 비운다 */
  var freed = 0, n = 0;
  try {
    Object.keys(big).forEach(function(k){
      var v = _origGetItem(k); if (v === null) return;
      if (_memStore[k] === undefined) _memStore[k] = v;
      freed += v.length; n++; _origRemoveItem(k);
    });
  } catch(e){}
  window.__mob221.freedKB = Math.round(freed / 1024); window.__mob221.moved = n;

  /* ③ 경고: 하루 한 번 · 바른 문구 */
  var baseWarn = _quotaWarn;
  _quotaWarn = function(){
    var day = new Date().toISOString().slice(0, 10);
    try { if (_origGetItem('mob221_warn') === day) return; _origSetItem('mob221_warn', day); } catch(e){}
    var b = document.createElement('div');
    b.style.cssText = 'position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#334155;color:#fff;padding:10px 16px;border-radius:12px;font-size:12.5px;font-weight:600;z-index:99999;max-width:90vw;text-align:center;line-height:1.5;box-shadow:0 6px 18px rgba(0,0,0,.25)';
    b.innerHTML = '📱 이 기기 저장 공간이 작아 일부 자료를 메모리로 씁니다.<br>자료는 서버와 계속 동기화됩니다.';
    document.body.appendChild(b);
    setTimeout(function(){ try { b.remove(); } catch(e){} }, 5000);
  };
  window.__mob221.baseWarn = baseWarn;
})();
