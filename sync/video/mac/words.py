"""받아쓰기 낱말(낱말.srt: whisper-cli -ml 1 -sow -osrt)로 말 없는 구간과 조각 첫 말·끝 말을 본다.
  words.py 낱말.srt gaps 4            낱말 사이가 4초 이상 빈 곳
  words.py 낱말.srt 440 460 650 670   그 시각 사이의 낱말(시각 붙여서)
"""
import re,sys
def load(path):
    W=[]; s=open(path,encoding='utf-8').read()
    f=lambda t: sum(float(v)*m for v,m in zip(t.replace(',','.').split(':'),(3600,60,1)))
    for m in re.finditer(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n([^\n]*)',s):
        if m[3].strip(): W.append((f(m[1]),f(m[2]),m[3].strip()))
    return W
if __name__=='__main__':
    W=load(sys.argv[1])
    if sys.argv[2]=='gaps':
        for i in range(1,len(W)):
            g=W[i][0]-W[i-1][1]
            if g>=float(sys.argv[3]): print(f'{W[i-1][1]:.2f}→{W[i][0]:.2f} ({g:.1f}s)  …{" ".join(w[2] for w in W[max(0,i-4):i])} | {" ".join(w[2] for w in W[i:i+4])}')
    else:
        for a,b in zip(sys.argv[2::2],sys.argv[3::2]):
            print('--',a,b); print(' '.join(f'[{w[0]:.2f}]{w[2]}' for w in W if float(a)<=w[0]<=float(b)))
