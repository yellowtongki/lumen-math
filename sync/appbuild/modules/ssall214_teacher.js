/* ═══ v19-214 🎓 학교성적 — 학생 목록에 중1 이상 재원생을 자동으로 (ssall214_teacher.js) ═══
 * 원장 2026-12-13 「학교성적탭에서 학생들 목록은 중1이상 자동으로 이름추가」
 *  · 예전: 성적이 한 건이라도 있는 학생만 카드가 나왔다 → 이제 중·고 재원생은 모두 나온다(성적 없으면 «아직 기록 없음» 카드).
 *  · 카드를 누르면 그 학생의 학교성적 탭으로(예전과 같다). 기록 없는 카드도 같다.
 *  · 차례: 성적 있는 학생(최근 시험 순) → 없는 학생(고 → 중, 학년 높은 순, 이름순).
 *  · 다른 기기·채팅에서 넣은 성적이 바로 보이게, 이 화면을 그릴 때 저장소(localStorage)의 학교성적을 다시 읽는다
 *    (동기화는 저장소에만 넣고 화면 변수는 앱을 켤 때 한 번만 읽어서 새로고침을 두 번 해야 보였다).
 *  ※ 문자열 연결로만. */
function ssAll214Rank(g){ g = String(g || ''); var m = g.match(/(\d)/), n = m ? +m[1] : 0; return (/^고/.test(g) ? 20 : /^중/.test(g) ? 10 : 0) + n; }
function ssAll214Is(st){ return !!st && !st.withdrawn && /^(중|고)/.test(String(st.grade || '')); }
var _ssStudents214 = rSchoolScoreMain_Students;
rSchoolScoreMain_Students = function(){
  try { var fresh = lumenLS('school_scores', null); if (fresh && typeof fresh === 'object' && JSON.stringify(fresh) !== JSON.stringify(schoolScores)) schoolScores = fresh; } catch(e){}
  var esc = function(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var rows = [];
  (students || []).forEach(function(st){
    if (!st || !st.id) return;
    var list = (schoolScores[st.id] || []);
    if (!list.length && !ssAll214Is(st)) return;          /* 성적이 있으면 초등·퇴원생도 예전처럼 보인다 */
    if (st.withdrawn && !list.length) return;
    var latest = list.length ? list.slice().sort(function(a, b){ return String(b.examDate || b.createdAt || '').localeCompare(String(a.examDate || a.createdAt || '')); })[0] : null;
    rows.push({ st: st, list: list, latest: latest });
  });
  var all = rows.slice();
  if (SS_MAIN_FILTER_SCHOOL) rows = rows.filter(function(r){ return r.st.school === SS_MAIN_FILTER_SCHOOL; });
  if (SS_MAIN_FILTER_GROUP) rows = rows.filter(function(r){ return r.st.group === SS_MAIN_FILTER_GROUP; });
  var uniq = function(f){ var o = {}; all.forEach(function(r){ var v = f(r.st); if (v) o[v] = 1; }); return Object.keys(o).sort(); };
  var schoolList = uniq(function(s){ return s.school; }), groupList = uniq(function(s){ return s.group; });
  var nHas = rows.filter(function(r){ return r.latest; }).length;
  var h = '<div style="background:white;border-radius:12px;padding:14px;margin-bottom:14px;box-shadow:0 2px 8px rgba(0,0,0,0.04)">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">'
    + '<div style="font-size:13px;font-weight:800;color:#0d2240">📋 학교성적 학생 목록 <span style="font-size:10px;background:#fef2f2;color:#dc2626;padding:2px 8px;border-radius:20px;margin-left:4px;font-weight:700">총 ' + rows.length + '명</span>'
    + ' <span style="font-size:10px;color:#64748b;font-weight:700;margin-left:4px">성적 있음 ' + nHas + ' · 아직 없음 ' + (rows.length - nHas) + ' · 중1 이상 재원생은 자동으로 나와요</span></div>'
    + '<button onclick="SS_MAIN_TAB=\'add\';render()" style="padding:6px 12px;background:#dc2626;color:white;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit">➕ 새 성적 추가</button></div>';
  var sel = function(v, cur, lab, list){ return '<select onchange="' + v + '=this.value;render()" style="padding:7px 12px;font-size:12px;border:1.5px solid #e2e8f0;border-radius:8px;font-family:inherit;outline:none"><option value="">' + lab + '</option>' + list.map(function(x){ return '<option value="' + esc(x) + '"' + (cur === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>'; };
  if (schoolList.length || groupList.length) h += '<div style="display:flex;gap:6px;flex-wrap:wrap">' + (schoolList.length ? sel('SS_MAIN_FILTER_SCHOOL', SS_MAIN_FILTER_SCHOOL, '🏫 학교 - 전체', schoolList) : '') + (groupList.length ? sel('SS_MAIN_FILTER_GROUP', SS_MAIN_FILTER_GROUP, '🏷️ 반 - 전체', groupList) : '') + '</div>';
  h += '</div>';
  if (!rows.length) return h + '<div style="background:white;border:2px dashed #e2e8f0;border-radius:12px;padding:30px;text-align:center;color:#94a3b8;font-size:13px">이 조건에 맞는 학생이 없어요</div>';
  rows.sort(function(a, b){
    if (!!a.latest !== !!b.latest) return a.latest ? -1 : 1;
    if (a.latest) return String(b.latest.examDate || b.latest.createdAt || '').localeCompare(String(a.latest.examDate || a.latest.createdAt || ''));
    return (ssAll214Rank(b.st.grade) - ssAll214Rank(a.st.grade)) || String(a.st.name).localeCompare(String(b.st.name), 'ko');
  });
  h += '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(260px, 1fr));gap:12px">';
  rows.forEach(function(r){
    var st = r.st, lr = r.latest, stats = lr ? calcSchoolScoreStats(lr) : null, gc = stats ? getGradeColor(stats.grade) : { bg: '#f1f5f9', color: '#94a3b8' };
    var sem = lr && lr.semester ? (lr.semester.grade || '') + ' ' + (lr.semester.term || '') + ' ' + (lr.examType || '') : '';
    var sn = String(st.name).replace(/\\/g, '\\\\').replace(/'/g, "\\'"), sg = String(st.grade || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    h += '<div data-ss214="' + (lr ? 'has' : 'none') + '" onclick="selectStudent(\'' + esc(sn) + '\',\'' + esc(sg) + '\');STUDENT_TAB=\'학교성적\';render()" style="background:white;border:2px ' + (lr ? 'solid' : 'dashed') + ' #e2e8f0;border-radius:12px;padding:14px;cursor:pointer;transition:all 0.15s" onmouseover="this.style.borderColor=\'#dc2626\'" onmouseout="this.style.borderColor=\'#e2e8f0\'">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px"><div><div style="font-size:14px;font-weight:900;color:#0d2240">' + esc(st.name) + '</div>'
      + '<div style="font-size:10px;color:#94a3b8;font-weight:600;margin-top:2px">' + esc(st.grade || '') + ' · ' + esc(st.group || '반없음') + (st.school ? ' · 🏫 ' + esc(st.school) : '') + '</div></div>'
      + (stats && stats.grade ? '<span style="padding:3px 10px;background:' + gc.bg + ';color:' + gc.color + ';border-radius:20px;font-size:11px;font-weight:800">' + stats.grade + '등급</span>' : '') + '</div>';
    if (lr) h += '<div style="background:#f8fafc;border-radius:8px;padding:10px;margin-top:10px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span style="font-size:10px;color:#94a3b8;font-weight:700">' + esc(sem) + ' 최근</span>'
      + (stats && stats.score != null ? '<span style="font-size:18px;font-weight:900;color:#dc2626">' + stats.score + '점</span>' : '<span style="font-size:11px;color:#94a3b8">데이터 없음</span>') + '</div>'
      + '<div style="display:flex;justify-content:space-between;font-size:10px;color:#64748b"><span>등록 기록</span><span style="font-weight:800;color:#0d2240">' + r.list.length + '건</span></div>'
      + (lr.parentFeedback ? '<div style="margin-top:6px;padding:4px 8px;background:#dbeafe;color:#1d4ed8;border-radius:6px;font-size:9px;font-weight:800;text-align:center">💬 학부모 피드백 작성됨</div>' : '') + '</div>';
    else h += '<div style="background:#f8fafc;border-radius:8px;padding:10px;margin-top:10px;text-align:center;font-size:11px;color:#94a3b8;font-weight:700">아직 기록 없음 · 눌러서 성적 넣기</div>';
    h += '</div>';
  });
  return h + '</div>';
};
