/* 결제선생 v4 → 학원앱 모양 검사 (가짜 자료 · 실제 결제선생에 접속하지 않음)
 * 실행: node sync/test_payssam_v4.js */
const P = require('./payssam_v4.js');
let p = 0, f = 0; const t = (n, ok, i) => { ok ? p++ : f++; console.log((ok ? '✅ ' : '❌ ') + n + (ok ? '' : ' ← ' + i)); };
const now = '2026-12-01T05:00:00.000Z';   // 한국 12/1 14시
const pay = [
  { paymentId: 1, billId: 11, paymentSearchStatus: 'PAYMENT', approvedAt: '2026-11-03 10:00:00', canceledAt: null, paymentTotalAmount: 300000, paymentSearchType: 'BILL', acquirerName: 'KB', customerName: '김부모', customerPhone: '010-1234-5678', hissamStudentSeq: 7, hissamStudentName: '김철수', billingReason: '11월 수강료', supplyAmount: 300000, vatAmount: 0 },
  { paymentId: 2, billId: 12, paymentSearchStatus: 'PAYMENT', approvedAt: '2026-10-05 09:00:00', paymentTotalAmount: 300000, customerName: '김부모', hissamStudentSeq: 7, hissamStudentName: '김철수', billingReason: '10월 수강료' },
  { paymentId: 3, billId: 13, paymentSearchStatus: 'CANCEL', approvedAt: '2026-11-10 09:00:00', canceledAt: '2026-11-11 09:00:00', paymentTotalAmount: 320000, customerName: '박부모', hissamStudentSeq: 8, hissamStudentName: '박영희', billingReason: '11월 수강료' },
  { paymentId: 4, approvedAt: '2026-11-30 23:30:00', paymentTotalAmount: 50000, customerName: '이부모', hissamStudentName: '이민수', billingReason: '교재비' },
];
const reg = [
  { seq: 101, customerName: '김철수', customerPhone: '01012345678', amount: 300000, reason: '수강료', registerDatetime: '2026-09-15 10:00:00', studentSeq: 7, studentUseFlag: true },
  { seq: 102, customerName: '박영희', customerPhone: '01099998888', amount: 320000, reason: '수강료', registerDatetime: '2026-11-01 10:00:00', studentSeq: 8, studentUseFlag: true },
  { seq: 103, customerName: '퇴원생', amount: 280000, registerDatetime: '2026-08-01 10:00:00', studentSeq: 9, studentUseFlag: false },
];
const R = P.transform(pay, reg, now, 4);
t('한국 시각 → ISO (11/30 23:30 KST = 11/30 14:30Z) · 달은 11월', P.toIso('2026-11-30 23:30:00') === '2026-11-30T14:30:00.000Z' && P.monthOf(P.toIso('2026-11-30 23:30:00')) === '2026-11', P.toIso('2026-11-30 23:30:00'));
t('결제 4줄 · 이름은 학생 이름 · 전화 뒤 4자리만', R.pay_payments.items.length === 4 && R.pay_payments.items[0].name === '김철수' && R.pay_payments.items[0].phone4 === '5678' && !JSON.stringify(R).includes('010-1234'), JSON.stringify(R.pay_payments.items[0]));
t('취소 결제는 cancelledAt', R.pay_payments.items[2].cancelledAt === '2026-11-11T00:00:00.000Z' && R.pay_payments.items[2].approvalState === 'CANCEL', JSON.stringify(R.pay_payments.items[2]));
const months = Object.keys(R.pay_monthly.byMonth);
t('최근 4달 (9~12월)', months.join(',') === '2026-09,2026-10,2026-11,2026-12', months.join(','));
const b = R.pay_bills.items;
t('사용 안 함 학생 청구 없음', !b.some((x) => x.name === '퇴원생'), '');
t('김철수: 9·10·11·12월 청구 (등록 9월부터)', b.filter((x) => x.name === '김철수').length === 4, JSON.stringify(b.filter((x) => x.name === '김철수').map((x) => x.billId)));
t('박영희: 11·12월만 (등록 11월)', b.filter((x) => x.name === '박영희').map((x) => x.billedAt.slice(0, 7)).join(',') === '2026-11,2026-12', JSON.stringify(b.filter((x) => x.name === '박영희').map((x) => x.billedAt)));
const m11 = R.pay_monthly.byMonth['2026-11'];
t('11월: 청구 2(62만) · 수납 2건(김철수 30만 + 교재 5만) · 미납 1(박영희 취소라 미납) · 취소 1', m11.billed.count === 2 && m11.billed.amount === 620000 && m11.paid.count === 2 && m11.paid.amount === 350000 && m11.unpaid.count === 1 && m11.unpaid.amount === 320000 && m11.cancelled.count === 1, JSON.stringify(m11));
t('11월 김철수 청구 = 납부(11/3)', b.some((x) => x.name === '김철수' && x.billedAt.slice(0, 7) === '2026-11' && x.paidAt) , JSON.stringify(b.filter((x) => x.name === '김철수')));
t('학생 목록 3명(이민수 포함)', Object.keys(R.pay_students.byName).sort().join(',') === '김철수,박영희,이민수', Object.keys(R.pay_students.byName).join(','));
/* 보낸 청구서 목록(12/24) */
const sent = [
  { billId: 'B1', billSearchStatus: 'PAID', billSentAt: '2026-11-20 10:00:00', latestApprovedAt: '2026-11-21 10:00:00', billTotalAmount: 450000, hissamStudentName: '김철수', hissamStudentSeq: 7, latestPayment: { paymentSearchType: 'EASY_PAY' } },
  { billId: 'B2', billSearchStatus: 'UNPAID', billSentAt: '2026-11-20 10:00:00', latestApprovedAt: null, billTotalAmount: 320000, hissamStudentName: '박영희' },
  { billId: 'B3', billSearchStatus: 'DESTROYED', billSentAt: '2026-11-20 10:00:00', billDestroyedAt: '2026-11-25 10:00:00', billTotalAmount: 280000, hissamStudentName: '이민수' },
  { billId: 'B4', billSearchStatus: 'UNPAID', splitPayment: true, billPaidAmount: 100000, billSentAt: '2026-11-20 10:00:00', latestApprovedAt: '2026-11-22 10:00:00', billTotalAmount: 300000, hissamStudentName: '최하나' },
];
const pay2 = [
  { paymentId: 'P1', billId: 'B1', paymentSearchStatus: 'DONE', approvedAt: '2026-11-21 09:00:00', paymentTotalAmount: 200000, hissamStudentName: '김철수' },
  { paymentId: 'P2', billId: 'B1', paymentSearchStatus: 'DONE', approvedAt: '2026-11-21 10:00:00', paymentTotalAmount: 250000, hissamStudentName: '김철수' },
  { paymentId: 'P3', billId: 'B4', paymentSearchStatus: 'DONE', approvedAt: '2026-11-22 10:00:00', paymentTotalAmount: 100000, hissamStudentName: '최하나' },
  { paymentId: 'P4', billId: 'OLD', paymentSearchStatus: 'DONE', approvedAt: '2026-11-02 10:00:00', paymentTotalAmount: 50000, hissamStudentName: '이민수' },
];
const S = P.transform(pay2, [], now, 4, sent), s11 = S.pay_monthly.byMonth['2026-11'], sb = S.pay_bills.items;
t('보낸 청구서: 청구 3(파기 뺌) · 미납 2 · 파기 1 · 수납 60만', s11.billed.count === 3 && s11.unpaid.count === 2 && s11.unpaid.amount === 620000 && s11.destroyed.count === 1 && s11.paid.amount === 600000, JSON.stringify(s11));
t('나눠 낸 결제 두 줄은 청구서와 같은 번호(두 번 안 셈)', sb[0].txID === 'B1' && S.pay_payments.items.slice(0, 2).every((x) => x.txID === 'B1'), '');
t('일부만 낸 청구서는 미납 · 낸 결제는 따로', sb[3].paidAt === null && sb[3].txID === null && S.pay_payments.items[2].txID === 'P3', '');
t('범위 밖 청구서의 결제는 결제번호 그대로', S.pay_payments.items[3].txID === 'P4', '');
/* 즐겨찾기에 진단용 글자('number'·'string')가 요청 값으로 남지 않았나 */
const html = require('fs').readFileSync(require('path').join(__dirname, '../docs/payssam_send.html'), 'utf8');
t('즐겨찾기 요청에 자리표시 글자가 없음 · 오류 코드 확인', !/:\s*'(number|string)'/.test(html) && /'0000'/.test(html), '');
console.log('\n' + p + '/' + (p + f) + (f ? ' ❌' : ' ✅')); process.exit(f ? 1 : 0);
