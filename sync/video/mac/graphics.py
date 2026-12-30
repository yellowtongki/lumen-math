#!/usr/bin/env python3
"""강의 조각 위에 그래픽(제목 딱지·공식 상자·중요 표시·단원 표시)을 말 시점에 맞춰 얹는다.

  graphics.py 명세.py 편이름 입력.mov 출력.mov [--still 초,초,...]

명세.py 는 SPEC = {편이름: [항목, ...]} 을 담은 파이썬 파일. 항목:
  ('badge', 시작, 끝, 딱지글, 제목, 쪽[, 'low'])   칠판 왼쪽 아래 제목 딱지. 'low' = 화면이 글로 꽉 차 가릴 때 칠판 아래 벽 띠에 한 줄로
  ('box',   시작, 끝, 머리글, [(뜨는시각, 줄HTML), ...])  칠판 왼쪽 아래 공식 상자(줄이 차례로 뜸)
  ('star',  시작, 끝, 글)                          칠판 아래 벽 띠의 중요 표시
  ('chip',  시작, 끝, 번호, 글)                     칠판 아래 벽 띠의 단원 표시
  ('warn',  시작, 끝, 글, 'top'|'thin'|'corner'|'low')    「주의!」 폭발 딱지. 원장 결정(12/11): 오른쪽 위에 둔다 — top=위쪽이 비었을 때 가로로 길게, thin=위에 필기가 있을 때 맨 위 로고 줄에 얇고 길게(원장: 구석의 작은 딱지는 안 보인다 → corner 는 쓰지 않음), low=벽 띠(예비)
  ('card',  0, 0, 딱지글, 제목, [줄HTML, ...][, 과목])  끝 정리 카드(과목을 안 적으면 공통수학1)(마지막 장면을 5초 멈추고 띄움)
시각은 그 조각 기준 초. 그림은 크롬으로 그려 잘라서 ffmpeg overlay 로 얹는다(4K 다시 인코딩).
"""
import os, subprocess, sys, tempfile, importlib.util
import numpy as np

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
FF = '/opt/homebrew/bin/ffmpeg'
CSS = '''
html,body{margin:0;width:3840px;height:2160px;background:transparent;overflow:hidden;font-family:"Apple SD Gothic Neo",sans-serif;color:#fff}
i{font-family:"STIX Two Text","STIXGeneral","Times New Roman",serif;font-style:italic;font-weight:700;padding:0 2px}
.n{font-family:"Times New Roman",serif;font-weight:700}
.rt{display:inline-block;border-top:5px solid currentColor;line-height:.95;margin-left:-3px;padding:0 3px}
.fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.05;font-size:.82em;margin:0 6px}
.fr span:first-child{border-bottom:5px solid currentColor;padding:0 8px 2px}
.fr span:last-child{padding:2px 8px 0}
.wrap{position:absolute;left:150px;bottom:424px}
.tag{display:inline-block;background:#d9391e;font-weight:800;font-size:64px;padding:12px 30px;border-radius:12px 12px 0 0}
.ttl{background:#fff;color:#14251a;font-weight:800;font-size:92px;padding:22px 44px;border-radius:0 16px 16px 16px;box-shadow:0 10px 40px rgba(0,0,0,.45);white-space:nowrap}
.pg{color:#d9391e;margin-left:28px;font-size:70px}
.bl{position:absolute;left:150px;top:2010px;white-space:nowrap;display:flex;align-items:stretch;box-shadow:0 8px 30px rgba(0,0,0,.35);border-radius:14px;overflow:hidden}
.bl .tag{font-size:56px;padding:22px 30px 0;border-radius:0}
.bl .ttl{background:#14251a;color:#fff;font-size:76px;padding:14px 40px;border-radius:0;box-shadow:none}
.bl .pg{color:#ffd21f;font-size:60px}
.box{position:relative;background:rgba(12,26,18,.90);border:5px solid #f4c542;border-radius:26px;box-shadow:0 14px 50px rgba(0,0,0,.5);padding:50px 56px 30px;min-width:900px}
.kp{position:absolute;left:44px;top:-44px;background:#f4c542;color:#14251a;font-weight:800;font-size:54px;padding:10px 30px;border-radius:14px;white-space:nowrap}
.row{font-size:64px;font-weight:600;line-height:1.4;white-space:nowrap;margin:8px 0}
.row b{color:#ffe066;font-weight:700}
.row small{font-size:46px;color:#b9c9bd;font-weight:500}
.dot{color:#ff8a3d;margin-right:18px}
.low{position:absolute;left:150px;top:1856px;white-space:nowrap}
.star{display:inline-block;background:#d9391e;color:#fff;font-weight:800;font-size:84px;padding:18px 48px;border-radius:20px;border:6px solid #fff;box-shadow:0 10px 36px rgba(0,0,0,.4)}
.star em{color:#ffe066;font-style:normal;margin-right:18px}
.chip{display:inline-block;background:#1f5a3a;color:#fff;font-weight:800;font-size:64px;padding:14px 40px 14px 16px;border-radius:60px;box-shadow:0 8px 28px rgba(0,0,0,.3)}
.chip .no{display:inline-block;background:#fff;color:#1f5a3a;border-radius:50%;width:84px;height:84px;line-height:84px;text-align:center;margin-right:24px}

.wv{position:absolute;height:330px}
.wv svg{position:absolute;left:0;top:0}
.ju{position:absolute;left:62px;top:66px;transform:rotate(-6deg);font-weight:900;font-size:150px;color:#fff;letter-spacing:-4px;-webkit-text-stroke:14px #17150a;paint-order:stroke fill;white-space:nowrap}
.ju b{color:#ffe14a}
.tx{position:absolute;left:520px;top:104px;font-weight:900;font-size:92px;color:#17150a;white-space:nowrap;letter-spacing:-2px}
.tx u{text-decoration:none;color:#d9200c}
#F{position:absolute;left:0;top:0;width:3840px;height:2160px;background:rgba(8,18,12,.88)}
#F .tg{position:absolute;left:0;top:250px;width:3840px;text-align:center;font-size:76px;font-weight:800;color:#f4c542;letter-spacing:8px}
#F h1{position:absolute;left:0;top:370px;width:3840px;text-align:center;font-size:180px;margin:0;letter-spacing:-4px;white-space:nowrap}
#F .rows{position:absolute;left:0;top:740px;width:3840px;text-align:center}
#F .r{font-size:136px;font-weight:700;margin:0 0 64px;white-space:nowrap}
#F .r small{font-size:88px;color:#cfdcd3;font-weight:700;margin-right:56px;vertical-align:middle}
#F .r b{color:#ffe066;font-weight:700}
#F .r em{font-style:normal;color:#ff8a3d}
#F .ft{position:absolute;left:0;top:1830px;width:3840px;text-align:center;font-size:64px;color:#9fb3a5;font-weight:700}
#F .fr span:first-child{border-bottom-width:8px}
.wc{position:absolute;left:3150px;top:36px;width:650px}
.wc .bd{margin-top:110px;background:#ffd21f;border:11px solid #17150a;border-radius:20px;transform:rotate(-2deg);padding:172px 16px 22px;text-align:center;font-weight:900;font-size:66px;line-height:1.22;color:#17150a;letter-spacing:-2px;white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.wc .bd u{text-decoration:none;color:#d9200c}
.wc .bs{position:absolute;left:0;top:0;width:650px;height:330px;transform:scale(.8);transform-origin:50% 0}
.wc svg{position:absolute;left:95px;top:0}
.wc .ju{left:155px;top:62px;font-size:140px}
.h{visibility:hidden}
.ghost{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
'''

