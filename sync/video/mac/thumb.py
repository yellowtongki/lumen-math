#!/usr/bin/env python3
"""채널 기존 모양(intro_maker.html)과 같은 썸네일을 명령 한 줄로 만든다. 1280x720 PNG.

  python thumb.py 과목 제목 부제 색 결과.png
  예) python thumb.py 공통수학1 "복잡한 식의 인수분해" "p65 261128" sunset out.png
  색: navy(미적분1) teal(공통수학2) slate(중등) sunset violet rose

intro_maker.html 과 다른 점: 제목이 길어도 과목 칩과 겹치지 않게 아래로 밀고, 넘치면 글씨를 줄인다.
"""
import json, subprocess, sys, os, tempfile
course, title, sub, theme, out = sys.argv[1:6]
here = os.path.dirname(os.path.abspath(__file__))
html = open(os.path.join(here, 'thumb_template.html'), encoding='utf-8').read()
html = html.replace('/*STATE*/', json.dumps(dict(course=course, title=title, sub=sub, theme=theme), ensure_ascii=False))
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, 't.html'); open(p, 'w', encoding='utf-8').write(html)
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new', '--disable-gpu',
                    '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1280,720',
                    f'--user-data-dir={d}/prof', f'--screenshot={os.path.abspath(out)}', 'file://' + p],
                   capture_output=True, timeout=60)
print(out, os.path.getsize(out))
