"""조각 안에서 수업과 상관없는 장면을 빼되, 그 사이의 말은 살린다(멈춘 화면으로 채움).
  splice.py 통째_보정본.mov 결과.mov 시작 끝 화면빼기시작 화면빼기끝 말살리기시작 말살리기끝 정지화면 [필터파일]

화면:  [시작 ~ 화면빼기시작] + [정지화면 시각의 한 장면을 (말살리기끝 - 말살리기시작)초 동안] + [화면빼기끝 ~ 끝]
소리:  [시작 ~ 화면빼기시작] + [말살리기시작 ~ 말살리기끝] + [화면빼기끝 ~ 끝]
  말을 하나도 안 살리려면 말살리기시작 = 말살리기끝 으로 준다.
  필터파일은 "[0:v]…[v]" 꼴(자르기·제목 줄 덮기). 다시 인코딩하므로 통째본(full_y)에서 바로 만든다.
"""
import subprocess, sys
FF = '/opt/homebrew/bin/ffmpeg'
src, out = sys.argv[1:3]
S, E, v0, v1, a0, a1, fz = map(float, sys.argv[3:10])
flt = open(sys.argv[10], encoding='utf-8').read().strip() if len(sys.argv) > 10 else '[0:v]null[v]'
n = round((a1 - a0) * 30); a0 = a1 - n / 30          # 정지 화면 길이를 프레임 수에 맞춘다
cmd = [FF, '-v', 'error', '-y',
       '-ss', f'{S}', '-t', f'{v0 - S}', '-i', src,          # 0 앞부분(화면+소리)
       '-ss', f'{fz}', '-t', '0.2', '-i', src,               # 1 정지 화면
       '-ss', f'{v1}', '-t', f'{E - v1}', '-i', src,         # 2 뒷부분(화면+소리)
       '-ss', f'{a0}', '-t', f'{a1 - a0}', '-i', src]        # 3 살리는 말
if n > 0:
    g = (f'[1:v]trim=end_frame=1,loop=loop={n - 1}:size=1:start=0,setpts=N/30/TB[f];'
         f'[0:v]setpts=PTS-STARTPTS[a];[2:v]setpts=PTS-STARTPTS[b];[a][f][b]concat=n=3:v=1:a=0[cat];'
         f'[0:a][3:a][2:a]concat=n=3:v=0:a=1[au];')
else:
    g = ('[0:v]setpts=PTS-STARTPTS[a];[2:v]setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[cat];'
         '[0:a][2:a]concat=n=2:v=0:a=1[au];')
g += flt.replace('[0:v]', '[cat]', 1)
cmd += ['-filter_complex', g, '-map', '[v]', '-map', '[au]', '-r', '30',
        '-c:v', 'hevc_videotoolbox', '-b:v', '22M', '-maxrate', '30M', '-g', '28', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
print('정지 화면', n, '장 ·', out)
