/* ═══════════════════════════════════════════════════════════════════
 * v19-207: 🎬 강의실 — 선택한 영상을 «다른 폴더»로 옮기기
 *   원장 2026-12-01 「공수1에 올려야 하는데 공수2에 잘못 올렸다 · 강의영상을 다른 폴더로 이동하는 기능」
 *   영상을 체크하면 아래 남색 띠에 «📁 다른 폴더로 이동…» — 고르면 그 폴더의 맨 뒤(미분류)로 간다.
 *   배정(lumen_vod_assign)·시청 기록은 영상 id 로 묶여 있어 그대로 따라간다. 단원은 폴더 소속이라 «미분류»가 된다.
 *   옮긴 시각 movedAt 을 적는다 — 서버와 합칠 때 «나중에 옮긴 쪽»의 폴더·단원을 지킨다(build_app.py v19-207 rep).
 *   그렇지 않으면 옛 자리를 기억하는 다른 기기(아이패드)가 다시 되돌려 놓는다(영상 합치기가 «이 기기 우선»이라서).
 * ═══════════════════════════════════════════════════════════════════ */
function vodFolderMoveSel(fid){
  var fs = ((VOD_CATALOG && VOD_CATALOG.folders) || []).filter(function(f){ return f && f.id && f.id !== fid; });
  if (!fs.length) return '';
  var h = '<select aria-label="다른 폴더로 이동" onchange="vodBulkSetFolder(this.value);this.selectedIndex=0" style="background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.3);border-radius:8px;padding:7px 8px;font-size:11px;font-family:inherit;cursor:pointer">'
    + '<option value="">📁 다른 폴더로 이동…</option>';
  fs.forEach(function(f){ h += '<option value="' + vodEsc(f.id) + '">→ ' + vodEsc(f.name) + '</option>'; });
  return h + '</select>';
}
function vodBulkSetFolder(to){
  if (!to){ render(); return; }
  vodEnsure();
  var from = vodDefaultFolder(), tf = (VOD_CATALOG.folders || []).filter(function(f){ return f.id === to; })[0];
  if (!tf || to === from){ render(); return; }
  var ids = Object.keys(VOD_VSEL).filter(function(k){ var v = VOD_VSEL[k] && vodVideoById(k); return v && v.folderId === from; });
  if (!ids.length){ render(); return; }
  if (!confirm(ids.length + '개 영상을 «' + tf.name + '» 폴더로 옮길까요?\n배정과 시청 기록은 그대로 따라가고, 단원은 «미분류»가 됩니다.')){ render(); return; }
  var maxo = (VOD_CATALOG.videos || []).reduce(function(a, v){ return v.folderId === to ? Math.max(a, v.order || 0) : a; }, 0), now = new Date().toISOString();
  ids.map(function(id){ return vodVideoById(id); }).sort(function(a, b){ return (a.order || 0) - (b.order || 0); }).forEach(function(v){ v.folderId = to; v.unitId = ''; v.order = ++maxo; v.movedAt = now; });
  VOD_VSEL = {};
  vodSaveCatalog(); vodToast(ids.length + '개 영상을 «' + tf.name + '» 폴더로 옮겼어요'); render();
}
window.vodBulkSetFolder = vodBulkSetFolder;
/* ✏️ 목록 줄에서 바로 제목 고치기 (원장 2026-12-01 «넣어줘» — 오른쪽 상세 칸의 «✏️ 편집»까지 가지 않아도 되게. 링크·길이는 그 편집 창에서) */
function vodRenameVideo(id){
  vodEnsure(); var v = vodVideoById(id); if (!v) return;
  var t = prompt('영상 제목', v.title || ''); if (t == null) return; t = String(t).trim();
  if (!t){ alert('제목을 비울 수는 없어요.'); return; }
  if (t === v.title) return;
  v.title = t; vodSaveCatalog(); vodToast('제목을 고쳤어요'); render();
}
window.vodRenameVideo = vodRenameVideo;
