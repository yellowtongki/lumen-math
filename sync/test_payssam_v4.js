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
console.log('\n' + p + '/' + (p + f) + (f ? ' ❌' : ' ✅')); process.exit(f ? 1 : 0);
