#!/usr/bin/env python3
# 교과서에서 뽑은 O/X(하위 에이전트 결과 out.json)를 sync/ox_sets.json 에 합치고 확인 페이지(docs/ox_review.html)를 다시 만든다.
#   python3 sync/ox_tb_merge.py <폴더>   (폴더 안 bs_m1/out.json … — 아래 MAP 의 이름)
#   교과서 묶음 = id 'tb-…' · school(그 학교 학생만) · book(출판사) · 문장마다 page·no(교과서 쪽·문항). 다시 돌리면 옛 tb- 묶음을 갈아 끼운다.
#   ⚠️ 매쓰플랫 교과서 은행의 그림은 «그 쪽 문제와 같은 유형의 문제»(숫자가 다를 수 있음) — 출처 글은 «○○ 교과서 n쪽 유형».
import json, sys, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]
MAP = [('bs_m1', '옥길중', '중1', '비상'), ('bs_m2', '옥길중', '중2', '비상'), ('bs_m3', '옥길중', '중3', '비상'), ('cj_m1', '범박중', '중1', '천재(김동재)'), ('cj_m2', '범박중', '중2', '천재(김동재)'), ('bs_h1', '범박고', '고1', '비상교육')]
p = os.path.join(ROOT, 'sync', 'ox_sets.json'); d = json.load(open(p, encoding='utf-8'))
sets = [s for s in d['sets'] if not s['id'].startswith('tb-')]
for folder, school, grade, book in MAP:
    f = os.path.join(D, folder, 'out.json')
    if not os.path.exists(f): print('없음', folder); continue
    o = json.load(open(f, encoding='utf-8'))
    for i, s in enumerate(o['sets']):
        items = [{'s': x['s'].strip(), 'a': bool(x['a']), 'why': x['why'].strip(), 'page': int(x['page']), 'no': str(x.get('no', ''))} for x in s['items']]
        assert len(items) == 5 and all(isinstance(x['a'], bool) and x['s'] and x['why'] for x in items), (folder, s['unit'])
        nt = sum(1 for x in items if x['a']); assert 0 < nt < 5, (folder, s['unit'], nt)
        sets.append({'id': 'tb-%s-%s-%d' % (school, grade, i + 1), 'grade': grade, 'school': school, 'book': book, 'unit': s['unit'], 'items': items})
    print(folder, school, grade, book, len(o['sets']), '단원')
d['sets'] = sets
d['note'] = "🔎 개념 O/X 점검 문장. tb-… = 교과서 은행에서 뽑은 것(school 학생만 · book 출판사 · 문장마다 page). 그 밖은 Claude 가 교육과정으로 직접 쓴 일반 문장(원장 2026-12-01 «교과서 바탕으로» → 켜지 않는다). 올리기 sync/ox_publish.js."
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# 확인 페이지
E = html.escape; tb = [s for s in sets if s['id'].startswith('tb-')]
out = ['''<title>개념 O/X 문장 확인</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500;700;900&display=swap">
<style>
/* 배치: 학교·학년 제목 → 단원 카드(문장 5줄, 왼쪽 참·거짓, 아래 작게 이유와 교과서 쪽) */
:root{--bg:#e7ebf3;--fg:#0d2240;--sub:#55627a;--line:#cbd3e1;--card:#fff;--t:#0f9d6b;--tbg:#e3f7ee;--f:#dc2626;--fbg:#fee2e2;--b:#1d4ed8;--font:"Noto Sans KR",system-ui,sans-serif}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#131a26;--fg:#eef2f8;--sub:#a9b4c6;--line:#2c384c;--card:#1c2636;--t:#34d399;--tbg:#103528;--f:#f87171;--fbg:#3d1717;--b:#93b4ff;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#131a26;--fg:#eef2f8;--sub:#a9b4c6;--line:#2c384c;--card:#1c2636;--t:#34d399;--tbg:#103528;--f:#f87171;--fbg:#3d1717;--b:#93b4ff;color-scheme:dark}
body{background:var(--bg);color:var(--fg);font-family:var(--font);padding-block:22px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.wrap{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
h1{font-size:21px;font-weight:900;margin:0}h2{font-size:17px;font-weight:900;margin:14px 0 0}h2 small{font-size:12.5px;color:var(--sub);font-weight:700;margin-left:6px}
.lead{font-size:14px;line-height:1.75;color:var(--sub);margin:0;max-width:64ch;font-weight:500}.lead b{color:var(--fg)}
.c{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px}
.c h3{margin:0 0 8px;font-size:15px;font-weight:900}
.r{display:flex;gap:10px;padding:9px 0;border-top:1px dashed var(--line)}
.k{flex:none;width:44px;height:26px;line-height:26px;text-align:center;border-radius:8px;font-size:12.5px;font-weight:900}
.k.t{background:var(--tbg);color:var(--t)}.k.f{background:var(--fbg);color:var(--f)}
.r div{min-width:0}.r b{display:block;font-size:14.5px;font-weight:700;line-height:1.6}.r span{display:block;font-size:12.5px;color:var(--sub);line-height:1.6;margin-top:2px;font-weight:500}.r i{font-style:normal;color:var(--b);font-weight:700;white-space:nowrap}
</style>
<div class="wrap"><h1>개념 O/X 문장 확인 (교과서 기반)</h1>
<p class="lead">학교별 교과서의 기말 범위 문제에서 뽑은 문장입니다. 묶음 %d개, 문장 %d개이고 <b>지금은 모두 꺼져 있어 학생에게 보이지 않습니다.</b> 초록은 참, 빨강은 거짓, 파란 글은 그 문장이 나온 교과서 쪽입니다. 매쓰플랫이 가진 교과서 자료는 인쇄된 교과서와 숫자가 다른 경우가 있어, 쪽수는 「그 쪽 문제와 같은 유형」이라는 뜻입니다.</p>''' % (len(tb), sum(len(s['items']) for s in tb))]
seen = []
for s in tb:
    k = (s['school'], s['grade'], s['book'])
    if k not in seen: seen.append(k); out.append('<h2>%s %s<small>%s 교과서</small></h2>' % (E(s['school']), E(s['grade']), E(s['book'])))
    out.append('<div class="c"><h3>%s</h3>' % E(s['unit']))
    for it in s['items']:
        out.append('<div class="r"><span class="k %s">%s</span><div><b>%s</b><span>%s <i>📖 %d쪽</i></span></div></div>' % ('t' if it['a'] else 'f', '참' if it['a'] else '거짓', E(it['s']), E(it['why']), it['page']))
    out.append('</div>')
out.append('</div>')
open(os.path.join(ROOT, 'docs', 'ox_review.html'), 'w', encoding='utf-8').write('\n'.join(out))
print('묶음', len(sets), '(교과서', len(tb), ')')
