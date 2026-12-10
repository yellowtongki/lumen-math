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
    title = a.title or M.get('이름') or a.book
    out = ['<!doctype html><meta charset=utf-8><title>숙제 배정표</title><style>',
           '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font:10.5pt/1.45 "Noto Sans KR","Apple SD Gothic Neo",sans-serif;color:#111;margin:0}',
           'h1{font-size:17pt;margin:0;border-top:5px solid #111;padding-top:6px}.sub{color:#444;margin:2px 0 8px}',
           '.facts{display:flex;gap:18px;border-block:1px solid #999;padding:5px 0;margin-bottom:8px}.facts b{font-size:14pt;color:#215acd}',
           'table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #bbb;padding:4px 5px;vertical-align:top;text-align:left}',
           'th{border-bottom:2px solid #111;font-size:9pt}tr{break-inside:avoid}td.d{white-space:nowrap;font-weight:700;width:5.2em}td.c{width:2.6em;text-align:right;font-weight:700;color:#215acd}',
           'td.k{width:2.2em}td.k i{display:block;width:14px;height:14px;border:1.5px solid #111;margin-top:2px}',
           '.n{display:inline-block;min-width:2.9em;font-variant-numeric:tabular-nums}.n sup{color:#e4002b;font-size:7pt}',
           '.s{color:#666;font-size:8.5pt}.u td{background:#111;color:#fff;font-weight:700;font-size:9.5pt}.wk td{border-bottom:2px solid #111}',
           '.note{font-size:8.5pt;color:#444;margin-top:8px}</style>',
           '<h1>숙제 배정표 — %s</h1><div class=sub>%s · %s ~ %s</div>' % (e(title), e(a.name), a.start, a.end),
           '<div class=facts><span><b>%d</b> 문제</span><span><b>%d</b> 일</span><span>하루 <b>%d</b> 문제%s</span></div>' % (
               N, len(days), q1, (' → %s부터 <b>%d</b> 문제' % (sp.strftime('%-m/%-d'), q2)) if sp and q2 else ''),
           '<table><tr><th>날짜</th><th>풀 번호</th><th>수</th><th>확인</th></tr>']
    unit = None
    for j, (d, today, s) in enumerate(plan):
        u = today[0][2] if today else unit
        if u and u != unit:
            out.append('<tr class=u><td colspan=4>%s</td></tr>' % e(str(u))); unit = u
        nums = ''.join('<span class=n>%s%s</span>' % (int(x[0]), '<sup>%s</sup>' % e(x[4].replace('T', '')) if x[4].replace('T', '') else '') for x in today)
        pg = [x[1] for x in today if x[1] not in ('', None)]
        pgs = ' <span class=s>(%s쪽)</span>' % (pg[0] if pg[0] == pg[-1] else '%s~%s' % (pg[0], pg[-1])) if pg else ''
        ss = '<div class=s>선택 %d: %s</div>' % (len(s), ' '.join(str(int(x[0])) for x in s)) if s else ''
        wk = ' class=wk' if j + 1 < len(plan) and plan[j + 1][0].isocalendar()[1] != d.isocalendar()[1] else ''
        out.append('<tr%s><td class=d>%d/%d %s</td><td>%s%s%s</td><td class=c>%d</td><td class=k><i></i></td></tr>' % (
            wk, d.month, d.day, YO[d.weekday()], nums or '<span class=s>—</span>', pgs, ss, len(today)))
    out.append('</table><p class=note>배정 = %s%s · 왕중요(★) / 「선택」 = %s (여유가 되면 푸는 문제) / 그 밖의 문제는 풀지 않습니다. 쉬는 날은 뺐습니다.%s</p>' % (
        '·'.join(sorted(pick)), '' if a.no_rep else ' · 대표유형(대)', '·'.join(sorted(side)),
        ' 표시 미확인 %d문항(%s…)은 빠져 있습니다.' % (len(unknown), ', '.join(str(int(x)) for x in unknown[:8])) if unknown else ''))
    open(a.out, 'w', encoding='utf-8').write('\n'.join(out))
    print('배정 %d문항 · %d일 · 하루 %d%s · 따로 %d · 미확인 %d → %s' % (
        N, len(days), q1, ('→%d' % q2) if q2 else '', sum(1 for x in items if x[3] == 'S'), len(unknown), a.out))


if __name__ == '__main__':
    main()
