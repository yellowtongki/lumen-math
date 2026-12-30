/* ═════════════════════════════════════════════════════════════════
 * v19-218: 🔄 리커버리 — 서버에 새 주간테스트 점수가 오면 저절로 다시 읽는다
 *   (원장 2026-12-17 「리커버리에 어제 주간테스트 점수가 안 들어왔다. 원인을 찾아라」)
 *   원인: 12/16 주간테스트 점수는 서버(mf_weekly)에 12/16 18:00 에 이미 들어왔다. 그런데 학원앱은
 *        주간테스트 자료를 «화면을 처음 열 때 한 번»만 읽고(wkLoad · WK.loaded) 다시 읽지 않아,
 *        그 전에 열어 둔 앱은 12/11 점수를 계속 보여 줬다. 위 띠의 «마지막 수집» 시각만 새로 바뀌었다.
 *   고침: 리커버리 화면이 2분마다 서버 «마지막 수집» 시각을 볼 때, 앱이 들고 있는 자료보다 새로우면
 *        rc154Reload(true)로 주간테스트·교재·학습지 자료를 다시 읽는다. 탭으로 돌아올 때도 한 번 본다.
 * ═════════════════════════════════════════════════════════════════ */
var RCF218 = { loadT: 0, seenAt: null, busy: false, lastAuto: 0 };
if (typeof wkLoad === 'function'){
  wkLoad = (function(o){ return async function(force){
    var was = WK.loaded;
    var r = await o.apply(this, arguments);
    if (WK.loaded && (force || !was)){ RCF218.loadT = Date.now(); RCF218.seenAt = null; }
    return r;
  }; })(wkLoad);
}
function rcf218Check(){
  if (!WK.loaded || RCF218.busy || !RC154.at) return;
  var at = Date.parse(RC154.at); if (!isFinite(at)) return;
  var stale;
  if (RCF218.seenAt == null){
    stale = at > RCF218.loadT + 60000;          /* 기기 시계가 조금 틀려도 되게 1분 여유 */
    if (!stale){ RCF218.seenAt = RC154.at; return; }
  } else stale = at > (Date.parse(RCF218.seenAt) || 0);
  if (!stale) return;
  if (Date.now() - RCF218.lastAuto < 60000) return;
  RCF218.busy = true; RCF218.lastAuto = Date.now();
  var stamp = RC154.at;
  Promise.resolve(rc154Reload(true)).catch(function(){}).then(function(){
    RCF218.busy = false; RCF218.seenAt = stamp;
    try { plToast('🔄 새로 들어온 채점·주간테스트 자료를 읽었어요 (수집 ' + rc154HM(stamp) + ')'); } catch(e){}
  });
}
if (typeof rc154Meta === 'function'){
  rc154Meta = (function(o){ return function(){
    return Promise.resolve(o.apply(this, arguments)).then(function(v){ try { rcf218Check(); } catch(e){} return v; });
  }; })(rc154Meta);
}
document.addEventListener('visibilitychange', function(){
  try {
    if (document.visibilityState !== 'visible' || VIEW !== 'recovery') return;
    if (RC154.loading) return;
    rc154Meta().then(function(){ try { if (VIEW === 'recovery') render(); } catch(e){} });
  } catch(e){}
});
