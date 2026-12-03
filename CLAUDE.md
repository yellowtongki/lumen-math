# 루멘수학 (Lumen Math) 프로젝트

한국 수학학원 "루멘수학"의 학원 운영 시스템. 원장(김정수 선생님)이 Claude와 함께 개발 중.
개발자가 아닌 원장님이 운영하는 프로젝트이므로 **설명은 한국어로, 비개발자도 이해할 수 있게** 할 것.

## 🔁 새 세션은 여기부터
- **`docs/handoff.md` 를 먼저 읽는다** — 지금 버전 · 학원앱 조립·배포·검사 방법 · 최근 결정 · 남은 일.
- 학원앱 새 버전은 **`python3 sync/appbuild/build_app.py v19-NN`** 으로 조립한다(부품 `sync/appbuild/modules/`, 버전 메모 `sync/appbuild/memos/`). 결과 html 을 손으로 고치지 말고 부품을 고친 뒤 다시 조립한다.
- 배포 뒤 최신본 기록은 `node sync/appbuild/app_latest.js teacher|student <파일>`.
- 원장님이 「인수인계해줘」라고 하면 `docs/handoff.md` 를 갱신하고(새 부품·도구도 저장소에) 마친다.

## 구성 요소

| 파일 | 역할 |
|------|------|
| `lumen_v19-*.html` (이전 `lumen_v18-*.html`) | **학원앱(선생님용)** — 최신 번호가 최신 버전. 단일 HTML 파일(약 6만+ 줄)에 CSS/JS 포함. 2026-09-15 원장 지시로 v19-1부터 시작 |
| `lumen_v1.html` | ⭐ **학원앱 고정 주소** — 원장님이 이 주소만 북마크 (2026-07-28 원장 승인). 학생앱과 달리 **Claude가 새 버전을 main에 배포할 때 이 파일도 함께 최신본으로 교체한다** (사용자 = 원장님뿐이므로). 버전 파일은 계속 새로 만든다 |
| `student_v2-*.html` | **학생앱** — 최신 번호가 최신 버전. 단일 HTML 파일 |
| `student_v1.html` | ⭐ **학생앱 배포용 고정 주소** — 학생들이 이 주소를 북마크. **원장님이 직접 판단해 최신본으로 교체한다. Claude는 절대 자동으로 덮어쓰지 말 것** (2026-07-19 원장 지시). 새 학생앱은 새 버전 파일(v2-14 등)로만 만들고, v1 복사는 원장님 지시가 있을 때만 수행 |
| `parent_v1-*.html` | **학부모앱** — 최신 번호가 최신 버전 |
| `parent.html` | ⭐ **학부모앱 배포용 고정 주소** — 학부모들이 이 주소를 씀. **원장님이 명령할 때만 배포한다. Claude는 절대 자동으로 덮어쓰지 말 것** (2026-09-04 원장 지시). 새 학부모앱은 새 버전 파일(v1-35 등)로만 만들고, `parent.html` 교체는 지시가 있을 때만 |
| `lumen_v18-101~176.html`, `student_v1-*.html`, `student_v2-(옛 번호).html` | 이전 버전 히스토리 (참고용, 수정 금지). **lumen_v10~v17 전부와 v18-1~100은 2026-09-15 원장 지시로 main에서 삭제**(깃 이력에는 남아 있음) |
| `lumen_PRD_v1.docx` | 기획서 |
| `intro_maker.html` | 강의 인트로 이미지 생성기 (고정 주소 도구) |
| `lumen_dashboard_v1-5.jsx` | 대시보드 프로토타입 |

**버전 규칙**: 파일을 직접 수정하지 않고 새 버전 파일을 만드는 방식으로 발전해 왔음
(예: `lumen_v16-1.html` → `lumen_v16-2.html`). 큰 수정 시 이 규칙을 따를 것.
**배포 규칙**: GitHub Pages(main 브랜치)로 서비스.
- `lumen_v1.html`(학원앱 고정 주소) → **Claude가 새 학원앱 버전 배포 시 함께 교체**한다 (사용자 = 원장님뿐)
  - ⚠️ 교체 뒤 **반드시 `lumen_store` 키 `app_latest`의 `teacher`를 새 파일명(예 `lumen_v18-176.html`)으로 기록**한다. 학원앱은 이 값을 보고 스스로 최신본을 받는다(v18-88). 안 적으면 원장님 기기가 옛 버전에 머문다 (2026-09-15 v18-133 이후 빠져 있던 것을 발견)
