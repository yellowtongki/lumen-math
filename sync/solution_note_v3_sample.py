# 풀이노트 V3 견본 — 사진으로 찍어 올려 첨삭받는 형식 (2026-12-27)
#   V2(흑백 빈칸 전용)에 더한 것: ① 교재·학년 표시 ② 쪽 QR ③ 네 귀퉁이 표시(비뚤게 찍어도 펴기)
#   ④ 칸마다 확신 ○△✕ ⑤ 아래 칸 = 답 · 채점 · 틀린 이유 체크
# python3 make_v3.py            → note.html, note.pdf, layout.json  (이 폴더에)
import json, os, subprocess, cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); os.makedirs('img', exist_ok=True)

BOOK = dict(id=108, kind='RPM', grade='중2', name='중등수학 2(상)', tag='RPM 중2(상)')
UNIT = ('I-1', '유리수와 순환소수')
# 틀린 이유 — 학원 오답노트 항목이 오면 이 줄만 바꾼다
REASONS = ['연산오류', '문제잘못읽음', '개념부족', '문제이해못함', '이유모름']  # 학원 오답노트·아하노트(LAMP)와 같은 낱말 (2026-12-28)
NPAGE = 2            # 견본 쪽 수
PAGE0 = 7            # 견본 첫 쪽 번호

# 문항: 우리 DB(lumen-db)에서 받은 목록의 «유형 익히기» 앞부분. 교재 쪽수는 이 교재에 아직 없어 비워 둔다.
PG = json.load(open('pages_108.json')) if os.path.exists('pages_108.json') else {}   # 번호 -> 교재 쪽 (학생 교재 기록의 쪽 번호표에서)
rows = [x for x in json.load(open('db.json'))['결과'] if x.get('단계') == '유형 익히기']
seen = set(); cells = []
for x in sorted(rows, key=lambda x: x['번호']):
    if x['번호'] in seen: continue
    seen.add(x['번호']); cells.append(dict(no=x['번호'], p=x.get('쪽') or PG.get(x['번호']) or '', lab='유형'))
cells = cells[:NPAGE * 4]

# ── 그림: 귀퉁이 표시(ArUco 4x4, 0~3번) · QR
AR = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
for i in range(4):
    cv2.imwrite('img/ar%d.png' % i, cv2.aruco.generateImageMarker(AR, i, 240))
def qr(text, fn):
    m = cv2.QRCodeEncoder_create().encode(text)          # 테두리 포함 흑백 행렬
    cv2.imwrite(fn, cv2.resize(m, (m.shape[1] * 12, m.shape[0] * 12), interpolation=cv2.INTER_NEAREST))

# ── 자리 (pt, A4 595×842)
X0, X1, MID = 34, 561, 297.5; TOP, BOT = 64, 772; HALF = (BOT - TOP) / 2
HEAD, FOOT = 20, 50                      # 칸 머리 높이 · 아래 칸 높이
MK = 26; MKPOS = [(10, 10), (595 - 10 - MK, 10), (595 - 10 - MK, 842 - 10 - MK), (10, 842 - 10 - MK)]   # 좌상·우상·우하·좌하
QRS = 58; QRX, QRY = 46, 777

def cell(c, x, y, w, h):
    pp = ('p.' + str(c['p'])) if c['p'] else 'p.'
    s = ('<div class=ch style="left:%spt;top:%spt;width:%spt"><span class=pp>%s</span><span class=lb><i>%s</i> %s</span>'
         '<span class=cf>META <b>○</b><b>✕</b></span></div>') % (x, y, w, pp, c['lab'], c['no'])
    fy = y + h - FOOT
    rs = ''.join('<span><u></u>%s</span>' % r for r in REASONS)
    s += ('<div class=ft2 style="left:%spt;top:%.1fpt;width:%spt;height:%spt">'
          '<div class=ans><em>답</em></div>'
          '<div class=rt><div class=gr>채점 1차 <b>○</b><b>✕</b> 2차 <b>○</b><b>✕</b></div><div class=rs>%s</div></div></div>') % (x, fy, w, FOOT, rs)
    return s

