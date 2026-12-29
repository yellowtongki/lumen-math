# -*- coding: utf-8 -*-
"""서술형 첨삭 리포트 — 스캔에서 책자까지.

  python3 eb.py split  <스캔.pdf> <작업폴더> [--per 10]          스캔을 학생별·문항별로 자른다 (bNN/q01~.jpg, sheet.jpg)
                                                             장이 뒤바뀐 묶음만 다시: --order b02=0,1,2,3,6,7,4,5
                                                             옆으로 누운 스캔: --rot 90|270 (앞면을 그만큼, 뒷면은 반대로 돌림 · 기본 180) · 묶음 번호 이어 붙이기: --start 13
  python3 eb.py heads  <작업폴더>                                 묶음마다 첫 장 윗부분을 한 장에 모은다 (학습지 이름 확인용)
  python3 eb.py sol    <해설.pdf> <작업폴더> <학습지키>           해설지를 문항별로 자른다 (sets/<키>/s01~.jpg)
  python3 eb.py pairs  <작업폴더> <묶음> <학습지키>               풀이 | 해설 을 나란히 붙인 읽기용 그림 (bNN/pairs/)
  python3 eb.py build  <작업폴더> <묶음> [--no-pdf]               read.json + rubric.json → 책자.pdf, 표지.png  (검산 포함)
  python3 eb.py check  <작업폴더>                                 모든 묶음 검산 결과만

사람 눈(=Claude)이 하는 일은 «읽기» 한 가지뿐이다: bNN/pairs 그림과 sheet.jpg 를 보고 bNN/read.json 을 쓴다.
해설은 원장이 준 해설지로만. 직접 풀지 않는다. 학생 자료·결과는 저장소에 올리지 않는다(작업폴더는 board/reports 나 외장 디스크).
"""
import fitz, sys, os, json, glob, base64, subprocess
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REASONS = ['연산오류', '문제잘못읽음', '개념부족', '문제이해못함', '시간부족', '이유모름']
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
CIR = '①②③④⑤'

