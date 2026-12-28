# 풀이노트 V3 (책 한 권) — V2(make_v2.py)의 교재 자료·단원 표·쪽 나누기를 그대로 쓰고, 모양만 V3 로.
#   V3 = 교재 딱지 · QR(LN3-<자료id>-<노트쪽>) · 네 귀퉁이 표시 · 칸 머리 META ○✕ · 아래 칸(답 · 채점 1차/2차 · 틀린 이유)
# python3 make_v3_book.py 개념원리|RPM 공통수학1 출력폴더 [--no-pdf]
#   → 출력폴더/note.html · note.pdf · layout.json(칸 자리) · img/
import json, sys, os, subprocess, cv2
HERE = os.path.dirname(os.path.abspath(__file__))
# 틀린 이유 — 학원 오답노트·아하노트(LAMP)와 같은 낱말 (2026-12-28 원장)
REASONS = ['연산오류', '문제잘못읽음', '개념부족', '문제이해못함', '이유모름']

# ── 교재 자료·단원 표(UNITS)·쪽 나누기는 make_v2.py 의 앞부분을 그대로 돌려 얻는다(표를 두 군데에 두지 않으려고)
src = open(HERE + '/make_v2.py', encoding='utf-8').read()
cut = src.index('\nX0, X1, MID')
exec(compile(src[:cut].replace("os.path.abspath(__file__)", "HERE + '/make_v2.py'"), 'make_v2_head', 'exec'))
# 여기까지 오면: KIND, B, OUT, SUBJ, UNITS, CHAP, cells, pages, book(fitz), D
os.makedirs(OUT + '/img', exist_ok=True)
try: BOOK_ID = json.load(open(D + 'db_%s %s.json' % (KIND, B)))['결과'][0]['자료id']
except Exception: BOOK_ID = 0          # 우리 DB 에 없는 책
TAG = KIND + ' ' + SUBJ

AR = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
for i in range(4): cv2.imwrite(OUT + '/img/ar%d.png' % i, cv2.aruco.generateImageMarker(AR, i, 240))
def qr(text, fn):
    m = cv2.QRCodeEncoder_create().encode(text)
    cv2.imwrite(fn, cv2.resize(m, (m.shape[1] * 12, m.shape[0] * 12), interpolation=cv2.INTER_NEAREST))

X0, X1, MID = 34, 561, 297.5; TOP, BOT = 64, 772; HALF = (BOT - TOP) / 2
HEAD, FOOT = 20, 50
MK = 26; MKPOS = [(10, 10), (595 - 10 - MK, 10), (595 - 10 - MK, 842 - 10 - MK), (10, 842 - 10 - MK)]
QRS = 58; QRX, QRY = 46, 777

def cell(c, x, y, w, h):
    lv = '<span class=lv>%s</span>' % c['lv'] if c.get('lv') else ''
    pp = ('p.' + str(c['p'])) if c.get('p') else 'p.'
    s = ('<div class=ch style="left:%spt;top:%spt;width:%spt"><span class=pp>%s</span><span class=lb><i>%s</i> %s%s</span>'
         '<span class=cf>META <b>○</b><b>✕</b></span></div>') % (x, y, w, pp, c['lab'], c['no'], lv)
    rs = ''.join('<span><u></u>%s</span>' % r for r in REASONS)
    s += ('<div class=ft2 style="left:%spt;top:%.1fpt;width:%spt;height:%spt"><div class=ans><em>답</em></div>'
          '<div class=rt><div class=gr>채점 1차 <b>○</b><b>✕</b> 2차 <b>○</b><b>✕</b></div><div class=rs>%s</div></div></div>') % (x, y + h - FOOT, w, FOOT, rs)
    return s