- `student_v1.html`(학생앱 고정 주소) → **원장님이 직접 판단.** Claude는 새 버전 파일까지만
- `parent.html`(학부모앱 고정 주소) → **원장님이 명령할 때만.** Claude는 새 버전 파일까지만 (2026-09-04 원장 지시)

즉 **밖(학생·학부모)으로 나가는 두 앱의 고정 주소는 원장님 지시 없이 절대 건드리지 않는다.**

## 데이터 구조 (두 앱의 연결 고리)

두 앱은 **Supabase** (`https://bhkkkbcytcrlxhrtjgen.supabase.co`)를 공유한다.

- **`lumen_store` 테이블** — key/value(jsonb) 범용 저장소. 핵심 채널.
  - 학원앱이 localStorage 데이터를 이곳에 동기화(union-merge, 삭제 전파 안 함)
  - 주요 키: `or_studentdb`(학생 등록부), `or_books`(교재), `submissions_<학생코드>`(제출물),
    `student_planner_<code>`(플래너 점수), `bookprog_<code>`(교재 진도), `lumen_announcements`(공지)
- **`aha_notes` 테이블** — 학생이 올리는 질문/오답 기록 (사진+교재+페이지+문항번호+틀린이유 태그, `status: pending` → 선생님이 해결 처리)
- **`announcement_reads`**, **`vod_watch_logs`** — 공지 읽음, VOD 시청 로그
- **Storage 버킷**: `photos`(플래너/풀이 사진), `recordings`(녹음), `school_pdfs`, `aha_photos`
- 학생 식별자: 6자리 `lumen_rec_code` (학생앱 로그인도 이 코드로)

학원앱 자체 데이터는 localStorage 중심 (`or_studentdb`, `or_books`, `lumen_type_db`(유형DB),
`school_scores`, `mock_exams`, `lumen_attendance` 등). AI 키는 `or_api_key`/`or_gemini_key`.

## 주요 기능 현황

**학원앱**: 학생관리, 출결·보충, 교재·유형 관리, 플래너(사진 AI 분석), 숙제 4단계 스테이지
(풀이→채점→오답→아하노트, 단계별 XP), 레벨/뱃지 게이미피케이션, 아하노트 관리, VOD 강의실,
기출모의/학교성적/자체시험, AI 일괄 피드백, **매쓰플랫 월간 리포트(PDF 업로드 → AI 파싱)**,
🧭 **진학 나침반**(v18-1 — 중학교 내신·KMM 경시 → 부천 고교별 예상 내신 등급, 학부모 3쪽 리포트 인쇄·학부모앱 발행),
🎯 **적중 분석**(v19-74 — 시험지 올리기 → 매쓰플랫 AI 문항 나누기 → 학생들이 푼 학습지·교재와 대조 → 원장 ✓/✗ 확정 · 학부모 보고서 · 블로그 자료 .md, `sync/exam_hit_worker.js`, `docs/exam_hit_contract.md`)

**학생앱**: 하브루타 녹음 제출, 플래너 사진 제출(EXIF 검증, 스트릭🔥), 플래너 점수/랭킹,
아하노트(질문+오답 기록), 로드맵(교재 진도), 공지사항

## 🎯 진행 중: 매쓰플랫 정오답 자동 연동 (핵심 프로젝트)

**목표**: 매쓰플랫(mathflat.com, 프리윌린)에서 학생별·교재별 문항 단위 정오답 데이터를
매일 자동 수집 → Supabase 저장 → 학원앱/학생앱에서 활용.

현재 매쓰플랫 연동은 "월간 리포트 PDF를 수동 업로드"하는 수준(`lumen_mf_reports`).
이를 **문항 단위 자동 수집**으로 발전시키는 것이 목표.

