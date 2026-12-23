/* ═══ v19-226 · 📘 루멘 리포트 — 학생마다 PDF 파일 하나씩 (원장 2026-12-23) ═══
 * 원장 「학생별 보고서 파일이 체크하면 통합되어서 나와서 개별로 보내기가 힘들다」
 *  · «📄 학생별 PDF 따로 저장» — 체크한 학생마다 «루멘리포트_이름_기간.pdf» 를 하나씩 내려받는다(인쇄 창 없이)
 *  · 만드는 법: 인쇄용 보고서를 화면 뒤 작은 창(iframe)에 A4 폭으로 그림 → 그림으로 찍기(브라우저가 그린 그대로 · 안 되면 html2canvas) → 상자가 잘리지 않게 쪽을 나눠 PDF(jsPDF)
 *  · 기존 «🖨 인쇄·PDF»(한 파일로 묶음)는 그대로 — 종이로 한꺼번에 뽑을 때 쓴다
 *  문자열 연결로만(템플릿 리터럴 금지) · 서버 쓰기는 «인쇄함» 기록(lumrep_log)뿐 */
var LR6 = { font: '"Apple SD Gothic Neo","Malgun Gothic","맑은 고딕","Noto Sans KR","Noto Sans CJK KR",sans-serif', busy: false, prog: '', last: [], W: 734, PW: 194, PM: 8, PH: 280 };   /* 그림 폭(px) · 종이 안쪽 폭·여백·높이(mm) */
function lr6Name(st, X){ return ('루멘리포트_' + st.name + '_' + (X.P.pk === 'race' ? '레이스결산' : X.P.label)).replace(/[\\/:*?"<>|\s]+/g, '_') + '.pdf'; }
function lr6Breaks(host, total){   /* 상자(보고서의 맨 위 자식)가 쪽 사이에서 잘리지 않게 끊는 자리 */
  var root = host.querySelector('.lr'), Hp = Math.floor(LR6.W * LR6.PH / LR6.PW), base = host.getBoundingClientRect().top, cuts = [0], y0 = 0;
  var kids = root ? Array.prototype.slice.call(root.children) : [];
  kids.forEach(function(el){ var r = el.getBoundingClientRect(); if (!r.height) return; var top = Math.floor(r.top - base), bot = Math.ceil(r.bottom - base);
    while (bot - y0 > Hp){ if (top > y0 + 4){ y0 = top; cuts.push(y0); } else { y0 += Hp; cuts.push(y0); } } });
  while (total - y0 > Hp){ y0 += Hp; cuts.push(y0); }
  cuts.push(total); return cuts;
}
function lr6Svg(idoc, host, total, sc){   /* 브라우저가 그린 그대로 그림으로 — 보고서를 SVG 안에 넣어 한 번에 찍는다(글자 간격·줄바꿈이 화면과 같다) */
  var css = Array.prototype.map.call(idoc.querySelectorAll('style'), function(e){ return e.textContent; }).join('\n');
  var xml = new XMLSerializer().serializeToString(host);
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + LR6.W + '" height="' + total + '"><foreignObject x="0" y="0" width="' + LR6.W + '" height="' + total + '">'
    + '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + LR6.W + 'px;background:#fff"><style>' + css.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</style>' + xml + '</div></foreignObject></svg>';
  return new Promise(function(res, rej){ var im = new Image();
    im.onload = function(){ try { var c = document.createElement('canvas'); c.width = Math.round(LR6.W * sc); c.height = Math.round(total * sc); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); res(c); } catch(e){ rej(e); } };
    im.onerror = function(){ rej(new Error('svg')); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
async function lr6One(st, X){
  /* 화면 뒤 작은 창(iframe)에 인쇄용 보고서를 따로 그린다 — 학원앱 화면의 모양·배율에 섞이지 않고, 인쇄 규칙을 그대로 쓴다.
     글꼴은 컴퓨터에 깔린 것만(받아 쓰는 글꼴은 그림으로 찍을 때 빠져서 줄바꿈이 달라진다) */
  var fr = document.createElement('iframe'); fr.id = 'lr6-host'; fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:absolute;left:0;top:0;z-index:-9999;pointer-events:none;border:0;background:#fff;width:' + LR6.W + 'px;height:1200px';
  document.body.appendChild(fr);
  var idoc = fr.contentDocument;
  idoc.open(); idoc.write('<!doctype html><html><head><meta charset="utf-8"><style>' + LR_CSS + LR_PRINT_CSS
    + 'html,body{margin:0;padding:0;background:#fff;width:' + LR6.W + 'px}.lr{margin:0;max-width:none;break-after:auto}.lr,.lr *{font-family:' + LR6.font + '!important}'
    + '</style></head><body><div id="lr6-box">' + lrReport(X, 'print') + '</div></body></html>'); idoc.close();
  var host = idoc.getElementById('lr6-box');
  try {
    await new Promise(function(r){ setTimeout(r, 200); });
    fr.style.height = (Math.ceil(host.getBoundingClientRect().height) + 20) + 'px';
    await new Promise(function(r){ setTimeout(r, 80); });
    var total = Math.ceil(host.getBoundingClientRect().height), cuts = lr6Breaks(host, total), sc = 2, canvas = null;
    try { if (LR6.nofo) throw new Error('nofo'); canvas = await lr6Svg(idoc, host, total, sc); if (typeof crBlank === 'function' && crBlank(canvas)) throw new Error('blank'); canvas.toDataURL('image/jpeg', 0.1); LR6.how = 'svg'; }
    catch(e){ if (typeof html2canvas === 'undefined') await _mrLoadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      canvas = await html2canvas(host, { scale: sc, useCORS: true, backgroundColor: '#ffffff', logging: false, width: LR6.W, windowWidth: LR6.W }); LR6.how = 'draw'; }
    var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true }), pages = 0;
    for (var i = 0; i < cuts.length - 1; i++){ var y = cuts[i], hh = cuts[i + 1] - y; if (hh < 2) continue;
      var c = document.createElement('canvas'); c.width = canvas.width; c.height = Math.round(hh * sc);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, Math.round(y * sc), canvas.width, c.height, 0, 0, c.width, c.height);
      if (pages) pdf.addPage(); pages++;
      pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', LR6.PM, LR6.PM, LR6.PW, hh * LR6.PW / LR6.W); }
    var name = lr6Name(st, X), url = URL.createObjectURL(pdf.output('blob')), a = document.createElement('a');   /* 파일 이름이 꼭 붙도록 직접 내려받는다 */
    a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function(){ try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch(e){} }, 4000);
    return { name: name, pages: pages };
  } finally { try { document.body.removeChild(fr); } catch(e){} }
}
window.lr6Files = async function(ids){
  if (LR6.busy) return;
  var list = cn2Roster().filter(function(s){ return ids && ids.indexOf(s.id) >= 0; }); if (!list.length) return;
  LR6.busy = true; LR6.prog = '준비 중…'; LR6.last = []; render();
  try {
    try { if (typeof window.jspdf === 'undefined') await _mrLoadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); }
    catch(e){ alert('PDF 도구를 불러오지 못했습니다 — 인터넷 연결을 확인해 주세요.'); return; }
    try { if (typeof lr5Load === 'function') await Promise.race([lr5Load(), new Promise(function(r){ setTimeout(r, 8000); })]); } catch(e){}   /* 학원 전체 한 줄이 빠지지 않게 */
    var fail = [];
    for (var i = 0; i < list.length; i++){ var st = list[i]; LR6.prog = (i + 1) + ' / ' + list.length + ' · ' + st.name; render();
      try { await lrLoad(st); var X = lrX(st); if (!X) throw new Error('기록 없음'); var r = await lr6One(st, X); LR6.last.push(r);
        var C = LR.common; if (C){ C.log.p = C.log.p || {}; var a = C.log.p[X.P.key] = C.log.p[X.P.key] || {}; (a[lrCode(st)] = a[lrCode(st)] || {}).print = new Date().toISOString(); }
        if (i === list.length - 1 || i === 0) { try { await lrLogSet(X.P, lrCode(st), 'print'); } catch(e){} }
      } catch(e){ try { console.error('[학생별 PDF]', st.name, e); } catch(_){} fail.push(st.name); }
      await new Promise(function(r2){ setTimeout(r2, 450); }); }      /* 브라우저가 내려받기를 하나씩 받도록 잠깐 쉰다 */
    try { plToast('📄 PDF ' + LR6.last.length + '개를 내려받았습니다' + (fail.length ? ' · 못 만든 학생: ' + fail.join(', ') : '') + ' — 내려받기 폴더를 확인하세요'); } catch(e){}
  } finally { LR6.busy = false; LR6.prog = ''; try { render(); } catch(e){} }
};
window.lr6FilesSel = function(){ var ok = {}; lr3Roster().forEach(function(s){ ok[s.id] = 1; }); var ids = Object.keys(LR.sel).filter(function(id){ return ok[id]; }); if (ids.length) return lr6Files(ids); };
function lr6LeftBtn(selN){
  return '<button type="button" class="lr3-pr" style="background:' + (selN && !LR6.busy ? '#0d9488' : '') + '" onclick="lr6FilesSel()"' + (selN && !LR6.busy ? '' : ' disabled') + '>'
    + (LR6.busy ? '📄 만드는 중… ' + lrE(LR6.prog) : (selN ? '📄 고른 ' + selN + '명 PDF 따로 저장' : '📄 학생별 PDF 따로 저장')) + '</button>'
    + '<div style="font-size:11.5px;color:rgba(232,238,246,.6);padding:0 14px 8px;line-height:1.45">주황 = 한 파일로 묶어 인쇄 · 초록 = 학생마다 파일 하나씩(카톡으로 보낼 때)</div>';
}
