#!/usr/bin/env python3
"""숙제 배정표(인쇄용 HTML) 만들기 — 교재 문항별 표시(bank_marks_<키>)를 날짜에 깐다.

  python3 sync/assign_sheet.py --book mf3119976 --name "학생이름" \
      --start 2026-12-11 --end 2027-02-10 --split 2027-01-15 --ratio 0.5 \
      --out /어딘가/배정표.html

- 문항 표시는 서버 lumen_store `bank_marks_<키>` 에서 읽는다(맥미니 문항 DB 세션이 올림).
  값: { 열:[...], 줄:[[...], ...] } — 열 이름으로 찾으므로 순서는 상관없다.
  시험용으로 --marks <파일.json> 도 된다.
- 배정 = --pick 에 든 단계(기본 TOUGH) 또는 왕중요 또는 대표유형.  따로 표시 = --side (기본 NORMAL).  나머지는 뺀다.
- --split 날짜부터는 하루 분량을 --ratio 배로 줄인다(다른 과목이 들어오는 때).
- 쉬는 날: --off 0(일요일, 여러 개면 0,6) · --breaks 2026-12-31:2027-01-03,2027-02-06:2027-02-09
- 학생 이름이 든 결과물은 저장소에 올리지 않는다.
"""
import argparse, html, json, math, os, sys, urllib.parse, urllib.request
from datetime import date, timedelta

YO = '월화수목금토일'


def load_marks(a):
    if a.marks:
        return json.load(open(a.marks, encoding='utf-8'))
    url, key = os.environ['SUPABASE_URL'], os.environ['SUPABASE_SERVICE_KEY']
    q = url + '/rest/v1/lumen_store?select=value&key=eq.' + urllib.parse.quote('bank_marks_' + a.book)
    r = urllib.request.Request(q, headers={'apikey': key, 'Authorization': 'Bearer ' + key})
    rows = json.load(urllib.request.urlopen(r))
    if not rows:
        sys.exit('서버에 bank_marks_%s 가 아직 없습니다.' % a.book)
    return rows[0]['value']


def col(cols, *names):
    for n in names:
        if n in cols:
            return cols.index(n)
    return None


def truthy(v):
    return v is True or str(v).strip().lower() in ('1', 'true', 'y', 'o', '예', '왕중요', '대표유형')