### 방식
- 매쓰플랫은 공개 API가 없음 → **Playwright 브라우저 자동화**로 선생님용 웹
  (teacher.mathflat.com)에 로그인하여 수집 (또는 로그인 후 내부 API 호출 관찰·활용)
- 계정은 환경변수 `MATHFLAT_ID`, `MATHFLAT_PASSWORD`에 저장됨 (클라우드 환경 설정에 등록,
  **절대 코드/저장소에 비밀번호를 넣지 말 것**)
- ✅ **매쓰플랫은 동시 접속 가능** — 수집기·워커가 로그인해도 원장님 접속이 끊기지 않는다 (2026-10-07 원장 확인). 낮에도 수집을 돌려도 되고, 「접속이 끊길 수 있다」는 경고를 원장님께 하지 않는다
- 매일 자동 실행: 예약 실행(Routine/cron) 사용 예정

### 단계별 계획
1. **로그인 테스트** — Playwright로 매쓰플랫 로그인 성공 확인 ← 다음 할 일
2. **수집기 개발** — 학생 목록 → 교재별 페이지별 문항 정오답(O/X)과 채점 시각 수집
3. **저장 설계** — Supabase에 문항 단위 정오답 테이블 신설
   (예: `mf_answer_records`: 학생코드, 교재, 페이지, 문항번호, 정오, 채점일시, 단원/유형)
4. **앱 기능 구현** (아래 로드맵)
5. **매일 자동 실행** 예약 + 실패 알림

### 활용 기능 로드맵
- **에빙하우스 망각곡선 복습 스케줄러**: 틀린 문항마다 1→3→7→14→30일 주기로 복습 시점
  자동 계산. 복습에서 또 틀리면 주기 리셋. 학생앱에 "오늘의 복습" 카드, 학원앱에 학생별 복습 큐
- **아하노트 ↔ 정오답 연동**: 아하노트에 이미 교재+페이지+문항번호가 있으므로
  `mf_answer_records`와 매칭 → 질문한 문제의 실제 정오/재복습 결과 추적
- **취약 유형 분석**: 기존 유형DB(`lumen_type_db`)·유형성취도 화면과 결합, 단원·유형별 정답률 추이
- **수업 전 브리핑**: 오늘 수업 학생의 최근 오답·취약점 요약
- **위험 신호 감지**: 정답률 하락 추세, 채점 기록 끊긴 학생 알림
- **학부모 리포트 자동화**: 기존 매쓰플랫 PDF 리포트를 자동 수집 데이터로 대체/보강
- **XP 연동**: 복습 완료 시 기존 레벨/XP 시스템에 반영

## 💰 Claude API 절약 (2026-10-12 원장 지시 「절약 방법을 기억하고 다음에 작업 때마다 항상 적용」)

서버(GitHub Actions)의 `ANTHROPIC_API_KEY` 는 원장님 콘솔 조직 키 — 2026-10-11 밤 적중 분석(출판사 비교 등)을 몰아 돌려 한도($30→$15)에 걸려 멈췄다. 10/12 원장이 **월 지출 한도 $130** 으로 올림. Max 요금제가 **매달 $100 API 크레딧**을 준다(10/11 부여분 만료 11/6 — 쌓이지 않는다고 본다). 자동 충전(잔액 $5 미만 → $15, 카드)은 켜져 있다.
같은 키를 **매일 새벽 플래너 채점(04:25) · Ultra Feedback(04:50)** 이 쓰므로 이 두 가지를 먼저 지킨다.
0. **2026-10-12 ~ 11-06 (크레딧 $100 기간)**: 원장 「품질 좋은 것으로」 → 서버도 써도 된다. 적중 판정 워커·Ultra 글쓰기는 최상위 모델(`claude-opus-5-5`, 워커는 안 되면 sonnet-5-5). 플래너 채점은 학원앱 점수와 맞추려고 `claude-sonnet-4-6` 그대로. 11/6 알림(trig_01YDg7LyZjFcANGP25ViR1nM) 때 크레딧이 매달인지 확인하고 아래 1~4를 다시 정한다.
1. **그림을 많이 보는 큰 판정은 서버에 보내지 말고 채팅에서 한다** — 출판사 교과서 비교, 새 학교 첫 적중 분석, 다시 판정, 수학비서 대량 비교.
   - 이 컨테이너엔 API 키가 없다 → 워커를 여기서 돌리면 «AI 없이» 문항 나누기(매쓰플랫)·후보 고르기(유형 번호)만 한다:
     `exam_hit_req` 를 쓰고 바로 `node sync/exam_hit_worker.js` (요청 길) 또는 `--pub-only <시험>` 등
   - `python3 sync/chat_judge_sheets.py <시험> <폴더> pub` → 시험 문항+후보 그림 묶음 → **채팅 하위 에이전트 여럿이 나눠 보고** judge_*.json
   - `python3 sync/chat_judge_apply_pub.py <시험> judge_*.json` → 서버 결과에 넣는다(학원앱 화면은 그대로)
