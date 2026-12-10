# -*- coding: utf-8 -*-
# 2026 소사고2 2학기 기말 미적분Ⅰ — 필기 없는 시험지(원본 배치 6쪽) 다시 조판 (2026-12-10, 원장님이 올린 필기된 원본 사진에서 옮김)
import sys, math
sys.path.insert(0,'/home/user/lumen-math/sync')
from haesol_fig import Plot
# 쓰는 법: python3 exam_build.py <출력.html>  →  node sync/exam_pdf.js <출력.html> <시험지.pdf>
OUT=sys.argv[1] if len(sys.argv)>1 else 'exam.html'
sq=math.sqrt

# ── 그림 (흑백) ──
# 7번
p=Plot((-4.6,4.8),(-1.6,3.6),W=250,aria='7번 그래프'); p.axes(o=False)
p.seg((-4.4,-1.2),(-2,1.2),color='#111',w=1.6)
p.fn(lambda x:0.45*x*x-0.6,-2,2,color='#111',w=1.6)
p.seg((2,3),(4.4,0.6),color='#111',w=1.6)
p.seg((-2,1.2),(-2,-0.3),color='#111',w=0.8,dash='3 3'); p.seg((2,1.2),(2,3),color='#111',w=0.8,dash='3 3')
p.dot(-2,1.2,color='#111',r=3,hollow=True); p.dot(2,1.2,color='#111',r=3,hollow=True)
p.dot(-2,-0.3,color='#111',r=3); p.dot(0,-0.6,color='#111',r=3); p.dot(2,3,color='#111',r=3)
F7=p.svg(230)
# 10번 — 가로등과 그림자
p=Plot((-0.8,6.4),(-0.6,4.6),W=270,aria='10번 그림')
p.seg((-0.6,0),(6.2,0),color='#111',w=1.6)
p.poly([(-0.12,0),(0.12,0),(0.12,4),(-0.12,4)],fill='#ddd',stroke='#111',w=1.2)
p.poly([(-0.3,4),(0.3,4),(0.22,4.25),(-0.22,4.25)],fill='#fff',stroke='#111',w=1.2)
p.seg((0,4),(5,0),color='#111',w=1.3)
p.poly([(2.92,0),(3.08,0),(3.08,1.3),(2.92,1.3)],fill='#333',stroke='#111',w=1)
p.poly([(3+0.14*math.cos(t/12*2*math.pi),1.45+0.14*math.sin(t/12*2*math.pi)) for t in range(13)],fill='#333',stroke='#111',w=1)
p.seg((-0.45,0),(-0.45,4),color='#111',w=1); p.text(-0.45,2,'4 m',dx=-4,dy=0,size=12,anchor='end')
p.seg((2.65,0),(2.65,1.6),color='#111',w=1); p.text(2.65,0.8,'1.6 m',dx=-4,dy=4,size=12,anchor='end')
p.seg((3.08,-0.05),(5,-0.05),color='#111',w=3)
F10=p.svg(250)
# 13번
_a=1.15
p=Plot((-2.8,2.9),(-0.8,4.7),W=240,aria='13번 그림'); p.axes()
p.poly([(-2,0),(2,0),(_a,4-_a*_a),(-_a,4-_a*_a)],fill='#bbb',stroke='#111',w=1.2)
p.fn(lambda x:-x*x+4,-2.25,2.25,color='#111',w=1.6)
for (x,y,t,dx,dy) in [(-2,0,'A',-6,-6),(2,0,'B',7,-6),(_a,4-_a*_a,'C',9,2),(-_a,4-_a*_a,'D',-9,2)]: p.text(x,y,t,dx=dx,dy=dy,size=12)
p.text(1.0,3.6,'y=−x²+4',dx=26,dy=-2,size=11,italic=True)
F13=p.svg(230)
# 18번
p=Plot((-0.6,4.9),(-5.6,5.4),W=220,aria='18번 그래프',ys=0.55); p.axes()
p.fn(lambda x:(x-1)**2*(x-4),-0.12,4.42,color='#111',w=1.6)
p.text(1,0,'1',dx=0,dy=-6,size=11); p.text(4,0,'4',dx=8,dy=-6,size=11)
p.text(3.3,3.6,'y=f(x)',dx=0,dy=0,size=12,italic=True)
F18=p.svg(200)

def ch5(*a):   # 다섯 보기 한 줄
    return '<div class="ch c5">'+''.join(f'<span>{"①②③④⑤"[i]} {x}</span>' for i,x in enumerate(a))+'</div>'
