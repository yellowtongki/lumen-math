#!/usr/bin/env node
/* 학원앱 v19-232 검사(브라우저 없이) — ✍️ 서술형 «채팅 결과 넣기»의 순수 함수: 검산 · 정리 · 이름 맞추기 · 파일 읽기
 *   실행: node sync/appbuild/tests/test_v19232_pure.js      (가짜 이름·가짜 점수만 쓴다) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'modules', 'esimport232_teacher.js'), 'utf8');
const box = { console, Math, JSON, Date, Number, String, Array, Object, isFinite, Blob: function(){} };
vm.createContext(box); vm.runInContext(src, box);   // 화면 함수(rEssay 등)가 없어도 부품이 그냥 읽혀야 한다
const { es32Verify, es32Normalize, es32NameMatch, es32Parse, es32Sim, es32DupPicks, es32Key, es32VSum } = box;
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : '  ← ' + JSON.stringify(info))); };
const codes = (v) => v.issues.map((x) => x.code + (x.no != null ? ':' + x.no : '')).join(',');
const roster = [
  { name: '가나다', code: 'AAAAAA', grade: '중학교 3학년' }, { name: '나루정', code: 'BBBBBB', grade: '중학교 3학년' },
  { name: '마바사', code: 'CCCCCC', grade: '중학교 2학년' }, { name: '김하늘', code: 'DDDDDD', grade: '중학교 1학년' },
  { name: '김하늘', code: 'EEEEEE', grade: '중학교 3학년' }, { name: '도레미', code: '', grade: '중학교 3학년' },
  { name: '이서연', code: 'FFFFFF', grade: '중학교 3학년' }, { name: '이서현', code: 'GGGGGG', grade: '중학교 3학년' } ];
const item = (no, max, score, steps, more) => Object.assign({ no, maxScore: max, score, steps: steps || [] }, more || {});
const S = (a) => a.map((ok, i) => ({ label: '단계' + (i + 1), ok, note: '' }));

/* 1) 정상 */
let d = es32Normalize({ name: '가나다', reportedTotal: 16, maxTotal: 20, items: [item(2, 10, 6, S([true, false])), item(1, 10, 10, S([true, true]), { verdict: 'O' })], overall: '첫 문단\n\n둘째 문단', strengths: ['식 세우기'], next: '검산하기\n단위 쓰기' });
t('정상: 검산 통과', d.verify.ok && d.verify.issues.length === 0, d.verify);
t('정상: 번호순 정렬 · 합계 · O△X 계산', d.items[0].no === 1 && d.items[0].verdict === 'O' && d.items[1].verdict === '△' && d.total === 16 && d.maxTotal === 20, d.items);
t('정상: 앱 가채점 결과와 같은 칸(found·pageRef·img·overall 배열·next 배열)', d.items[0].found === true && d.items[0].pageRef === 1 && d.items[0].img === null && d.overall.length === 2 && d.next.length === 2 && d.source === 'chat', d);
/* 2) 합 불일치 */
d = es32Normalize({ name: '가나다', reportedTotal: 18, items: [item(1, 10, 10), item(2, 10, 6)] });
t('합 불일치: 문항 합 16 ≠ 적힌 점수 18', !d.verify.ok && codes(d.verify) === 'sum' && /16점/.test(d.verify.issues[0].msg) && /18점/.test(d.verify.issues[0].msg), d.verify);
/* 3) 배점 초과 */
d = es32Normalize({ name: '가나다', items: [item(1, 10, 12), item(2, 10, 5)] });
t('배점 초과: 12/10 → 10점으로 막고 원래 점수 보관 · ⚠', d.items[0].score === 10 && d.items[0].scoreRaw === 12 && d.total === 15 && codes(d.verify) === 'over:1', d.verify);
/* 4) 단계 모순 */
d = es32Normalize({ name: '가나다', items: [item(1, 10, 7, S([true, true, true])), item(2, 10, 10, S([false, false])), item(3, 10, 0, S([false, false])), item(4, 10, 10, S([true, true]))] });
t('단계 모순: 다 맞는데 감점 · 다 틀렸는데 만점 (나머지 둘은 통과)', codes(d.verify) === 'step_all_ok:1,step_all_ng:2', d.verify);
/* 5) 배점 합 ≠ 만점 */
d = es32Normalize({ name: '가나다', maxTotal: 30, items: [item(1, 10, 10), item(2, 10, 10)] });
t('배점 합 20 ≠ 만점 30', codes(d.verify) === 'max', d.verify);
d = es32Normalize({ name: '가나다', items: [item(1, 10, 10), item(2, 10, 10)] }, { maxTotal: 20 });
t('파일 전체 만점(20)을 학생에게 물려받아 통과', d.verify.ok && d.maxTotalDeclared === 20, d.verify);
/* 6) 불확실 · 확인할 것 */
d = es32Normalize({ name: '가나다', checks: ['3번 답의 부호가 흐림'], items: [item(1, 10, 10, [], { uncertain: '7 인지 1 인지 애매' }), item(2, 10, 4)] });
t('불확실 문항 · 확인할 것 → ⚠ 2건', codes(d.verify) === 'uncertain:1,checks' && /7 인지 1/.test(d.verify.issues[0].msg), d.verify);
/* 7) 파일이 어설플 때 */
d = es32Normalize({ name: '가나다', items: [{ no: '서술형 3', score: 4 }, { no: 3, maxScore: 5 }, item(1, 4, 2.5, [], { verdict: 'O' }), item(2, 5, -1)] });
t('배점 없음 · 점수 없음 · 번호 겹침 · O 표시와 점수 다름 · 음수', ['nomax:3', 'noscore:3', 'dup:3', 'verdict:1', 'neg:2'].every((c) => codes(d.verify).split(',').indexOf(c) >= 0) && d.items[0].score === 2.5 && d.total === 6.5, [codes(d.verify), d.items]);
/* 8) 앱이 직접 가채점한 결과에도 같은 검산 */
let v = es32Verify({ items: [{ no: 1, maxScore: 10, score: 8, steps: S([true, true]), confidence: 0.4 }, { no: 2, maxScore: 10, score: 10, steps: [] }], total: 18, maxTotal: 20 });
t('AI 가채점 결과: 단계 모순 + 확신 낮음', codes(v) === 'step_all_ok:1,lowconf:1', v);
v = es32Verify({ items: [{ no: 1, maxScore: 10, score: 10, steps: S([true]) }] });
t('AI 가채점 결과: 문제 없으면 ok', v.ok === true && es32VSum(v).n === 0, v);
t('빈 자료·이상한 자료에도 죽지 않는다', es32Verify(null).ok === true && es32Verify({ items: 'x' }).ok === true && es32Normalize(null).items.length === 0);

