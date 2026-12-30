/* 네이버 예약 수집이 끊겼을 때 텔레그램 문구를 정한다 (원장 2026-12-23 「쿠키 만료되면 텔레그램으로 알려주는 기능 만들어줘」)
 *  · 수집기(sync/naver_booking_collect.js)가 lumen_store 'naver_bookings_status' 에 {at, ok, reason, code, lastOkAt} 를 적는다
 *  · 이 파일은 그 값만 보고 «무엇을 보낼지»를 돌려준다. 보내기는 sync/hwsync_notify.js(구글 작업 · 15분마다)가 한다
 *  · 네이버에는 접속하지 않는다. 이름·전화 같은 개인정보도 쓰지 않는다.
 *  규칙
 *   ① 로그인 만료(reason 'login' — 401·403·로그인 화면): 처음 본 즉시 한 번, 그 뒤 고칠 때까지 하루 한 번(한국시간 9~21시에만)
 *   ② 그 밖의 실패가 3시간 넘게 이어짐 / 수집기가 24시간 넘게 아예 안 돎: 같은 방식
 *   ③ 알린 뒤 다시 성공하면 «다시 연결됐어요» 한 번
 *  st = 알림 상태(tg_hwsync_state) — st.nv = {kind, at} 를 여기서 고친다. 돌려주는 값 = 보낼 글(없으면 '') */
const DAY = 24 * 3600e3;
const kst = (ms) => new Date(ms + 9 * 3600e3);
const md = (iso) => { const t = Date.parse(iso || ''); if (!t) return ''; const d = kst(t); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); };
const HOWTO = '고치는 법 (3분)\n① 맥 크롬에서 네이버 스마트플레이스(예약 관리)에 로그인\n② ⌘⌥I → Application → Cookies → naver.com 에서 NID_AUT · NID_SES 값 복사\n③ GitHub 저장소 Settings → Secrets → NAVER_COOKIE 를\n   NID_AUT=값; NID_SES=값  꼴로 바꿔 넣기\n④ GitHub → Actions → «네이버 예약 수집» → Run workflow 를 한 번 누르기\n«다시 연결됐어요»가 오면 끝입니다(안 누르면 다음 예약 실행 때까지 몇 시간 걸려요).';

function naverCheck(s, st, now) {
  now = now || Date.now(); st = st || {};
  if (!s || !s.at) return '';
  const at = Date.parse(s.at) || 0, lastOk = Date.parse(s.lastOkAt || '') || 0;
  let kind = '';
  if (s.ok === false && s.reason === 'login') kind = 'login';
  else if (s.ok === false && now - (lastOk || at) > 3 * 3600e3) kind = 'fail';
  else if (now - at > DAY) kind = 'stale';
  const prev = st.nv || null;
  if (!kind) {
    if (prev && s.ok) { delete st.nv; return '✅ 네이버 예약이 다시 연결됐어요 (' + (s.n != null ? '예약 ' + s.n + '건 받음' : '수집 성공') + ')'; }
    return '';
  }
  const hr = kst(now).getUTCHours(), first = !prev || prev.kind !== kind;
  if (!first && (now - Date.parse(prev.at || 0) < DAY || hr < 9 || hr >= 21)) return '';
  st.nv = { kind, at: new Date(now).toISOString(), since: (prev && prev.kind === kind && prev.since) || new Date(now).toISOString() };
  const since = lastOk ? '마지막으로 받은 날 ' + md(s.lastOkAt) + ' · ' + Math.max(1, Math.floor((now - lastOk) / DAY)) + '일째 못 받는 중' : '아직 한 번도 못 받았어요';
  if (kind === 'login') return '📅 네이버 예약 연결이 끊겼어요 — 로그인 쿠키 만료\n' + since + '\n리커버리·텐투텐 예약이 학원앱에 안 들어옵니다.\n\n' + HOWTO + (first ? '' : '\n\n(고칠 때까지 하루 한 번 알려 드려요)');
  if (kind === 'fail') return '📅 네이버 예약을 3시간 넘게 못 받고 있어요 (이유 ' + (s.reason || '?') + ' · 코드 ' + (s.code != null ? s.code : '?') + ')\n' + since + '\n잠깐의 네이버 오류일 수 있어요. 내일도 이 알림이 오면 Claude 에게 «네이버 예약 확인»이라고 말해 주세요.';
  return '📅 네이버 예약 수집기가 하루 넘게 돌지 않았어요\n마지막 실행 ' + md(s.at) + '\nGitHub 예약 실행이 멈췄을 수 있어요. Claude 에게 «네이버 예약 확인»이라고 말해 주세요.';
}
module.exports = { naverCheck };