def orange(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (r > 200) & (g > 90) & (g < 185) & (b < 150) & (r - b > 80)

def runs(ys, gap):
    out = []; prev = -10 ** 9
    for y in ys:
        if y - prev > gap: out.append([y, y])
        else: out[-1][1] = y
        prev = y
    return out

def trim_bottom(im, pad=24):
    a = np.asarray(im.convert('L')); rows = np.where((a[:, int(a.shape[1] * 0.08):] < 170).sum(1) >= 2)[0]
    return im.crop((0, 0, im.width, min(im.height, int(rows.max()) + pad))) if len(rows) else im

# ───────── 스캔 자르기 (매쓰플랫 학습지: 학생 1명 = 답안 표 1쪽 + 빈 쪽 + 문제 8쪽, 한 쪽 4문항) ─────────
def split(pdf, root, per=10, order=None, rot=None, start=1):      # order = {'b02': [0,1,2,3,6,7,4,5]} — 그 묶음만, 문제 쪽을 이 순서로 읽는다(스캔 때 장이 뒤바뀐 경우)
    d = fitz.open(pdf); DPI = 130
    assert len(d) % per == 0, '쪽수 %d 가 %d 의 배수가 아님 — --per 로 묶음 쪽수를 알려 주세요' % (len(d), per)
    def page(i):
        p = d[i]; p.set_rotation(((180 if rot is None else p.rotation + rot) + (0 if i % 2 == 0 else 180)) % 360)      # 양면 스캔: 뒷면은 앞면과 반대로 누워 있다      # 양면 스캔: 0부터 세어 짝수 쪽이 뒤집혀 있다
        pm = p.get_pixmap(dpi=DPI); return Image.frombytes('RGB', (pm.width, pm.height), pm.samples)
    for bi in range(len(d) // per):
        bn = 'b%02d' % (bi + start)
        if order and bn not in order: continue
        base = bi * per; out = os.path.join(root, bn); os.makedirs(out, exist_ok=True)
        page(base).save(out + '/sheet.jpg', quality=85); n = 0; fallback = 0
        for k, src in enumerate((order or {}).get(bn) or range(per - 2)):
            im = page(base + 2 + src); W, H = im.size; a = np.asarray(im)
            for ci, cx0 in enumerate([0, W // 2]):
                m = orange(a[:, cx0 + int(W * 0.02):cx0 + int(W * 0.105)]).sum(1)
                ys = np.where(m >= 3)[0]; ys = ys[(ys > H * (0.15 if k == 0 else 0.03)) & (ys < H * 0.90)]      # 첫 쪽 머리띠 · 쪽 아래 귀퉁이 주황 장식은 문항 번호가 아니다
                tops = [t[0] for t in runs(ys, H * 0.02) if t[1] - t[0] >= H * 0.006]
                last = k == per - 3
                want = 2 if (not last or ci == 0) else 0
                if len(tops) != want:
                    fallback += 1; t0 = int(H * (0.17 if k == 0 else 0.045)); tops = [t0, (t0 + int(H * 0.965)) // 2][:want]
                for j, y in enumerate(tops):
                    y0 = max(0, y - int(H * 0.012)); y1 = (tops[j + 1] - int(H * 0.012)) if j + 1 < len(tops) else int(H * 0.965)
                    n += 1; trim_bottom(im.crop((cx0, y0, cx0 + W // 2, y1))).save(out + '/q%02d.jpg' % n, quality=82)
        print(bn, '쪽', base + 1, '문항', n, ('· 번호를 못 찾아 반으로 자른 단 %d' % fallback) if fallback else '')

def heads(root):
    bs = sorted(glob.glob(os.path.join(root, 'b[0-9][0-9]'))); ims = []
    for b in bs:
        im = Image.open(b + '/sheet.jpg'); im = im.crop((0, 0, im.width, int(im.height * 0.16))); im.thumbnail((900, 400)); ims.append(im)
    s = Image.new('RGB', (900, sum(i.height + 6 for i in ims)), 'black'); y = 0
    for i in ims: s.paste(i, (0, y)); y += i.height + 6
    s.save(os.path.join(root, 'heads.jpg'), quality=80); print(os.path.join(root, 'heads.jpg'), len(ims), '묶음')

# ───────── 해설지 자르기 (2단, 문항 번호가 주황색 큰 숫자) ─────────
def sol(pdf, root, key):
    d = fitz.open(pdf); out = os.path.join(root, 'sets', key); os.makedirs(out, exist_ok=True); parts = []
    for pi, p in enumerate(d):
        pm = p.get_pixmap(dpi=150); im = Image.frombytes('RGB', (pm.width, pm.height), pm.samples); W, H = im.size; a = np.asarray(im)
        ytop = int(H * (0.185 if pi == 0 else 0.05)); ybot = int(H * 0.925)
        for cx0 in (0, W // 2):
            m = orange(a[:, cx0 + int(W * 0.03):cx0 + int(W * 0.13)]).sum(1); ys = np.where(m >= 3)[0]; ys = ys[(ys > ytop - 5) & (ys < ybot)]
            tops = [t[0] for t in runs(ys, H * 0.012) if H * 0.008 <= t[1] - t[0] <= H * 0.03]
            g = np.asarray(im.convert('L'))[:, cx0 + int(W * 0.12):cx0 + W // 2 - 4]
            if tops and tops[0] - ytop > H * 0.03 and (g[ytop:tops[0] - 8] < 150).sum() > 200 and parts:      # 앞 문항이 이 단으로 넘어온 부분
                parts[-1].append(im.crop((cx0, ytop, cx0 + W // 2, tops[0] - 8)))
            if not tops and parts and (g[ytop:ybot] < 150).sum() > 200:
                parts[-1].append(im.crop((cx0, ytop, cx0 + W // 2, ybot)))
            for j, y in enumerate(tops):
                y1 = tops[j + 1] - 8 if j + 1 < len(tops) else ybot
                parts.append([im.crop((cx0, max(0, y - 8), cx0 + W // 2, y1))])
    for n, ps in enumerate(parts, 1):
        ps = [trim_bottom(x, 14) for x in ps]; im = Image.new('RGB', (max(x.width for x in ps), sum(x.height for x in ps)), 'white'); y = 0
        for x in ps: im.paste(x, (0, y)); y += x.height
        im.save(out + '/s%02d.jpg' % n, quality=85)
    print(out, '해설', len(parts), '문항')

def pairs(root, b, key):
    bd = os.path.join(root, b); sd = os.path.join(root, 'sets', key); od = bd + '/pairs'; os.makedirs(od, exist_ok=True)
    qs = sorted(glob.glob(bd + '/q[0-9][0-9].jpg')); out = []
    def one(n):
        q = Image.open(bd + '/q%02d.jpg' % n).convert('RGB'); s = Image.open(sd + '/s%02d.jpg' % n).convert('RGB')
        q = q.resize((800, int(q.height * 800 / q.width))); s = s.resize((700, int(s.height * 700 / s.width)))
        im = Image.new('RGB', (1500, max(q.height, s.height)), 'white'); im.paste(q, (0, 0)); im.paste(s, (800, 0)); return im
    for i in range(1, len(qs) + 1, 2):
        ps = [one(n) for n in (i, i + 1) if n <= len(qs)]; im = Image.new('RGB', (1500, sum(p.height for p in ps) + 10), 'black'); y = 0
        for p in ps: im.paste(p, (0, y)); y += p.height + 10
        fn = od + '/p%02d.jpg' % i; im.save(fn, quality=80); out.append(fn)
    json.dump(dict(key=key), open(bd + '/set.json', 'w')); print(b, key, len(out), '장')

# ───────── 검산 + 책자 ─────────
def load(root, b):
    bd = os.path.join(root, b); key = json.load(open(bd + '/set.json'))['key']; sd = os.path.join(root, 'sets', key)
    R = json.load(open(bd + '/read.json', encoding='utf-8')); RB = json.load(open(sd + '/rubric.json', encoding='utf-8'))
    if R.get('score') is None:          # 답안 표에 점수가 안 적힌 경우: 서버 기록(틀린 문항이 같은 것) → 없으면 맞은 개수로 계산
        w = set(R['wrong']); hit = [s for s in RB.get('server', {}).values() if s.get('status') == '학습완료' and set(s['wrong']) == w]
        if not hit: hit = [s for s in RB.get('server', {}).values() if s.get('status') == '학습완료' and len(set(s['wrong']) ^ w) <= 2 and len(s['wrong']) == len(w)]
        n = len(RB['problems']); R['score'] = hit[0]['score'] if hit else round((n - len(w)) / n * 100)
        R.setdefault('unsure', []).insert(0, '답안 표에 점수가 없어 %s 점수 %d점을 씀' % ('서버 기록의' if hit else '맞은 개수로 계산한', R['score']))
    return bd, sd, key, R, RB

def verify(root, b):
    bd, sd, key, R, RB = load(root, b); err = []; warn = []
    probs = {p['no']: p for p in RB['problems']}; wrong = set(R['wrong']); items = {int(k): v for k, v in R['items'].items()}
    if set(items) != set(probs): err.append('문항 수가 다름: 읽은 %d · 학습지 %d' % (len(items), len(probs)))
    for n, p in sorted(probs.items()):
        it = items.get(n)
        if not it: continue
        mx = [s['max'] for s in p['steps']]; got = [s['got'] for s in it.get('steps', [])]
        if sum(mx) != 10: err.append('%d번 배점 합이 10이 아님' % n)
        if len(got) != len(mx): err.append('%d번 단계 수가 다름(%d/%d)' % (n, len(got), len(mx))); continue
        if any(g < 0 or g > m for g, m in zip(got, mx)): err.append('%d번 단계 점수가 배점을 넘음' % n)
        if not it.get('comment'): err.append('%d번 첨삭 글 없음' % n)
        if n in wrong:
            if it.get('reason') not in REASONS: err.append('%d번 틀린 이유가 정해진 낱말이 아님: %s' % (n, it.get('reason')))
            if not it.get('fix'): err.append('%d번 바른 풀이 없음' % n)
            if sum(got) == 10: warn.append('%d번 틀렸는데 서술형 10점' % n)
        else:
            if it.get('reason'): err.append('%d번 맞은 문항에 틀린 이유가 있음' % n)
            if sum(got) < 5: warn.append('%d번 맞았는데 서술형 %d점' % (n, sum(got)))
        for s, st in zip(it.get('steps', []), p['steps']):
            if s['got'] < st['max'] and not s.get('why'): warn.append('%d번 깎은 단계에 이유 없음' % n)
    # 서버 채점 기록과 대조 (있을 때만)
    srv = RB.get('server', {}); hit = [c for c, s in srv.items() if s.get('status') == '학습완료' and set(s['wrong']) == wrong]
    done = [c for c, s in srv.items() if s.get('status') == '학습완료']
    if hit:
        if srv[hit[0]]['score'] != R['score']: err.append('점수가 서버와 다름: 읽은 %s · 서버 %s' % (R['score'], srv[hit[0]]['score']))
        note = '서버 기록과 일치(%s)' % hit[0]
    else:
        near = sorted(done, key=lambda c: len(set(srv[c]['wrong']) ^ wrong))
        if near and len(set(srv[near[0]]['wrong']) ^ wrong) <= 3 and srv[near[0]]['score'] == R['score']:
            warn.append('서버 기록(%s)과 틀린 문항이 조금 다름: %s' % (near[0], sorted(set(srv[near[0]]['wrong']) ^ wrong))); note = '서버 기록과 비슷'
        else: note = '서버에 채점 기록 없음(종이 채점만)'
    for u in R.get('unsure', []): warn.append('글씨 확신 낮음: ' + str(u))
    return err, warn, note

def build(root, b, pdf=True):
    bd, sd, key, R, RB = load(root, b); err, warn, note = verify(root, b)
    print(b, R.get('student'), R.get('score'), '점 ·', note); [print('   ✗', e) for e in err]; [print('   △', w) for w in warn]
    json.dump(dict(err=err, warn=warn, note=note), open(bd + '/check.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if err: print('   → 오류가 있어 책자를 만들지 않음'); return False
    def b64(fn): return 'data:image/jpeg;base64,' + base64.b64encode(open(fn, 'rb').read()).decode()
    wrong = set(R['wrong']); items = []
    for p in RB['problems']:
        n = p['no']; it = R['items'][str(n)]; ok = n not in wrong; ws = sum(s['got'] for s in it['steps'])
        ans = p['answer']; ans = CIR[int(ans) - 1] if p['type'] == 'SINGLE_CHOICE' and ans.isdigit() and 1 <= int(ans) <= 5 else ans
        q = dict(no=n, ok=ok, ans=ans, kind='객관식' if p['type'] == 'SINGLE_CHOICE' else '단답형', concept=p.get('concept', ''), reason=None if ok else it['reason'],
                 comment=it['comment'], fix='' if ok else it.get('fix', ''), steps=[dict(t=st['t'], max=st['max'], got=s['got'], why=s.get('why', '')) for st, s in zip(p['steps'], it['steps'])])
        if not ok or ws < 10: q['img'] = b64(bd + '/q%02d.jpg' % n)
        if not ok: q['sol'] = b64(sd + '/s%02d.jpg' % n)
        items.append(q)
    D = dict(student=R['student'], grade=RB.get('grade', ''), title=RB['title'], date=R.get('date') or RB.get('date', ''), score=R['score'], lead=R['lead'], today=R['today'], units=RB['units'], items=items, nat=R.get('nat'), natv=R.get('natv') or 'B', brandTop=R.get('brandTop'), brandTitle=R.get('brandTitle'))
    h = open(os.path.join(HERE, 'book_template.html'), encoding='utf-8').read().replace('/*DATA*/', 'var D=' + json.dumps(D, ensure_ascii=False) + ';')
    open(bd + '/책자.html', 'w', encoding='utf-8').write(h)
    if pdf:
        name = '서술형첨삭_%s_%s' % (R['student'], RB['title'].replace(' ', ''))
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--print-to-pdf=' + os.path.abspath(bd + '/' + name + '.pdf'), 'file://' + os.path.abspath(bd + '/책자.html')], capture_output=True)
        doc = fitz.open(bd + '/' + name + '.pdf'); doc[0].get_pixmap(dpi=150).save(bd + '/' + name + '_표지.png'); print('   →', name + '.pdf', len(doc), '쪽')
    return True

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit()
    c = a[0]
    if c == 'split': split(a[1], a[2], int(a[a.index('--per') + 1]) if '--per' in a else 10, dict((x.split('=')[0], [int(v) for v in x.split('=')[1].split(',')]) for x in a[a.index('--order') + 1:]) if '--order' in a else None, int(a[a.index('--rot') + 1]) if '--rot' in a else None, int(a[a.index('--start') + 1]) if '--start' in a else 1)
    elif c == 'heads': heads(a[1])
    elif c == 'sol': sol(a[1], a[2], a[3])
    elif c == 'pairs': pairs(a[1], a[2], a[3])
    elif c == 'build': build(a[1], a[2], '--no-pdf' not in a)
    elif c == 'check':
        for bd in sorted(glob.glob(os.path.join(a[1], 'b[0-9][0-9]'))):
            if os.path.exists(bd + '/read.json'):
                e, w, n = verify(a[1], os.path.basename(bd)); print(os.path.basename(bd), n, '· 오류', len(e), '· 확인', len(w)); [print('   ✗', x) for x in e]; [print('   △', x) for x in w]
    else: print(__doc__)