def ch3(*a):   # 세 칸 두 줄
    return '<div class="ch c3">'+''.join(f'<span>{"①②③④⑤"[i]} {x}</span>' for i,x in enumerate(a))+'</div>'
def Q(no,body,pt,choices='',fig='',space=0,extra=''):
    f=f'<div class="fig">{fig}</div>' if fig else ''
    return f'<div class="q" style="margin-bottom:{space}mm"><p><b class="n">{no}.</b> {body} <span class="pt">[{pt}점]</span></p>{extra}{f}{choices}</div>'

Qs={}
Qs[1]=Q(1,r'어느 지역의 기온을 측정하기 시작하여 \(x\)시간이 지난 후의 기온 \(f(x)\)℃를 $$f(x)=x^3-3x^2-9x+6\ \ (0\le x\le6)$$ 이라고 할 때, 기온 \(f(x)\)는 \(x=a\)의 좌우에서 감소하다가 증가한다. 이때 \(a\)의 값은?','4.4',ch5('\\(6\\)','\\(5\\)','\\(4\\)','\\(3\\)','\\(2\\)'),space=34)
Qs[2]=Q(2,r'정적분 \(\displaystyle\int_0^3(3x+1)(3x-1)\,dx-\int_0^3 9x^2\,dx\)의 값은?','4.4',ch5('\\(-3\\)','\\(-2\\)','\\(-1\\)','\\(2\\)','\\(3\\)'),space=34)
Qs[3]=Q(3,r'다항함수 \(f(x)\)에 대하여 $$\int f(x)\,dx=2x^3+3x+C\ (C\text{는 적분상수})$$ 일 때, \(f(-1)\)의 값은?','4.5',ch5('\\(3\\)','\\(5\\)','\\(7\\)','\\(9\\)','\\(11\\)'))
Qs[4]=Q(4,r'곡선 \(y=-x^2+2x\)와 \(x\)축으로 둘러싸인 도형의 넓이는?','4.5',ch5('\\(1\\)','\\(\\dfrac43\\)','\\(\\dfrac53\\)','\\(2\\)','\\(\\dfrac73\\)'),space=60)
Qs[5]=Q(5,r'수직선 위를 움직이는 점 P의 시각 \(t\)에서의 속도 \(v\)가 \(v=2t+3\)일 때, 시각 \(t=1\)에서 \(t=3\)까지 <u>점 P의 위치의 변화량</u>은?','4.6',ch5('\\(13\\)','\\(14\\)','\\(15\\)','\\(16\\)','\\(17\\)'))
Qs[6]=Q(6,r'곡선 \(y=x^3-5x^2+3x\)와 직선 \(y=k\)가 <u>서로 다른 세 점에서 만나도록</u> 하는 정수 \(k\)의 개수는?','4.6',ch5('\\(6\\)','\\(7\\)','\\(8\\)','\\(9\\)','\\(10\\)'),space=60)
Qs[7]=Q(7,r'함수 \(y=f(x)\)의 그래프가 다음과 같을 때, 극댓값의 개수를 \(a\), 극솟값의 개수를 \(b\)라 하자. \(2a-b\)의 값은?','4.7',ch5('\\(-2\\)','\\(-1\\)','\\(0\\)','\\(1\\)','\\(2\\)'),fig=F7)
Qs[8]=Q(8,r'함수 \(f(x)=x^3-3x^2+4\)에 대해 함수 \(g(x)=|f(x)|\)가 <u>증가하는 구간</u>인 것은?','4.8',ch3('\\((-\\infty,\\,-3)\\)','\\((-2,\\,-1)\\)','\\(\\left(-\\dfrac12,\\,0\\right)\\)','\\(\\left(\\dfrac12,\\,1\\right)\\)','\\(\\left(\\dfrac32,\\,2\\right)\\)'),space=60)
Qs[9]=Q(9,r'모든 실수 \(x\)에 대하여 부등식 \(\dfrac14x^4\ge k^3x-12\)가 성립하도록 하는 정수 \(k\)의 개수는?','4.9',ch5('\\(1\\)','\\(2\\)','\\(3\\)','\\(4\\)','\\(5\\)'))
Qs[10]=Q(10,r'다음 그림과 같이 키가 \(1.6\,\mathrm m\)인 사람이 높이가 \(4\,\mathrm m\)인 가로등 바로 밑에서 출발하여 일직선으로 \(3\,\mathrm{m/s}\)의 속도로 걸어갈 때, 이 사람의 그림자 길이가 늘어나는 속도는?','5.0',ch3('\\(1\\,\\mathrm{m/s}\\)','\\(1.5\\,\\mathrm{m/s}\\)','\\(2\\,\\mathrm{m/s}\\)','\\(2.5\\,\\mathrm{m/s}\\)','\\(3\\,\\mathrm{m/s}\\)'),fig=F10,space=40)
Qs[11]=Q(11,r'원점에서 동시에 출발하여 수직선 위를 움직이는 두 점 P와 Q의 시각 \(t\)에서의 속도를 각각 \(v_1,\ v_2\)라 할 때, \(v_1=3t^2-6t-5,\ v_2=-2t+10\)이라고 한다. 두 점 P와 Q가 출발한 후 다시 만나는 시각은?','5.1',ch5('\\(1\\)','\\(2\\)','\\(3\\)','\\(4\\)','\\(5\\)'))
Qs[12]=Q(12,r'두 곡선 \(y=9kx^2\)과 \(y=-\dfrac1{4k}x^2\) 및 직선 \(x=1\)로 둘러싸인 도형의 넓이가 최소일 때 양수 \(k\)의 값은?','5.2',ch5('\\(\\dfrac16\\)','\\(\\dfrac13\\)','\\(\\dfrac12\\)','\\(\\dfrac23\\)','\\(\\dfrac56\\)'),space=100)
Qs[13]=Q(13,r'다음 그림과 같이 곡선 \(y=-x^2+4\)와 \(x\)축과의 두 교점을 각각 A, B라 하자. \(x\)축과 이 곡선으로 둘러싸인 부분에 내접하고, 두 변 AB와 CD가 서로 평행한 사다리꼴 ABCD의 넓이가 최대가 될 때, 제1사분면 위의 <u>점 C의 \(x\)좌표</u>는?','5.3',ch5('\\(\\dfrac13\\)','\\(\\dfrac23\\)','\\(1\\)','\\(\\dfrac43\\)','\\(\\dfrac53\\)'),fig=F13)
Qs[14]=Q(14,r'함수 \(f(x)=x^3-3x\)에 대하여 \(x\)에 대한 방정식 \(f(x)+|f(x)|=k\)의 서로 다른 실근의 개수가 \(3\)이 되도록 하는 모든 정수 \(k\)의 값의 합은?','5.4',ch5('\\(6\\)','\\(7\\)','\\(8\\)','\\(9\\)','\\(10\\)'),space=60)
Qs[15]=Q(15,r'두 연속함수 \(f(x)\)와 \(g(x)\)가 모든 실수 \(x\)에 대하여 $$f(x)=2x+\int_0^2 g(x)\,dx,$$ $$g(x)=x^3-x^2\int_3^0 f(x)\,dx$$ 를 만족시킬 때, 정적분 \(\displaystyle\int_0^2\{f(x)+g(x)\}\,dx\)의 값은?','5.5',ch5('\\(-10\\)','\\(-8\\)','\\(-6\\)','\\(-4\\)','\\(-2\\)'))
Qs[16]=Q(16,r'최고차항의 계수가 \(1\)인 삼차함수 \(f(x)\)가 다음 조건을 만족시킬 때, \(f(4)\)의 값은?','5.6',extra='<div class="box">(가) 모든 실수 \\(x\\)에 대하여 \\(f(-x)=-f(x)\\)이다.<br>(나) 함수 \\(f(x)\\)의 극댓값은 \\(\\dfrac{3\\sqrt3}4\\)이다.</div>',choices=ch3('\\(43\\)','\\(46\\)','\\(49\\)','\\(52\\)','\\(55\\)'))
Qs[17]=Q(17,r'다항함수 \(f(x)\)가 모든 실수 \(x\)에 대하여 $$f(x)=x-\int_0^1|f(t)|\,dt$$ 를 만족시키고, \(f(1)>0\)이다. \(f\!\left(\dfrac{\sqrt2}2\right)\)의 값은?','5.7',ch3('\\(\\dfrac{\\sqrt2-1}2\\)','\\(\\dfrac{2-\\sqrt2}2\\)','\\(\\sqrt2-1\\)','\\(1-\\dfrac{\\sqrt2}4\\)','\\(\\sqrt2-\\dfrac12\\)'))
Qs[18]=Q(18,r'삼차함수 \(f(x)\)의 그래프가 그림과 같다. 함수 \(f(x)\)에 대하여 \(g(x)=\displaystyle\int_0^x\{f(t)-f^{\prime}(t)\}\,dt\)라고 하자. &lt;보기&gt;에서 옳은 것만을 있는 대로 고른 것은?','5.8',
  '<div class="box bogi"><div class="bt">&lt; 보 기 &gt;</div>ㄱ. \\(f(0)>g(0)\\)<br>ㄴ. 함수 \\(g(x)\\)는 \\(x=1\\)에서 극솟값을 갖는다.<br>ㄷ. \\(g(1)-g(-1)=-64\\)이면 \\(f(0)=-8\\)이다.</div>'+ch3('ㄴ','ㄷ','ㄱ, ㄴ','ㄱ, ㄷ','ㄴ, ㄷ'),fig=F18)
