#!/usr/bin/env python3
# 🔎 개념 O/X 를 교과서 문제에서 뽑기 위한 그림 묶음 (원장 2026-12-01 「교과서를 바탕으로 · 나 방법」)
#   python3 sync/ox_tb_sheets.py <교과서 bid> <쪽 시작> <쪽 끝> <출력폴더> [최대 문항=72]
#   mf_textbook_<bid> 에서 그 쪽 범위 문제를 고른다: 객관식(고르기) 전부 + 1·2단계(개념 확인) 문제를 쪽마다 고르게.
#   → sheet_NN.png(4문항씩, 칸 머리 «#번호 p쪽») + manifest.json(번호 → 쪽·문항·정답·쪽 제목). 채팅 하위 에이전트가 읽고 O/X 문장을 만든다.
#   그림은 매쓰플랫 그림 서버(CDN)에서 받는다 — 0.25초씩 쉰다. 그림·묶음은 저장소에 올리지 않는다.
import os, sys, json, io, time, urllib.request, urllib.parse
from PIL import Image, ImageDraw, ImageFont
U = os.environ['SUPABASE_URL']; K = os.environ['SUPABASE_SERVICE_KEY']; H = {'apikey': K, 'Authorization': 'Bearer ' + K}
bid, p0, p1, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; CAP = int(sys.argv[5]) if len(sys.argv) > 5 else 72
os.makedirs(OUT, exist_ok=True)
r = urllib.request.Request(U + '/rest/v1/lumen_store?key=eq.mf_textbook_' + bid + '&select=value', headers=H); b = json.load(urllib.request.urlopen(r))[0]['value']
ptitle = {p['page']: p['title'] for p in b['pages']}
inr = [p for p in b['problems'] if p0 <= (p.get('page') or 0) <= p1 and p.get('pimg')]
choice = [p for p in inr if p['type'] in ('SINGLE_CHOICE', 'MULTIPLE_CHOICE')]
easy = [p for p in inr if p not in choice and (p.get('level') or 9) <= 2]
room = max(0, CAP - len(choice)); step = max(1, len(easy) // room) if room else 0
pick = choice + (easy[::step][:room] if room else [])
pick.sort(key=lambda p: (p['page'], str(p['no'])))
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception: F = ImageFont.load_default()
W = 760; man = []; cells = []
for i, p in enumerate(pick):
    try:
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(p['pimg'], headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())).convert('RGB')
    except Exception as e:
        print('skip', p['id'], e); continue
    time.sleep(0.25)
    if im.width > W: im = im.resize((W, int(im.height * W / im.width)))
    if im.height > 900: im = im.crop((0, 0, im.width, 900))
    c = Image.new('RGB', (W, im.height + 44), 'white'); d = ImageDraw.Draw(c); d.rectangle((0, 0, W, 40), fill=(13, 34, 64)); d.text((10, 5), '#%d  p%d' % (i + 1, p['page']), font=F, fill='white'); c.paste(im, (0, 44))
    cells.append(c); man.append({'n': i + 1, 'page': p['page'], 'no': p['no'], 'type': p['type'], 'level': p.get('level'), 'answer': p.get('answer'), 'pageTitle': ptitle.get(p['page'], ''), 'section': p.get('title', '')})
sheets = []
for s in range(0, len(cells), 4):
    g = cells[s:s + 4]; rows = [g[0:2], g[2:4]]; hs = [max([c.height for c in r] or [0]) for r in rows]
    sh = Image.new('RGB', (W * 2 + 12, sum(hs) + 12), (200, 205, 215)); y = 0
    for r, h in zip(rows, hs):
        x = 0
        for c in r: sh.paste(c, (x, y)); x += W + 12
        y += h + 12
    fn = os.path.join(OUT, 'sheet_%02d.png' % (s // 4 + 1)); sh.save(fn); sheets.append(fn)
json.dump({'bid': bid, 'title': b.get('title'), 'pages': [p0, p1], 'items': man, 'sheets': sheets}, open(os.path.join(OUT, 'manifest.json'), 'w'), ensure_ascii=False, indent=1)
print(b.get('title'), '범위', p0, p1, '문제', len(inr), '객관식', len(choice), '고른 것', len(man), '묶음', len(sheets))