2. `mathflat-ondemand.yml` 로 AI 판정 요청을 보내기(workflow_dispatch) 전에 «채팅으로 할 수 있는가» 먼저 본다. 원장님이 학원앱에서 직접 누른 요청은 그대로 두되, 큰 것이면 비용을 알린다.
3. 서버 판정을 꼭 써야 하면 후보를 줄인다(같은 유형 · 난도 ±1 · 교과서 1단계 개념 확인 문제 빼기). 그림 축소 전송은 아직 미구현(할 일).
4. 원장님께 한도 경고 메일이 오면: 무엇이 썼는지 확인 → 진행 중 서버 판정 멈추고 채팅으로 옮김 → 새벽 작업이 버틸지 알린다.

## 작업 규칙

- 비밀번호·API 키는 절대 커밋하지 않는다 (환경변수만 사용)
- 학생 개인정보(이름·성적)가 포함된 실데이터를 저장소에 커밋하지 않는다
- 기존 버전 파일들은 수정하지 않는다 (히스토리). **삭제는 원장 지시가 있을 때만**, GitHub Pages 1GB 한도 관리용으로 오래된 것부터 지운다(깃 이력에는 남는다). 2026-09-15: 저장소 937MB → 355MB로 정리
- 앱은 단일 HTML 파일 구조를 유지한다 (원장님이 파일 하나로 배포하는 방식 선호)
- 새 스크립트(수집기 등)는 `sync/` 폴더에 만든다
- 문서는 `docs/` 폴더에 둔다
- **서버(Supabase) 구조를 바꾸는 SQL(잠금·색인·표 변경)과 수만 건 일괄 갱신은 새벽에만** 한다. 학생들이 앱을 쓰는 저녁(19~23시)에는 절대 하지 않는다 (2026-09-18 저녁 서버 멈춤 — `docs/incident_2026-09-18_supabase.md`)
- 새 화면이 큰 표(`mf_answer_records` 등)를 새 조건으로 읽게 되면 **색인을 먼저** 만든다 (`docs/index_speedup.sql`)
- 서버 잠금(RLS) 확인은 `LUMEN_TEACHER_KEY=… node sync/check_rls_lock.js`. 원장 열쇠는 **저장소·문서에 절대 적지 않는다** (공개 저장소)

## 🖨 매쓰플랫 학습지를 만들 때 (2026-12-03 원장 지시 「학습지는 항상 출처표시로 한다」)

`POST /worksheet` 의 설계값(`pdf` 칸에 저장된다)은 **아래를 기본으로 쓴다.** 원장님이 따로 말씀하지 않으면 바꾸지 않는다.

```js
const DESIGN = {
  layoutType: 3, layoutColor: 'SAPPHIRE', designTemplateId: 46163, problemPadding: 60, partitionType: 4,
  problemTrendFlag: true,        // ★ 출처 표기 — 항상 켠다
  conceptNameFlag: false,        // ★ 개념명(단원명) 표기 — 항상 «끈다» (2026-12-03 원장 지시)
  relationWorkbookFlag: true,    // ★ 연관 교재 표기 — 항상 켠다
  answerRateFlag: false, qrFlag: true, includeProblemFlag: false, wrongAnswerNoteFlag: false,
  pdfDateType: 'TODAY', pdfDate: null, conceptSortType: 'CHAPTER',
};
```

