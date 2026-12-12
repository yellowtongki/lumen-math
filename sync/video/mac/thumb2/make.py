import json, subprocess, urllib.parse, os, sys
here=os.path.dirname(os.path.abspath(__file__)); out=sys.argv[1]; os.makedirs(out,exist_ok=True)
S='공통수학1'; U='이차방정식'
J=[('공수1 (개념) 이차방정식의 근과 계수의 관계 p119 261210',dict(kind='T',subj=S,unit='Ⅱ. 방정식과 부등식 · 이차방정식',title='근과 계수의<br>관계',sub='두 근의 합과 곱',page='119')),
('공수1 필수09 근과 계수의 관계를 이용하여 식의 값 구하기 p122 261210',dict(kind='P',subj=S,unit=U,label='필수예제',no='09',title='근과 계수의<br>관계로<br>식의 값 구하기',page='122')),
('공수1 필수10·11 미정계수 구하기 · 두 근 사이의 관계 p123 261210',dict(kind='P',subj=S,unit=U,label='필수예제',no='10·11',title='미정계수 구하기<br>두 근 사이의 관계',fs=84,top=200,page='123')),
('공수1 필수12·13 두 수를 근으로 하는 이차방정식 · 이차식의 인수분해 p125 261210',dict(kind='P',subj=S,unit=U,label='필수예제',no='12·13',title='두 수를 근으로 하는<br>이차방정식<br>이차식의 인수분해',fs=76,page='125')),
('공수1 발전14 이차방정식 f(x)=0과 f(ax+b)=0의 관계 p126 261210',dict(kind='P',subj=S,unit=U,label='발전예제',no='14',title='<i style="font-family:STIX Two Text,Times New Roman">f</i>(<i style="font-family:STIX Two Text,Times New Roman">x</i>)=0과<br><i style="font-family:STIX Two Text,Times New Roman">f</i>(<i style="font-family:STIX Two Text,Times New Roman">ax+b</i>)=0의<br>관계',fs=88,page='126')),
('공수1 필수15 이차방정식의 켤레근의 성질 p127 261210',dict(kind='P',subj=S,unit=U,label='필수예제',no='15',title='이차방정식의<br>켤레근의 성질',fs=96,top=200,page='127'))]
for n,d in J:
    u='file://'+urllib.parse.quote(here+'/tpl.html')+'#'+urllib.parse.quote(json.dumps(d,ensure_ascii=False))
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--hide-scrollbars','--window-size=1280,720',f'--screenshot={out}/{n}.png',u],stderr=subprocess.DEVNULL,check=True)
    print('ok',n)
