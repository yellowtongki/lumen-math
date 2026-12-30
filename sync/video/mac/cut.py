"""통째 편집본을 조각으로 자른다(화면은 다시 만들지 않고 복사).
  cut.py 통째.mov 조각.tsv 출력폴더
조각.tsv 한 줄 = 제목<TAB>시작초<TAB>끝초 (원본 시각). 제목이 파일 이름이 된다.
화면은 시작보다 앞선 키프레임에서 자르고, 그 사이 소리는 끈다. 출력폴더에 나눈지점.json 을 남긴다.
"""
import subprocess, json, os, sys
FF='/opt/homebrew/bin/ffmpeg'; FP='/opt/homebrew/bin/ffprobe'
base,tsv,out=sys.argv[1:4]; os.makedirs(out,exist_ok=True)
K=[float(x) for x in subprocess.run([FP,'-v','error','-select_streams','v:0','-skip_frame','nokey','-show_entries','frame=pts_time','-of','csv=p=0',base],capture_output=True,text=True).stdout.split()]
rec=[]
for line in open(tsv,encoding='utf-8'):
    if not line.strip(): continue
    name,s,e=line.rstrip('\n').split('\t'); s,e=float(s),float(e)
    k=max(x for x in K if x<=s+1e-6); m=round(s-k,3); o=f'{out}/{name}.mov'
    af=f"volume=enable='lt(t,{m})':volume=0" if m>0.02 else 'anull'
    subprocess.run([FF,'-v','error','-y','-ss',f'{k:.6f}','-to',f'{e}','-i',base,'-c:v','copy','-tag:v','hvc1','-af',af,'-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',o],check=True)
    d=float(subprocess.run([FP,'-v','error','-show_entries','format=duration','-of','csv=p=0',o],capture_output=True,text=True).stdout)
    rec.append(dict(title=name,key=k,start=s,end=e,mute=m,dur=round(d,2))); print(f'{int(d//60)}:{int(d%60):02d}',name)
json.dump(dict(base=os.path.basename(base),pieces=rec),open(out+'/나눈지점.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
