#!/usr/bin/env python3
"""pdfocr 결과(jsonl)에서 교재 찾아보기 표를 만든다.

  python build_index.py 교재.jsonl      →  같은 자리에 교재.찾아보기.tsv
  열: 쪽(책에 인쇄된 쪽수) / PDF쪽 / 대단원 / 소단원 / 종류 / 번호 / 제목

종류: 소단원(개념원리 이해 첫 쪽) · 필수 · 발전 · 문제(확인체크·익히기·연습문제의 문제 번호 범위) · 연습문제 · 특강
"""
import json, re, sys, collections

path = sys.argv[1]
P = sorted((json.loads(l) for l in open(path, encoding='utf-8')), key=lambda p: p['pdf'])

# 인쇄 쪽수: 맨 아래 숫자. 책 전체에서 가장 흔한 (PDF쪽 - 인쇄쪽) 차이를 기준으로 삼는다.
def bottom_num(p):
    for l in p['lines']:
        if l.get('y', 0) > 0.93 and re.fullmatch(r'\d{1,3}', l['t'].strip()):
            return int(l['t'])
off = collections.Counter(p['pdf'] - n for p in P if (n := bottom_num(p)) is not None).most_common(1)[0][0]

rows, chap, sec = [], '', ''
for p in P:
    L, page = p['lines'], p['pdf'] - off
    if page < 1: continue
    top = [l for l in L if l.get('y', 1) < 0.10]
    for l in top:                                             # 오른쪽 위 «3. 인수분해»
        m = re.fullmatch(r'(\d)\.\s*(\D.+)', l['t'].strip())
        if m and l.get('x', 0) > 0.5: chap = f'{m[1]} {m[2]}'
    def right_of(l):                                          # 같은 높이 오른쪽에 있는 제목 줄
        c = [o for o in L if o is not l and abs(o.get('y', 9) - l['y']) < 0.02 and o.get('x', 0) > l['x'] + l['w'] * 0.8]
        return min(c, key=lambda o: o['x'])['t'].strip() if c else ''
    kinds = ' '.join(l['t'] for l in top)
    for l in L:
        t = l['t'].strip()
        if 'y' not in l: continue
        m = re.fullmatch(r'(\d\d)\s+(\D.{1,40})', t)
        if m and l['h'] > 0.035 and l['y'] < 0.15:            # 큰 글씨 «02 복잡한 식의 인수분해»
            sec = f'{m[1]} {m[2]}'; rows.append([page, p['pdf'], chap, sec, '소단원', m[1], m[2]]); continue
        if re.fullmatch(r'\d\d', t) and l['h'] > 0.03 and l['y'] < 0.15 and l['x'] < 0.3:   # 번호와 제목이 따로 잡힌 경우
            c = [o for o in L if o is not l and o.get('y', 9) < 0.16 and o.get('h', 0) > 0.02 and o.get('x', 0) > l['x'] and re.match(r'[가-힣]', o['t'].strip())]
            if c:
                ti = max(c, key=lambda o: o['h'])['t'].strip()
                sec = f'{t} {ti}'; rows.append([page, p['pdf'], chap, sec, '소단원', t, ti]); continue
        m = re.fullmatch(r'(필수|발전)\s*(\d\d)(.*)', t)
        if m and l['y'] < 0.5 and l['x'] < 0.3:
            rows.append([page, p['pdf'], chap, sec, m[1], m[2], m[3].strip() or right_of(l)]); continue
        if re.fullmatch(r'연습\s*문제|특강', t) and l['y'] < 0.12:
            rows.append([page, p['pdf'], chap, sec, t.replace(' ', ''), '', right_of(l) if t == '특강' else ''])
    nums = sorted({int(m[1]) for l in L if l.get('x', 1) < 0.62 and (m := re.match(r'(\d{1,3})\s+[가-힣]', l['t'].strip())) and l.get('h', 0) > 0.012})
    nums = [n for n in nums if n >= 10]
    if nums:                                                  # 그 쪽에 실린 문제 번호
        rows.append([page, p['pdf'], chap, sec, '문제', f'{nums[0]}~{nums[-1]}' if len(nums) > 1 else str(nums[0]), ''])

out = path.rsplit('.', 1)[0] + '.찾아보기.tsv'
with open(out, 'w', encoding='utf-8') as f:
    f.write('쪽\tPDF쪽\t대단원\t소단원\t종류\t번호\t제목\n')
    for r in rows: f.write('\t'.join(map(str, r)) + '\n')
c = collections.Counter(r[4] for r in rows)
print(out.split('/')[-1], f'| PDF쪽-인쇄쪽 차이 {off} |', dict(c))