- 작성자는 **`writer: '루멘수학'`**, 주간테스트 머리말은 **`prefix: '주간 TEST'`**, 태그는 `tag: 'WEEKLY_TEST'`
- 위 값은 원장님이 손으로 만든 주간테스트(학습지 85443911)에서 읽어 온 것이다. 새 기준이 필요하면 최근 학습지의 `pdf` 칸을 먼저 읽어 맞춘다

### ★ 문항마다 출처 찍기 — `problemList[].tagTop`

원장님이 말하는 「출처」는 **「개념원리 p.33 44번」처럼 원본 교재의 쪽·번호**다. 위의 `problemTrendFlag`(매쓰플랫 자체 출처)로는 안 되고, **문항마다 `tagTop` 에 직접 적어 보낸다.**

```js
problemList: items.map((x) => ({ id: x.id, tagTop: '[쌍둥이] 개념원리 p.' + x.src.pg + ' ' + x.src.no + '번' }))
```

리커버리 학습지도 같은 방식이다(`[쌍둥이] 초6 (2026.11.21) 16번`). 학습지에 그대로 찍혀 나온다.
표로도 남겨 두면 채점할 때 편하다 → **출처 대조표를 `docs/weekly_tests/` 에** (예: `2026-12-03_중3_공수1_주간테스트_출처대조표.md`)

**문항 머리에 찍히는 줄은 이 한 줄뿐이어야 한다** (2026-12-03 원장 지시 — 실제 출력물을 보고 결정).

```
| 다항식의 덧셈과 뺄셈 |        ← 개념명(단원명). 필요 없다 → conceptNameFlag: false
[쌍둥이] 개념원리 p.33 44번     ← 이것만 남긴다 (tagTop)
01  두 다항식 A = …
```

→ **`conceptNameFlag` 는 항상 끈다.** 단원명 줄이 출처 위에 또 붙으면 지저분하다.

### ★ 자동채점 학습지로 만들기 — 필터의 `onlyAutoScorable: true`

「자동채점 학습지」 배지(`autoScorableFlag`)는 **문항 종류가 아니라 필터 설정을 따라간다.** 2026-12-03 실측:

| 필터 `onlyAutoScorable` | 결과 |
|---|---|
| `false` | 단답 20문항이 전부 `autoScored: true` 여도 **`autoScorableFlag: false`** |
| **`true`** | 같은 문항으로 **`autoScorableFlag: true`** |

→ `/worksheet/filter/concept` 를 만들 때 **`onlyAutoScorable: true`** 를 준다. 단답형(`SHORT_ANSWER`)·`HIGH_KEYPAD` 가 섞여 있어도 켜진다.
(`docs/mathflat_one_worksheet.md` 의 「객관식만 자동채점된다」는 2026-09-17 기록은 그 뒤 매쓰플랫이 바뀌어 더 이상 맞지 않는다.)

- ⚠ `filterId` 는 **학습지 하나에 한 번만 쓸 수 있다.** 두 장을 이어 만들면 두 번째가 `WORKSHEET_NOT_FOUND` 로 실패하니 **장마다 필터를 새로 만든다**
- ⚠ 매쓰플랫 호출은 **반드시 「로그인 줄이기」를 거쳐서** 한다 — 채팅에서 즉석으로 짠 스크립트는 `NODE_OPTIONS="--require $PWD/sync/mf_login_guard.js"` 를 붙여야 user-agent 가 실려 WAF(403)에 막히지 않는다 (`docs/handoff_mf_waf_useragent.md`)

## 📌 다른 채팅과 이어지는 작업