def study_days(a):
    off = {int(x) for x in a.off.split(',') if x != ''}          # 0=일 … 6=토
    brk = [tuple(date.fromisoformat(x) for x in b.split(':')) for b in a.breaks.split(',') if b]
    d, out = date.fromisoformat(a.start), []
    while d <= date.fromisoformat(a.end):
        if (d.weekday() + 1) % 7 not in off and not any(s <= d <= e for s, e in brk):
            out.append(d)
        d += timedelta(1)
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--book', default='mf3119976'); p.add_argument('--marks')
    p.add_argument('--title', default=''); p.add_argument('--name', default='')
    p.add_argument('--start', required=True); p.add_argument('--end', required=True)
    p.add_argument('--split', default=''); p.add_argument('--ratio', type=float, default=1.0)
    p.add_argument('--off', default='0')
    p.add_argument('--breaks', default='2026-12-31:2027-01-03,2027-02-06:2027-02-09')
    p.add_argument('--pick', default='TOUGH'); p.add_argument('--side', default='NORMAL')
    p.add_argument('--no-rep', action='store_true', help='대표유형을 배정에서 뺀다')
    p.add_argument('--done', default='', help='이미 푼 번호(쉼표)')
    p.add_argument('--note2', default='', help='--split 뒤 구간 띠에 붙일 말(예: 공수2·대수 시작)')
    p.add_argument('--extra', default='', help='함께 하는 과제 칸: 제목=파일.json ({"2027-01-15":"글", …}) — 여러 개면 쉼표')
    p.add_argument('--blank', default='', help='손으로 적는 빈 칸 제목(쉼표)')
    p.add_argument('--subtitle', default='')
    p.add_argument('--out', required=True)
    a = p.parse_args()

    M = load_marks(a); cols = M['열']
    cn, cp, cu, cs, cr, cw = (col(cols, '번호'), col(cols, '쪽'), col(cols, '대단원', '구간'),
                              col(cols, '단계', '교재난이도'), col(cols, '대표유형'), col(cols, '왕중요'))
    pick = {x.strip().upper() for x in a.pick.split(',')}; side = {x.strip().upper() for x in a.side.split(',')}
    done = {x.strip().zfill(4) for x in a.done.split(',') if x.strip()}
    rows = sorted(M['줄'], key=lambda r: str(r[cn]).zfill(4))
    items, unknown = [], []           # (번호, 쪽, 대단원, 종류)  종류: A=배정 S=따로
    for r in rows:
        no = str(r[cn]).zfill(4); st = str(r[cs] or '').upper() if cs is not None else ''
        rep = cr is not None and truthy(r[cr]); wang = cw is not None and truthy(r[cw])
        if st == '대표유형': rep, st = True, ''
        if no in done: continue
        tag = 'T' if st in pick else ''
        if wang: tag += '★'
        if rep and not a.no_rep: tag += '대'
        kind = 'A' if tag else ('S' if st in side else '')
        if not st and not rep and not wang: unknown.append(no)
        if kind: items.append((no, r[cp] if cp is not None else '', r[cu] if cu is not None else '', kind, tag))

    days = study_days(a)
    sp = date.fromisoformat(a.split) if a.split else None
    w = [a.ratio if sp and d >= sp else 1.0 for d in days]
    A = [x for x in items if x[3] == 'A']; N = len(A)
    if not days or not N: sys.exit('공부하는 날 %d일 · 배정 문항 %d개 — 만들 것이 없습니다.' % (len(days), N))
    base = N / sum(w)
    # 날마다 몫: 누적 목표를 반올림해 나눈다(끝 날에 정확히 N)
    cum, quota, acc = 0, [], 0.0
    for x in w:
        acc += base * x; q = round(acc) - cum; cum += q; quota.append(q)
    quota[-1] += N - cum

    # 날짜에 깔기 — 따로 표시(S)는 그날 배정 번호 범위 안에 든 것을 같이 보여 준다
    plan, i, k = [], 0, 0
    for d, q in zip(days, quota):
        today = A[k:k + q]; k += q
        last = today[-1][0] if today else None
        s = []
        while i < len(items) and last and items[i][0] <= last:
            if items[i][3] == 'S': s.append(items[i])
            i += 1
        plan.append((d, today, s))
    tail = [x for x in items[i:] if x[3] == 'S']
    if tail: plan[-1] = (plan[-1][0], plan[-1][1], plan[-1][2] + tail)

    e = html.escape
    q1 = max([q for q, x in zip(quota, w) if x == 1.0] or [0]); q2 = max([q for q, x in zip(quota, w) if x != 1.0] or [0])
    title = a.title or M.get('교재') or M.get('이름') or a.book
    md = lambda d: '%d/%d' % (d.month, d.day)
    # 모양은 «예비고1 과제표»(개념원리·RPM)와 맞춘다: 가로 A4 · 색 띠 · 회/날짜/단원/번호/✓/합계/확인
    out = ['<!doctype html><meta charset=utf-8><title>숙제 배정표</title><style>',
           '@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font:9.5pt/1.4 "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#111;margin:0}',
           'h1{font-size:15pt;margin:0 0 2px}.sub{color:#555;font-size:8.5pt;margin:0 0 3px}',
           '.lg{font-size:8.5pt;margin:0 0 6px;padding:4px 8px;border:1px solid #d0d4de;border-radius:4px;background:#f7f8fb}.lg b{margin-left:10px}.lg b:first-child{margin-left:0}',
           '.band{color:#fff;font-weight:700;font-size:10.5pt;padding:4px 9px;border-radius:4px;margin:8px 0 3px;break-after:avoid}.b1{background:#215acd}.b2{background:#2e8b57}',
           'table{width:100%;border-collapse:collapse}th,td{border:1px solid #d0d4de;padding:3px 5px;vertical-align:middle}',
           'th{background:#f0f2f7;font-size:8.5pt}tr{break-inside:avoid}td.r,td.d,td.c,td.k{text-align:center;white-space:nowrap}td.c{font-weight:700}',
           'td.u{width:15%}td.u b{display:block}td.u span{color:#666;font-size:8pt}td.s{width:27%;color:#555;font-size:8pt}',
           '.n{display:inline-block;min-width:3em;padding-right:.45em;font-variant-numeric:tabular-nums}.n sup{color:#d35400;font-size:6.5pt;font-weight:700}',
           '.bx{display:inline-block;width:11px;height:11px;border:1.2px solid #111}.o{color:#d35400;font-weight:700}</style>',
           '<h1>%s 과제표%s</h1>' % (e(title), (' <span style="font-size:10.5pt;color:#555">— %s</span>' % e(a.subtitle)) if a.subtitle else ''),
           '<p class=sub>이름 <u>&nbsp;%s&nbsp;</u> · %s ~ %s · 과제 = TOUGH + 왕중요%s <span class=o>%d문제</span> · 그날 번호를 다 풀면 ☐에 ✓ · 틀린 문제는 아하노트</p>' % (
               e(a.name or '____________'), md(days[0]), md(days[-1]), '' if a.no_rep else ' + 대표유형', N),
           '<p class=lg><b>번호만 있음</b> = TOUGH (책의 난이도 표시가 가장 높은 문제)<b>★</b> = 왕중요 (책에 «최다빈출 왕중요» 표시가 붙은 문제 — 난이도와 상관없이 모두 풉니다)%s<b>선택</b> = NORMAL (과제는 아니고, 여유가 되면 푸는 문제)</p>' % (
               '' if a.no_rep else '<b>대</b> = 대표유형 (유형마다 맨 앞에 있는 학교기출 대표 문제)')]
    extra = [(t, json.load(open(f, encoding='utf-8'))) for t, f in (x.split('=', 1) for x in a.extra.split(',') if x)]
    blank = [x for x in a.blank.split(',') if x]
    xh = ''.join('<th>%s</th>' % e(t) for t, _ in extra) + ''.join('<th>%s</th>' % e(t) for t in blank)
    if extra or blank: out.insert(1, 'td.s{width:15%!important}td.x{width:17%;font-size:8pt;text-align:center}td.bl{width:11%}')
    head = '<table><tr><th>회</th><th>날짜</th><th>단원 · 쪽</th><th>과제 번호</th><th>✓</th><th>선택 (%s)</th><th>과제 수</th>%s<th>확인</th></tr>' % ('·'.join(sorted(side)), xh)
    ph = None
    for j, (d, today, s) in enumerate(plan):
        cur = 2 if sp and d >= sp else 1
        if cur != ph:
            if ph: out.append('</table>')
            seg = [x for x in days if (2 if sp and x >= sp else 1) == cur]
            out.append('<div class="band b%d">%s ~ %s · %d일 · 하루 %d문제%s</div>%s' % (
                cur, md(seg[0]), md(seg[-1]), len(seg), q2 if cur == 2 else q1, (' · ' + e(a.note2)) if cur == 2 and a.note2 else '', head))
            ph = cur
        us = []
        for x in today:
            if x[2] not in us: us.append(x[2])
        pg = [x[1] for x in today if x[1] not in ('', None)]
        pgs = ('%s쪽' % pg[0] if pg[0] == pg[-1] else '%s~%s쪽' % (pg[0], pg[-1])) if pg else ''
        nums = ''.join('<span class=n>%s%s</span>' % (int(x[0]), '<sup>%s</sup>' % e(x[4].replace('T', '')) if x[4].replace('T', '') else '') for x in today)
        out.append('<tr><td class=r>%d</td><td class=d>%s (%s)</td><td class=u><b>%s</b><span>%s</span></td><td>%s</td><td class=k><i class=bx></i></td><td class=s>%s</td><td class=c>%d</td>%s<td class=k></td></tr>' % (
            j + 1, md(d), YO[d.weekday()], ' · '.join(e(str(u)) for u in us), pgs, nums or '—',
            ' '.join(str(int(x[0])) for x in s) or '없음', len(today),
            ''.join('<td class=x>%s</td>' % (X.get(d.isoformat(), '') .replace('\n', '<br>')) for _, X in extra) + '<td class=bl></td>' * len(blank)))
    out.append('</table>')
    if unknown: out.append('<p class=sub>표시 미확인 %d문항(%s…)은 빠져 있습니다.</p>' % (len(unknown), ', '.join(str(int(x)) for x in unknown[:8])))
    open(a.out, 'w', encoding='utf-8').write('\n'.join(out))
    print('배정 %d문항 · %d일 · 하루 %d%s · 따로 %d · 미확인 %d → %s' % (
        N, len(days), q1, ('→%d' % q2) if q2 else '', sum(1 for x in items if x[3] == 'S'), len(unknown), a.out))


if __name__ == '__main__':
    main()