N1=r'<div class="q"><p><b class="n">[논술형 1]</b> 곡선 \(y=f(x)\) 위의 점 \((x,\,f(x))\)에서의 접선의 기울기가 \(9x^2-4x+4\)이다. 이 곡선이 점 \((-1,\,-3)\)을 지날 때, \(f(1)\)의 값을 구하고, 그 과정을 서술하시오. <span class="pt">[4.0점]</span></p></div>'
N2=r'<div class="q"><p><b class="n">[논술형 2]</b> 지면에서 지면과 수직으로 쏘아 올린 물체의 \(t\)초 후의 높이를 \(x\,\mathrm m\)라 할 때, \(x=30t-6t^2\)이라고 한다. 물음에 답하시오. (단, 물체의 크기는 생각하지 않는다.) <span class="pt">[총 6.0점]</span></p><p class="sub">1) 물체가 최고 높이에 도달할 때까지 걸린 시간과 그때의 높이를 구하고, 그 과정을 서술하시오. <span class="pt">[3.0점]</span></p><div style="height:88mm"></div><p class="sub">2) 물체가 지면에 다시 닿을 때까지 걸린 시간과 그때의 속도를 구하고, 그 과정을 서술하시오. <span class="pt">[3.0점]</span></p></div>'
NOTE='<div class="endbox"><b>※ 확인사항</b><br>○ 답안지의 해당란에 필요한 내용을 정확하게 기입(표기)했는지 확인하시오.</div><div class="endbox">시험 중 스마트기기 소지·활용은 중대한 부정행위에 해당하며, 당일 모든 과목의 시험 성적은 0점 처리되고, 퇴학 조치 될 수 있습니다.</div>'