from PIL import Image
book[0].get_pixmap(dpi=150).save(OUT + '/cover.png')
html = ['<section class=page><img class=cimg src=cover.png><div class=ctitle>풀이노트</div><img class=clogo src=../logo_round.png></section><section class=page></section>']
layout = dict(format='lumen-note/3', book=dict(id=BOOK_ID, kind=KIND, subject=B), reasons=REASONS, markers=dict(dict_='ARUCO_4X4_50', size=MK, pos=MKPOS), pages=[])
n = 0
for pg in pages:
    if 'cover' in pg:
        r = pg['cover']; lis = ''.join('<div>%s</div>' % u[2] for u in UNITS if u[1].split('-')[0] == r)
        html.append('<section class=page><div class=cov><div class=cn>%s</div><div class=ct>%s</div><div class=tri>▽</div><div class=cl>%s</div></div></section>' % (r, CHAP[r], lis))
        html.append('<section class=page></section>'); continue
    n += 1; u = pg['u']
    head = ('<div class=bar><span class=bk>%s</span><span class=un>%s. %s</span>'
            '<span class=date>DATE &nbsp;&nbsp;&nbsp;.&nbsp;&nbsp;&nbsp;&nbsp;.&nbsp;&nbsp;&nbsp;&nbsp;.</span></div>') % (TAG, u[1], u[2])
    if 'book' in pg:      # 교재 쪽을 그대로 싣는 쪽(RPM 교과서 문제 정복하기) — 표시·QR 없이 V2 처럼
        fn = 'pg/%d.png' % pg['book']
        if not os.path.exists(OUT + '/' + fn):
            bp = book[pg['book'] - 1]
            if bp.get_text().strip():
                for im in bp.get_images(full=True):
                    for rr in bp.get_image_rects(im[0]):
                        if rr.width > bp.rect.width * .5 and rr.height > bp.rect.height * .5: bp.delete_image(im[0]); break
            bp.get_pixmap(dpi=170).save(OUT + '/' + fn); Image.open(OUT + '/' + fn).convert('L').save(OUT + '/' + fn)
        html.append('<section class=page>%s<img class=bookpg src="%s"><img class=logo src="../logo_bw.png"><div class=fr2>%s&nbsp;&nbsp;<b>%d</b></div></section>' % (head, fn, u[2], n)); continue
    code = 'LN3-%d-%03d' % (BOOK_ID, n); qr(code, OUT + '/img/qr%d.png' % n)
    body = ''; lay = []; hm = ''
    for ci, col in enumerate(pg['cols']):
        x = X0 if ci == 0 else MID; w = MID - X0 if ci == 0 else X1 - MID; y = TOP
        for c in col:
            h = HALF * (2 if c['big'] else 1); body += cell(c, x, y, w, h)
            lay.append(dict(no=c['no'], p=c.get('p'), lab=c['lab'], box=[x, y, w, h], work=[x, y + HEAD, w, h - HEAD - FOOT],
                            answer=[x, y + h - FOOT, 86, FOOT], reasons=[x + 86, y + h - FOOT, w - 86, FOOT], meta=[x + w - 74, y, 74, HEAD]))
            y += h
            if y < BOT - 1: hm += '<div class=hm style="left:%spt;top:%spt;width:%spt"></div>' % (x, y, w)
    layout['pages'].append(dict(page=n, qr=code, unit=u[1], cells=lay))
    mk = ''.join('<img class=mk src="img/ar%d.png" style="left:%spt;top:%spt">' % (i, p[0], p[1]) for i, p in enumerate(MKPOS))
    frame = ('<div class=fr style="left:%spt;top:%spt;width:%spt;height:%spt"></div><div class=vm style="left:%spt;top:%spt;height:%spt"></div>%s') % (X0, TOP, X1 - X0, BOT - TOP, MID, TOP, BOT - TOP, hm)
    foot = ('<img class=qr src="img/qr%d.png" style="left:%spt;top:%spt"><div class=qt style="left:%spt;top:%spt">%s<br>%s. %s<br>노트 %s쪽</div>'
            '<img class=logo src="../logo_bw.png"><div class=fr2>%s&nbsp;&nbsp;<b>%d</b></div>') % (n, QRX, QRY, QRX + QRS + 5, QRY + 12, TAG, u[1], u[2], n, u[2], n)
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
.lv{font-size:7pt;font-weight:500;margin-left:6pt;border:.5pt solid #555;padding:0 2pt}
.cf{width:74pt;border-left:.6pt solid #555;display:flex;align-items:center;justify-content:center;gap:4pt;font-size:7pt;color:#333}
.cf b,.gr b{display:inline-flex;width:11pt;height:11pt;border:.6pt solid #777;border-radius:50%;align-items:center;justify-content:center;font-size:7pt;font-weight:500;color:#999}
.ft2{border-top:.6pt solid #555;display:flex;box-sizing:border-box}
.ans{width:86pt;border-right:.6pt solid #555;box-sizing:border-box;position:relative}
.ans em{position:absolute;left:5pt;top:4pt;font-style:normal;font-size:7.5pt;font-weight:900;background:#000;color:#fff;border-radius:3pt;padding:1pt 5pt}
.rt{flex:1;padding:4pt 6pt 0 7pt;box-sizing:border-box}
.gr{font-size:7.5pt;font-weight:700;display:flex;align-items:center;gap:4pt}
.rs{margin-top:4pt;display:grid;grid-template-columns:1.3fr 1.3fr 1fr;row-gap:3.5pt;column-gap:4pt;font-size:7.5pt}
.rs span{display:flex;align-items:center;gap:3pt;white-space:nowrap}.rs u{display:inline-block;width:8pt;height:8pt;border:.7pt solid #000;box-sizing:border-box}
.qr{width:58pt;height:58pt;image-rendering:pixelated}.qt{font-size:6.8pt;line-height:1.45;color:#222;font-weight:600}
.logo{left:284pt;top:802pt;height:22pt}
.fr2{right:42pt;top:808pt;font-size:8pt;color:#222}.fr2 b{font-size:11pt}
.cimg{left:0;top:0;width:595pt;height:842pt;object-fit:cover}.ctitle{right:50pt;top:300pt;font-size:30pt;font-weight:800;background:#fff;padding:4pt 12pt}.clogo{right:36pt;bottom:36pt;height:92pt}
.bookpg{left:34pt;top:64pt;width:527pt;height:730pt;object-fit:contain}
.cov{left:40pt;top:40pt;width:515pt;height:762pt;border:12pt solid #d0d0d0;box-sizing:border-box;text-align:center}
.cn{margin-top:230pt;font-size:52pt;font-weight:300;color:#555}.ct{font-size:34pt;font-weight:700;margin-top:6pt}
.tri{margin-top:22pt;font-size:12pt;color:#555}.cl{margin-top:14pt;font-size:15pt;font-weight:600;line-height:1.9}'''
open(OUT + '/note.html', 'w', encoding='utf-8').write('<!DOCTYPE html><html><head><meta charset=utf-8><style>%s</style></head><body>%s</body></html>' % (css, ''.join(html)))
json.dump(layout, open(OUT + '/layout.json', 'w'), ensure_ascii=False)
print(KIND, B, '자료id', BOOK_ID, '칸', sum(1 for c in cells if 'no' in c), '노트 쪽', n, '쪽 빈 칸', sum(1 for c in cells if 'no' in c and not c.get('p')))
if '--no-pdf' not in sys.argv:
    o = os.path.abspath(OUT)
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                    '--print-to-pdf=' + o + '/note.pdf', 'file://' + o + '/note.html'], capture_output=True, timeout=900)
    print('PDF', os.path.exists(o + '/note.pdf') and os.path.getsize(o + '/note.pdf'))