layout = dict(format='lumen-note/3', book=BOOK, reasons=REASONS, markers=dict(dict_='ARUCO_4X4_50', size=MK, pos=MKPOS), pages=[])
html = []
for pi in range(NPAGE):
    n = PAGE0 + pi; code = 'LN3-%d-%03d' % (BOOK['id'], n); qr(code, 'img/qr%d.png' % n)
    cs = cells[pi * 4:(pi + 1) * 4]; body = ''; lay = []
    for k, c in enumerate(cs):
        ci, ri = k // 2, k % 2           # 왼 단 위→아래, 오른 단 위→아래 (V2 와 같은 순서)
        x = X0 if ci == 0 else MID; w = MID - X0 if ci == 0 else X1 - MID; y = TOP + HALF * ri
        body += cell(c, x, y, w, HALF)
        lay.append(dict(no=c['no'], p=c['p'], box=[x, y, w, HALF], work=[x, y + HEAD, w, HALF - HEAD - FOOT],
                        answer=[x, y + HALF - FOOT, 86, FOOT], reasons=[x + 86, y + HALF - FOOT, w - 86, FOOT], conf=[x + w - 74, y, 74, HEAD]))
    layout['pages'].append(dict(page=n, qr=code, cells=lay))
    mk = ''.join('<img class=mk src="img/ar%d.png" style="left:%spt;top:%spt">' % (i, p[0], p[1]) for i, p in enumerate(MKPOS))
    head = ('<div class=bar><span class=bk>%s</span><span class=un>%s. %s</span>'
            '<span class=date>DATE &nbsp;&nbsp;&nbsp;.&nbsp;&nbsp;&nbsp;&nbsp;.&nbsp;&nbsp;&nbsp;&nbsp;.</span></div>') % (BOOK['tag'], UNIT[0], UNIT[1])
    frame = ('<div class=fr style="left:%spt;top:%spt;width:%spt;height:%spt"></div><div class=vm style="left:%spt;top:%spt;height:%spt"></div>'
             '<div class=hm style="left:%spt;top:%spt;width:%spt"></div>') % (X0, TOP, X1 - X0, BOT - TOP, MID, TOP, BOT - TOP, X0, TOP + HALF, X1 - X0)
    foot = ('<img class=qr src="img/qr%d.png" style="left:%spt;top:%spt"><div class=qt style="left:%spt;top:%spt">%s<br>%s · %s<br>%s쪽</div>'
            '<img class=logo src="../logo_bw.png"><div class=fr2>%s&nbsp;&nbsp;<b>%d</b></div>') % (n, QRX, QRY, QRX + QRS + 5, QRY + 12, BOOK['kind'] + ' ' + BOOK['name'], BOOK['grade'], UNIT[1], n, UNIT[1], n)
    html.append('<section class=page>%s%s%s%s%s</section>' % (mk, head, frame, body, foot))

css = '''@page{size:A4;margin:0}body{margin:0;font-family:Pretendard,"Apple SD Gothic Neo",sans-serif;color:#000}
.page{position:relative;width:595pt;height:842pt;overflow:hidden;page-break-after:always}
.page>*{position:absolute}
.mk{width:26pt;height:26pt;image-rendering:pixelated}
.bar{left:38pt;top:30pt;width:519pt;height:28pt;background:#e4e4e4;display:flex;align-items:center;gap:8pt;box-sizing:border-box;padding:0 10pt 0 5pt}
.bk{background:#000;color:#fff;border-radius:4pt;padding:3pt 9pt;font-size:10.5pt;font-weight:900;letter-spacing:-.2pt}
.un{background:#fff;border-radius:10pt;padding:2pt 18pt;font-size:10.5pt;font-weight:600}.date{margin-left:auto;font-size:8.5pt;font-weight:600;letter-spacing:.3pt}
.fr{border:.8pt solid #555;box-sizing:border-box}.vm{width:0;border-left:.8pt solid #555}.hm{height:0;border-top:.8pt solid #555}
.ch{height:20pt;border-bottom:.6pt solid #555;display:flex;font-size:8.5pt;box-sizing:border-box}
.ch .pp{width:38pt;border-right:.6pt solid #555;display:flex;align-items:center;padding-left:6pt;box-sizing:border-box}
.ch .lb{flex:1;display:flex;align-items:center;justify-content:center;gap:2pt;font-weight:700;font-size:9.5pt}
.ch .lb i{font-style:normal;border:.8pt solid #000;border-radius:7pt;padding:0 6pt;font-size:8pt;font-weight:700;margin-right:3pt}
.cf{width:74pt;border-left:.6pt solid #555;display:flex;align-items:center;justify-content:center;gap:4pt;font-size:7pt;color:#333}
.cf b,.gr b{display:inline-flex;width:11pt;height:11pt;border:.6pt solid #777;border-radius:50%;align-items:center;justify-content:center;font-size:7pt;font-weight:500;color:#999}
.ft2{border-top:.6pt solid #555;display:flex;box-sizing:border-box}
.ans{width:86pt;border-right:.6pt solid #555;box-sizing:border-box;position:relative}
.ans em{position:absolute;left:5pt;top:4pt;font-style:normal;font-size:7.5pt;font-weight:900;background:#000;color:#fff;border-radius:3pt;padding:1pt 5pt}
.rt{flex:1;padding:4pt 6pt 0 7pt;box-sizing:border-box}
.gr{font-size:7.5pt;font-weight:700;display:flex;align-items:center;gap:4pt}.gr small{font-size:6.5pt;font-weight:500;color:#444;margin-left:4pt}
.rs{margin-top:4pt;display:grid;grid-template-columns:1.3fr 1.3fr 1fr;row-gap:3.5pt;column-gap:4pt;font-size:7.5pt}
.rs span{display:flex;align-items:center;gap:3pt;white-space:nowrap}.rs u{display:inline-block;width:8pt;height:8pt;border:.7pt solid #000;box-sizing:border-box}
.qr{width:58pt;height:58pt;image-rendering:pixelated}.qt{font-size:6.8pt;line-height:1.45;color:#222;font-weight:600}
.logo{left:284pt;top:802pt;height:22pt}
.fr2{right:42pt;top:808pt;font-size:8pt;color:#222}.fr2 b{font-size:11pt}'''
open('note.html', 'w').write('<!DOCTYPE html><html><head><meta charset=utf-8><style>%s</style></head><body>%s</body></html>' % (css, ''.join(html)))
json.dump(layout, open('layout.json', 'w'), ensure_ascii=False, indent=1)
subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                '--print-to-pdf=' + HERE + '/note.pdf', 'file://' + HERE + '/note.html'], capture_output=True, timeout=120)
import fitz
d = fitz.open('note.pdf'); print('쪽', len(d), d[0].rect); d[0].get_pixmap(dpi=110).save('preview1.png')