HEAD='''<div class="cover">
 <div class="side">복<br>제<br>불<br>허</div>
 <div class="main">
  <div class="copy">시험문제의 저작권은 소사고등학교 및 관할 교육청에 있으며, 시험문제를 허락없이 무단으로 복제·전송할 경우, 저작권법에 따라 처벌될 수 있음.</div>
  <div class="title"><div class="g">고 2</div><div class="tt"><div class="t1">소사고등학교 2026학년도 2학기 2차 정기시험</div><div class="t2">미 적 분 Ⅰ</div></div></div>
  <table class="info"><tr><td class="h">실시일</td><td>12월 10일 목요일 1교시</td><td class="h" rowspan="2">문항 수</td><td class="h">선택형</td><td>1 ~ 18</td><td>90점</td><td class="h" rowspan="2">과목코드</td><td rowspan="2">03</td></tr>
  <tr><td class="h">이름</td><td></td><td class="h">논술형</td><td>1 ~ 2</td><td>10점</td></tr></table>
 </div></div>
<div class="guide">○ OMR 카드에 컴퓨터용 사인펜을 사용하여 기록 사항(학년, 반, 번호, 이름, 과목코드)을 정확히 쓰시오.<br>○ 선택형 문항은 물음에 알맞은 답을 골라 OMR 카드의 해당 번호란에 컴퓨터용 사인펜으로 바르게 표기하시오.<br>○ 논술형 문항은 OMR 논술형 답란에 검은색 볼펜을 사용하여 정확하게 쓰시오.</div>'''

def page(n,left,right,first=False):
    top=HEAD if first else '<div class="ph"><div class="g">고 2</div><div class="pt2">미적분 Ⅰ</div><div class="pn">'+str(n)+'</div></div>'
    return f'<section class="page">{top}<div class="cols"><div class="col">{left}</div><div class="col">{right}</div></div><div class="pf">{n} / 6</div></section>'

pages=[page(1,Qs[1]+Qs[2]+Qs[3],Qs[4]+Qs[5],True),page(2,Qs[6]+Qs[7],Qs[8]+Qs[9]),page(3,Qs[10]+Qs[11],Qs[12]+Qs[13]),
       page(4,Qs[14]+Qs[15],Qs[16]),page(5,Qs[17],Qs[18]),page(6,N1,N2+'<div style="flex:1"></div>'+NOTE)]

