import datetime as D,json
d=D.date
HOL={d(2026,12,25):"성탄절",d(2027,1,1):"신정",d(2027,2,6):"설 연휴",d(2027,2,7):"설날",d(2027,2,8):"설 연휴",d(2027,2,9):"대체공휴일",d(2027,3,1):"삼일절",d(2027,5,1):"노동절",d(2027,5,3):"대체공휴일",d(2027,5,5):"어린이날",d(2027,5,13):"부처님오신날",d(2027,6,6):"현충일"}
BRK=(d(2026,12,31),d(2027,1,3))
CL=[("월수금반",(0,2,4),12,d(2026,12,2),1,{}),
    ("화목토반",(1,3,5),12,d(2026,12,3),1,{}),
    ("화목반 (초등)",(1,3),8,d(2026,11,26),1,{d(2026,12,24):"초등부 방학",d(2026,12,29):"초등부 방학"}),
    ("월수금토반",(0,2,4,5),16,d(2026,11,27),0,{})]
months=[(2026,12)]+[(2027,m) for m in range(1,7)]
out={}
for name,days,N,cs,par,extra in CL:
  x=cs;i=0;info={}
  while x<=d(2027,6,30):
    if x.weekday() in days and x not in HOL and not(BRK[0]<=x<=BRK[1]) and x not in extra:
      info[x.isoformat()]=(i//N+par)%2;i+=1
    x+=D.timedelta(1)
  out[name]={"days":info,"extra":{k.isoformat():v for k,v in extra.items()}}
json.dump({"cls":out,"hol":{k.isoformat():v for k,v in HOL.items()}},open("data.json","w"),ensure_ascii=False)