- **아이디어 보관함**: `docs/ideas.md` — 원장님이 던진 아이디어를 모아두는 곳. 바로 개발하지 않아도 됨
- **리커버리 학습지 「예약 → 천천히」**: 매쓰플랫이 쌍둥이 조회를 한 번에 많이 받으면 보안문자(CAPTCHA)를 낸다. 서버가 3초 간격으로 천천히 만들고 새벽에 미리 받아 둔다. **`docs/rcws_queue_handoff.md` 를 먼저 읽을 것** (2026-11-06, `sync/rcws_make.js --req` · `sync/mf_derivation_warm.js` · 표 `docs/mf_derivation_cache.sql` 은 새벽에). ⚠ **매쓰플랫 토큰은 5분이면 끊긴다** — 5분 넘는 작업에는 401 재로그인을 반드시 넣는다. 학원앱 버튼을 예약으로 바꾸는 일이 남아 있다
- **고등부 주간테스트 학습지**: 매쓰플랫 「주간TEST」 보관함은 초1~중3만 있어서 고등은 직접 조립한다. **`docs/mathflat_weekly_test.md` 를 먼저 읽을 것** (2026-11-06, 도구 `sync/mf_weekly_test.js` · `mf_progress_by_unit.js`, 계획 `sync/weekly_plans/`). ⚠ 시험범위는 교재 «최근 쪽수»가 아니라 **학생들의 소단원별 채점 기록**으로 정한다
- **풀이노트(학원노트) 만들기**: 문제집 PDF → 방안지 풀이노트, 남의 노트 로고 교체. **`docs/solution_note.md` 를 먼저 읽을 것** (2026-10-13, 도구 `sync/solution_note_build.py` · `note_logo_swap.py` · `mf_workbook_list.js`). 교재 원본·완성 노트는 저장소에 올리지 않는다(저작권). 컴퓨터(로컬)에서 하면 외장하드 PDF 를 바로 읽는다
- **블로그·인스타 자동화**: 컴퓨터가 2대로 나뉘어 있다.
  - **윈도우 데스크탑** — `classby-blog` 도구 설치됨. **네이버 블로그 임시저장은 여기서만** 가능
  - **맥미니** — 도구 없음. 저장소 작업·글감 생성기·인스타 업로드·힉스필드 영상 담당
  - 새 채팅 인수인계: **`docs/handoff_macmini.md`** ← **먼저 읽을 것** (2026-09-28, 도구 현황·키·다음 할 일)
  - 이전 인수인계: `docs/handoff_blog_insta.md` (배경·결정 사항)
  - 🛠 도구: `sync/blog_topics.js`(글감) · `sync/card_render.js`(카드 8종, 사진배경·수식) · `sync/post_check.js`(검사) · `sync/serp_check.js`(검색 점검) · `sync/keyword_volume.js`(검색량). 사용법은 `blog/README.md`
  - 설계: `docs/blog_insta_automation_plan.md` · 도구 구조: `docs/blog_automation_overview.md`
  - ⚠️ 네이버 자동 "발행"은 하지 않는다 (저품질 처리 위험). 임시저장까지만, 발행은 원장님이
  - 🔄 2026-09-20 방향 전환: **자체 도구를 새로 만든다** → `docs/lumen_blog_tool_design.md`
  - (2026-10-11 학원앱 세션) 블로그 도구·글 폴더(`blog/`, `sync/card_render.js` 등)를 블로그 브랜치에서 main 으로 가져왔다. 학원앱 카드뉴스는 `sync/card_templates/_base.css` 의 브랜드 색·글꼴에 맞춘다(통일 결정 진행 중).

## 🏛️ 루멘이사회 (2026-09-29 채팅 프로젝트에서 이전)

가상 이사회(박 실장·김 이사·최 팀장·독설가)가 운영 안건을 회의한다. **지침은 `board/CLAUDE.md` — 회의 전에 먼저 읽을 것.**
- 명령어: `/board 안건`, `/student-review S03`, `/parent-feedback S01 S04`
- 멤버 정의 `.claude/agents/`, 명령어 `.claude/commands/`, 결정 기록 `board/decisions/`
- `board/students/`·`board/private/`·`board/reports/`는 git에 안 올라간다 (공개 저장소). 학생 기록 연동은 추후 Supabase로 연결 예정