/* 이름 맞추기 */
let m = es32NameMatch('가나다', roster);
t('이름: 똑같은 이름 → 명단 일치', m.idx === 0 && m.how === 'exact', m);
m = es32NameMatch('나루경', roster);
t('이름: 비슷한 이름(받침·자음 하나 다름) → 가장 비슷한 학생을 미리 고르고 «확인» 표시', m.idx === 1 && m.how === 'similar' && !!m.warn, m);
m = es32NameMatch('나루희', roster);
t('이름: 한 글자가 통째로 달라도 후보로', m.idx === 1 && m.how === 'similar', m);
m = es32NameMatch('한두루', roster);
t('이름: 명단에 없는 이름 → 못 고름(건너뜀)', m.idx === -1 && m.how === 'none' && m.cands.length === 0, m);
m = es32NameMatch('김하늘', roster);
t('이름: 같은 이름 두 명 → 미리 고르지 않고 고르게', m.idx === -1 && m.how === 'samename' && m.cands.length === 2, m);
m = es32NameMatch('김하늘', roster, 'eeeeee');
t('이름: 학생 코드가 있으면 코드로', m.idx === 4 && m.how === 'code' && !m.warn, m);
m = es32NameMatch('이서견', roster);
t('이름: 똑같이 비슷한 학생이 둘이면 미리 고르지 않는다', m.idx === -1 && m.how === 'tie' && m.cands.length >= 2, m);
m = es32NameMatch(' 가 나다 ', roster);
t('이름: 둘 중 더 가까운 쪽이 뚜렷하면 그 학생', es32NameMatch('이서언', roster).idx === 6 && es32NameMatch('이서언', roster).how === 'similar');
m = es32NameMatch(' 가 나다 ', roster);
t('이름: 띄어쓰기는 무시', m.idx === 0 && m.how === 'exact', m);
m = es32NameMatch('한두루', roster, 'CCCCCC');
t('이름: 코드는 맞는데 이름이 딴판이면 경고', m.idx === 2 && m.how === 'code' && !!m.warn, m);
t('이름: 빈 이름·빈 명단', es32NameMatch('', roster).idx === -1 && es32NameMatch('가나다', []).idx === -1);
t('비슷함 점수: 같은 이름 1 · 한 글자의 자음·모음만 다름 ≥ 0.7 · 딴 이름 < 0.6', es32Sim('나루정', '나루정') === 1 && es32Sim('나루경', '나루정') >= 0.7 && es32Sim('한두루', '나루정') < 0.6, [es32Sim('나루경', '나루정'), es32Sim('한두루', '나루정')]);

/* 파일 읽기 */
const good = JSON.stringify({ format: 'lumen-essay-chat/1', title: ' 가상중 3학년 2학기 기말 서술형 ', examDate: '2026-12-10', school: '가상중', grade: '중3', subject: '수학', students: [{ name: '가나다', items: [item(1, 10, 10)] }] });
let p = es32Parse(good);
t('파일: 정상', p.ok && p.file.title === '가상중 3학년 2학기 기말 서술형' && p.file.students.length === 1, p);
p = es32Parse('채팅에서 만든 결과입니다\n```json\n' + good + '\n```\n');
t('파일: 앞뒤 글·코드 울타리가 붙어도 읽는다', p.ok, p);
t('파일: 빈 글 · 깨진 글 · 다른 파일 · 학생 없음 → 한국어 사유', !es32Parse('').ok && !es32Parse('{"format":"lumen-essay-chat/1","students":[').ok && /format/.test(es32Parse('{"a":1}').err) && /학생/.test(es32Parse('{"format":"lumen-essay-chat/1","students":[]}').err));
t('같은 회차 열쇠: 제목(공백 정리)+시험일', es32Key(' 가상중  기말 ', '2026-12-10') === es32Key('가상중 기말', '2026-12-10T09:00') && es32Key('가상중 기말', '2026-12-10') !== es32Key('가상중 기말', '2026-12-11'));
t('같은 학생을 두 줄에서 고르면 둘 다 표시', JSON.stringify(Object.keys(es32DupPicks([{ pick: 1 }, { pick: -1 }, { pick: 1 }, { pick: 2 }]))) === '["0","2"]');
t('부품에 백틱 글(템플릿 리터럴) 없음', src.split('\n').filter((l) => l.indexOf('`') >= 0 && l.indexOf('replace(/^```') < 0).length === 0);
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
