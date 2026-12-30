# 겨울 진도표 출력용 HTML 만들기 — 서버 lumen_store.course_plan_2027w_<과목> 을 받아 둔 json 으로
# 받기: curl "$SUPABASE_URL/rest/v1/lumen_store?select=value&key=eq.course_plan_2027w_daesu" -H "apikey: $SUPABASE_SERVICE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_KEY" > cp/daesu.json
# 실행: python3 sync/course_plan_print.py  → cp/<과목>.html → playwright page.pdf(A4 가로)
import json
def rg(L): return ', '.join(f'{a}' if a==b else f'{a}~{b}' for a,b in L) or '–'
def cell(n,L): return f'<b>{n}</b><small>{rg(L)}</small>' if n else '–'
CSS='''@page{size:A4 landscape;margin:9mm}body{font-family:"Noto Sans KR",sans-serif;color:#1d2230;margin:0}
h1{font-size:20px;margin:0}.sub{font-size:11px;color:#555;margin:3px 0 8px}
table{width:100%%;border-collapse:collapse;font-size:10.5px}th,td{border:1px solid #b9bcc6;padding:3px 4px;text-align:center;vertical-align:middle}
th{background:%s;color:#fff}td small{display:block;color:#555;font-size:9px}td.u{text-align:left}.sum{background:#fff6d6;font-weight:900}
tr:nth-child(even) td{background:#f6f7fa}tr{page-break-inside:avoid}.ck{width:22px}'''
for k,c in [('daesu','#6b3fb0'),('probstat','#b4582a')]:
  v=json.load(open(f'cp/{k}.json'))[0]['value']; rpm='RPM' in v['회'][0]
  bk=v['교재'] if isinstance(v['교재'],str) else ' + '.join(v['교재'])
  h=f'<!doctype html><meta charset=utf-8><style>{CSS%c}</style><h1>{v["과목"]} 겨울 진도표</h1><div class=sub>{bk} · {v["기간"].replace("2026-","").replace("2027-","")} · {v.get("시간표","")}</div><table><tr><th>회</th><th>날짜</th><th>시간</th><th>단원</th><th>쪽</th><th>예제·유제</th><th>확인체크</th><th>STEP1</th><th>STEP2</th><th>실력UP</th>'
  if rpm: h+='<th>RPM 쪽</th><th>RPM 문제</th><th>RPM 대표</th>'
  h+='<th>합계</th><th class=ck>✓</th></tr>'
  for r in v['회']:
    d=r['날짜'][5:].replace('-','/').lstrip('0'); e=r['필수예제수']+r['발전예제수']
    ex=f'<b>{e}</b><small>{r["예제"][0][1]}~{r["예제"][-1][1]}</small>' if e else '–'
    s=r['연습']; tot=e+r['확인체크수']+sum(s[x]['수'] for x in s)
    u=' / '.join(r.get('구간') or r['단원'])
    h+=f'<tr><td><b>{r["회"]}</b></td><td>{d}({r["요일"]})</td><td>{r["시간"]}</td><td class=u>{u}</td><td>{r["쪽"][0]}~{r["쪽"][1]}</td><td>{ex}</td><td>{cell(r["확인체크수"],r["확인체크"])}</td>'
    h+=''.join(f'<td>{cell(s[x]["수"],s[x]["번호"])}</td>' for x in ['STEP1','STEP2','실력 UP'])
    if rpm:
      R=r['RPM']; n=sum(R[x]['수'] for x in ['교과서','유형익히기','시험에꼭']); tot+=n
      L=R['교과서']['번호']+R['유형익히기']['번호']+R['시험에꼭']['번호']
      h+=f'<td>{R["쪽"][0]}~{R["쪽"][1]}</td><td>{cell(n,L)}</td><td>{len(R["유형익히기"]["대표문제"]) or "–"}</td>'
    h+=f'<td class=sum>{tot}</td><td></td></tr>'
  open(f'cp/{k}.html','w').write(h+'</table>')