CSS='''
@page{size:A4;margin:0}
:root{--ink:#111;--ink-faint:#111;--ink-soft:#333;--line:#999;--paper:#fff;--bg:#fff}
*{box-sizing:border-box}
body{margin:0;background:#888;font-family:'Noto Serif KR',serif;color:#111}
.page{width:210mm;height:297mm;background:#fff;margin:8mm auto;padding:10mm 11mm 9mm;display:flex;flex-direction:column;page-break-after:always;break-after:page;position:relative}
@media print{body{background:#fff}.page{margin:0}}
.ph{display:grid;grid-template-columns:auto 1fr auto;align-items:center;border-bottom:1.6px solid #111;padding-bottom:2mm;margin-bottom:4mm}
.g{border:1.6px solid #111;border-radius:6mm;padding:.6mm 7mm;font:700 12pt 'Noto Sans KR',sans-serif}
.pt2{text-align:center;font:900 16pt 'Noto Sans KR',sans-serif}
.pn{font:italic 700 15pt serif}
.cols{flex:1;display:grid;grid-template-columns:1fr 1fr;min-height:0}
.col{padding:0 4.5mm;display:flex;flex-direction:column;min-width:0}
.col+.col{border-left:1px solid #111}
.q{font-size:10.3pt;line-height:1.75;margin-bottom:6mm}
.q p{margin:0 0 2mm;text-align:left;word-break:keep-all}
.q .n{font-family:'Noto Sans KR',sans-serif;font-size:11.5pt;margin-right:1mm}
.q .sub{margin-top:2mm}
.pt{white-space:nowrap}
.ch{display:grid;gap:1.6mm 2mm;margin-top:2mm;font-size:10.3pt}
.c5{grid-template-columns:repeat(5,1fr)}
.c3{grid-template-columns:repeat(3,1fr)}
.fig{display:flex;justify-content:center;margin:2mm 0}
.fig svg{max-width:100%;height:auto}
.box{border:1px solid #111;padding:2mm 3mm;margin:2mm 0;line-height:1.9}
.bogi{position:relative;margin-top:4mm;padding-top:3mm}
.bogi .bt{position:absolute;top:-2.6mm;left:50%;transform:translateX(-50%);background:#fff;padding:0 2mm;font-size:9.5pt}
.pf{text-align:center;font-size:9pt;margin-top:2mm}
.cover{display:grid;grid-template-columns:9mm 1fr;border:1.4px solid #111;margin-bottom:3mm}
.side{border-right:1.4px solid #111;display:flex;align-items:center;justify-content:center;text-align:center;font:500 11pt 'Noto Sans KR',sans-serif;line-height:1.6;color:#444}
.main{display:flex;flex-direction:column}
.copy{font-size:7pt;text-align:center;padding:1mm;border-bottom:1px solid #111;text-decoration:underline}
.title{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4mm;padding:2.5mm 5mm}
.tt{text-align:center}
.t1{font:700 15pt 'Noto Sans KR',sans-serif}
.t2{font:900 27pt 'Noto Sans KR',sans-serif;letter-spacing:.1em}
.info{width:100%;border-collapse:collapse;font:9pt 'Noto Sans KR',sans-serif}
.info td{border-top:1px solid #111;border-left:1px solid #111;padding:1mm 2mm;text-align:center}
.info td:first-child{border-left:0}
.info .h{background:#e6e6e6;font-weight:700}
.guide{border:1px solid #111;background:#eee;padding:2mm 3mm;font:9pt/1.6 'Noto Sans KR',sans-serif;margin-bottom:4mm}
.endbox{border:1px solid #111;padding:2.5mm 3mm;font-size:9.5pt;line-height:1.7;margin-top:3mm}
mjx-container[display=true]{margin:1.5mm 0!important}
'''
html=f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>2026 소사고2 2학기 기말 미적분Ⅰ 시험지</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&family=Noto+Serif+KR:wght@400;700&display=swap">
<script>window.MathJax={{tex:{{inlineMath:[['\\\\(','\\\\)']]}},svg:{{fontCache:'global'}},startup:{{pageReady:()=>MathJax.startup.defaultPageReady().then(()=>{{document.body.dataset.mj='done'}})}}}};</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js" async></script>
<style>{CSS}</style></head><body>{"".join(pages)}</body></html>'''
open(OUT,'w',encoding='utf-8').write(html); print('exam.html', len(html))