def I(s): return f'<i>{s}</i>'
def N(s): return f'<span class="n">{s}</span>'
def FR(a, b): return f'<span class="fr n"><span>{a}</span><span>{b}</span></span>'
def SQ(s): return f'<span class="n">√<span class="rt">{s}</span></span>'

def shot(html, out):
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
        f.write(f'<!doctype html><meta charset="utf-8"><style>{CSS}</style>{html}')
    subprocess.run([CHROME, '--headless=new', '--hide-scrollbars', '--default-background-color=00000000',
                    '--window-size=3840,2160', f'--screenshot={out}', 'file://' + f.name],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    os.unlink(f.name)
    raw = subprocess.check_output([FF, '-v', 'error', '-i', out, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'])
    al = np.frombuffer(raw, np.uint8).reshape(2160, 3840, 4)[:, :, 3]
    ys, xs = np.where(al.max(1) > 0)[0], np.where(al.max(0) > 0)[0]
    pad = 60
    bb = (max(0, xs[0] - pad), max(0, ys[0] - pad), min(3840, xs[-1] + pad), min(2160, ys[-1] + pad))
    subprocess.run([FF, '-v', 'error', '-y', '-i', out, '-vf', f'crop={bb[2]-bb[0]}:{bb[3]-bb[1]}:{bb[0]}:{bb[1]}', out + '.c.png'], check=True)
    os.replace(out + '.c.png', out)
    return bb[0], bb[1]

def layers(items, tmp):
    """[(png, x, y, 시작, 끝)]"""
    L = []; k = 0
    def add(html, a, b):
        nonlocal k
        p = os.path.join(tmp, f'l{k:02d}.png'); k += 1
        x, y = shot(html, p); L.append((p, x, y, a, b))
    for it in items:
        kind, a, b = it[0], it[1], it[2]
        if kind == 'badge' and len(it) > 6 and it[6] == 'low':
            add(f'<div class="bl"><span class="tag">{it[3]}</span><div class="ttl">{it[4]}<span class="pg">{it[5]}</span></div></div>', a, b)
        elif kind == 'badge':
            add(f'<div class="wrap"><div><span class="tag">{it[3]}</span></div><div class="ttl">{it[4]}<span class="pg">{it[5]}</span></div></div>', a, b)
        elif kind == 'star':
            add(f'<div class="low"><span class="star"><em>★</em>{it[3]}</span></div>', a, b)
        elif kind == 'chip':
            add(f'<div class="low"><span class="chip"><span class="no">{it[3]}</span>{it[4]}</span></div>', a, b)
        elif kind == 'warn' and len(it) >= 5 and it[4] == 'corner':
            add(f'''<div class="wc"><div class="bd">{it[3]}</div><div class="bs"><svg width="460" height="330"><polygon id="b1" fill="#e0260f" stroke="#17150a" stroke-width="12" stroke-linejoin="round"/></svg><div class="ju">주의<b>!</b></div></div></div>
<script>let pts=[];const cx=215,cy=165;for(let k=0;k<28;k++){{const a=k/28*Math.PI*2,r=k%2?150:215+((k*37)%5)*9;pts.push((cx+r*1.05*Math.cos(a)).toFixed(0)+','+(cy+r*0.72*Math.sin(a)).toFixed(0))}}
document.getElementById('b1').setAttribute('points',pts.join(' '));</script>''', a, b)
        elif kind == 'warn':
            x, y = (1930, 50) if (len(it) < 5 or it[4] == 'top') else (130, 1815)
            thin = len(it) >= 5 and it[4] == 'thin'
            if thin: x, y = 1930, 26
            st = ';transform:scale(.66);transform-origin:0 0' if thin else ''
            tx = ' style="font-size:128px;top:84px"' if thin else ''
            add(f'''<div class="wv" style="left:{x}px;top:{y}px{st}"><svg id="sv" width="1900" height="330"><polygon id="bd" fill="#ffd21f" stroke="#17150a" stroke-width="12" stroke-linejoin="round"/><polygon id="b1" fill="#e0260f" stroke="#17150a" stroke-width="12" stroke-linejoin="round"/></svg><div class="ju">주의<b>!</b></div><div class="tx" id="tx"{tx}>{it[3]}</div></div>
<script>let pts=[];const cx=215,cy=165;for(let k=0;k<28;k++){{const a=k/28*Math.PI*2,r=k%2?150:215+((k*37)%5)*9;pts.push((cx+r*1.05*Math.cos(a)).toFixed(0)+','+(cy+r*0.72*Math.sin(a)).toFixed(0))}}
document.getElementById('b1').setAttribute('points',pts.join(' '));const w=520+document.getElementById('tx').offsetWidth+90;
document.getElementById('sv').setAttribute('width',w+20);document.getElementById('bd').setAttribute('points',`330,60 ${{w}},40 ${{w-40}},290 330,270`);</script>''', a, b)
        elif kind == 'card':
            rows = ''.join(f'<div class="r">{h}</div>' for h in it[5])
            add(f'<div id="F"><div class="tg">{it[3]}</div><h1>{it[4]}</h1><div class="rows">{rows}</div><div class="ft">루멘수학 · {it[6] if len(it) > 6 else "공통수학1"}</div></div>', a, b)
        elif kind == 'box':
            rows = it[4]
            def page(show):
                r = ''.join(f'<div class="row{"" if j == show else " h"}">{h}</div>' for j, (_, h) in enumerate(rows))
                if show < 0:
                    return f'<div class="wrap"><div class="box"><div class="kp">{it[3]}</div>{r}</div></div>'
                return f'<div class="wrap"><div class="box ghost"><div class="kp h">{it[3]}</div>{r}</div></div>'
            add(page(-1), a, b)
            for j, (t, _) in enumerate(rows): add(page(j), max(t, a + 0.2), b)
    return L

def main():
    specf, name, src, dst = sys.argv[1:5]
    still = [float(x) for x in sys.argv[6].split(',')] if len(sys.argv) > 6 and sys.argv[5] == '--still' else None
    sp = importlib.util.spec_from_file_location('spec', specf); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    items = m.SPEC[name]
    dur = float(subprocess.check_output(['/opt/homebrew/bin/ffprobe', '-v', '0', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
    card = any(it[0] == 'card' for it in items); HOLD = 5.0
    items = [(it[0], dur + 0.3, dur + HOLD, *it[3:]) if it[0] == 'card' else it for it in items]
    tmp = tempfile.mkdtemp()
    L = layers(items, tmp)
    if card: dur += HOLD + 0.5
    cmd = [FF, '-v', 'error', '-y', '-i', src]
    g = ''; prev = '[0:v]'
    if card: g = f'[0:v]tpad=stop_mode=clone:stop_duration={HOLD}[v0];[0:a]apad=pad_dur={HOLD}[a];'; prev = '[v0]'
    for i, (p, x, y, a, b) in enumerate(L, 1):
        b = min(b, dur - 0.5)
        cmd += ['-loop', '1', '-framerate', '30', '-t', f'{b + 1:.2f}', '-i', p]
        g += f"[{i}:v]format=rgba,fade=t=in:st={a}:d=0.4:alpha=1,fade=t=out:st={b}:d=0.4:alpha=1[l{i}];"
        g += f"{prev}[l{i}]overlay=x={x}:y='{y}+if(lt(t,{a + 0.4}),({a + 0.4}-t)*150,0)':enable='between(t,{a},{b + 0.4})':eof_action=pass[v{i}];"
        prev = f'[v{i}]'
    g = g.rstrip(';')
    if still:
        g = g.replace(f'[0:a]apad=pad_dur={HOLD}[a];', '')   # 장면만 뽑을 때는 소리 줄기를 쓰지 않는다
        for t in still:
            subprocess.run(cmd + ['-filter_complex', g + f';{prev}trim=start={t},setpts=PTS-STARTPTS,scale=960:-1[o]', '-map', '[o]', '-frames:v', '1', f'{dst}_{int(t):04d}.jpg'], check=True)
        return
    if card:
        cmd += ['-filter_complex', g, '-map', prev, '-map', '[a]', '-t', f'{dur - 0.5:.2f}', '-c:a', 'aac', '-b:a', '192k', '-c:v', 'hevc_videotoolbox', '-b:v', '22M', '-maxrate', '30M',
            '-g', '28', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-colorspace', 'bt709', '-movflags', '+faststart', dst]
    else:
        cmd += ['-filter_complex', g, '-map', prev, '-map', '0:a', '-c:a', 'copy', '-c:v', 'hevc_videotoolbox', '-b:v', '22M', '-maxrate', '30M',
            '-g', '28', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-colorspace', 'bt709', '-movflags', '+faststart', dst]
    subprocess.run(cmd, check=True); print('ok', name, len(L))

if __name__ == '__main__':
    main()
