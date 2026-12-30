# -*- coding: utf-8 -*-
"""
기출 해설집 «부품» 만들기 도우미  (2026-10-28)
──────────────────────────────────────────────
docs/exam_reports/<코드>/parts/qNN.html 한 문항씩을 같은 모양으로 찍어 낸다.
(작업 환경이 바뀌면 임시 폴더의 도우미가 사라져서 저장소로 옮겼다)

  import sys; sys.path.insert(0, 'sync'); from haesol_parts import *
  Q[1] = sec(1, r'제목 <b>강조</b>', r'난이도 3 · 4점', r'단원 · 유형',
             ps(r'문제 \(x\)…<br>① … ⑤ …') +
             step(r'1단계 — …', P(r'설명') + M(r'x=1')) +
             res(r'\(1\ \Rightarrow\) ①') + miss(r'자주 하는 실수'))
  write_parts(OUT, Q)

규칙(앱의 hsParse·haesol_upload.js 가 읽는 모양):
  · 정답 = 마지막 .val 안의 마지막 ①~⑤ (서술형은 글 그대로)
  · 킬러 = section class "sol killer" + 배지에 「킬러」, 주의 = 배지에 「오류·부족·미비」
  · 배지: 「난이도 N · X점」 / 「난이도 N · 킬러 · X점」 / 「난이도 N · 서술형 X점」
  · 문자열은 모두 r'…' (그냥 '…' 이면 \t 가 탭으로 바뀌어 \triangle 이 깨진다)
"""
import html as _html
import os

__all__ = ['sec', 'ps', 'step', 'P', 'M', 'res', 'miss', 'cond', 'aside', 'warn',
           'figure', 'tbl', 'grading', 'write_parts',
           'ME', 'chk', 'alt', 'anstable', 'V2_CSS']


def ps(t):
    return f'      <div class="pstate">{t}</div>\n'


def P(t):
    return f'        <p>{t}</p>\n'


def M(t):
    return f'        <div class="mathrow">$${t}$$</div>\n'


def step(label, inner, color=''):
    c = f' {color}' if color else ''
    return (f'      <div class="step">\n'
            f'        <span class="step-lab{c}"><span class="dot"></span>{label}</span>\n'
            f'{inner}      </div>\n')


def cond(rows):
    r = ''.join(f'<div class="row"><span class="lab">{a}</span><span>{b}</span></div>' for a, b in rows)
    return f'        <div class="cond">{r}</div>\n'


def res(v):
    return f'      <div class="result"><span class="lab">정답</span><span class="val">{v}</span></div>\n'


def miss(t):
    return f'      <div class="miss"><b>가장 잦은 실수</b> {t}</div>\n'


def aside(t):
    return f'        <p class="aside">{t}</p>\n'


def warn(title, t):
    return f'      <div class="warn"><div class="t">⚠️ {title}</div><p>{t}</p></div>\n'


def grading(rows):
    """서술형 채점 기준 (예시)"""
    return step(r'채점 기준 (예시)', cond(rows))


def figure(svg, cap=''):
    c = f'\n        <div class="fig-cap">{cap}</div>' if cap else ''
    return f'      <div class="fig-frame">\n        {svg}{c}\n      </div>\n'


def tbl(head, rows):
    h = '<tr>' + ''.join(f'<th>{c}</th>' for c in head) + '</tr>'
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'        <div style="overflow-x:auto"><table class="calc">{h}{b}</table></div>\n'


def sec(no, title, badge, kind, body, killer=False):
    red = ' red' if (killer or any(w in badge for w in ('오류', '부족', '미비'))) else ''
    cls = 'sol killer' if killer else 'sol'
    return (f'  <section class="{cls}" id="q{no}">\n'
            f'    <div class="sol-head">\n'
            f'      <span class="sol-k{red}">{no}</span>\n'
            f'      <div>\n'
            f'        <div class="sol-title">{title}</div>\n'
            f'        <div class="sol-kind"><span class="dbadge{red}">{badge}</span> {kind}</div>\n'
            f'      </div>\n'
            f'    </div>\n'
            f'    <div class="sol-body">\n'
            f'{body}'
            f'    </div>\n'
            f'  </section>\n')


def write_parts(out_dir, Q):
    os.makedirs(out_dir, exist_ok=True)
    bad = []
    for no, h in Q.items():
        if any(ch in h for ch in '\x07\x08\x09\x0b\x0c'):
            bad.append(no)
        with open(os.path.join(out_dir, f'q{no:02d}.html'), 'w', encoding='utf-8') as f:
            f.write(h)
    if bad:
        raise SystemExit(f'제어 문자(탭 등)가 든 문항: {bad} — r\'…\' 로 쓰세요')
    return len(Q)


# ───────── 2판 형식 (2026-11-30 — 서울 기출 해설과 견주어 보강) ─────────
#   · ME(식, '㉠')    — 번호 붙은 식. 뒤에서 「㉠에 대입」처럼 부른다
#   · chk(글)         — ✔ 조건 확인 줄 (자연수·정의역·등호 조건·검산)
#   · alt(제목, 내용) — 💡 다른 풀이 (킬러·빠른 풀이)
#   · anstable(목록)  — 표지의 «정답 한눈에» 표. 목록은 [(번호, 정답, 킬러?)]
#   · V2_CSS          — 위 블록들의 모양. head.html 의 </style> 앞에 한 번 넣는다
def ME(t, tag):
    return f'        <div class="mathrow eqn">$${t}$$<span class="eqtag">{tag}</span></div>\n'


def chk(t):
    return f'        <p class="chk">✔ {t}</p>\n'


def alt(title, inner):
    return (f'      <div class="alt">\n        <div class="t">💡 다른 풀이 — {title}</div>\n'
            f'{inner}      </div>\n')


def anstable(rows):
    cells = ''.join(f'<a href="#q{n}" class="{"k" if k else ""}"><span>{n}</span><b>{a}</b></a>' for n, a, k in rows)
    return f'  <div class="anstbl" aria-label="정답 한눈에"><div class="h">정답 한눈에</div><div class="g">{cells}</div></div>\n'


V2_CSS = """
/* ── 2판 블록 (번호 식·조건 확인·다른 풀이·정답표) ── */
.mathrow.eqn{position:relative;padding-right:30px}
.eqtag{position:absolute;right:2px;top:50%;transform:translateY(-50%);font-weight:700;color:var(--indigo);font-size:15px}
.sol-body .chk,.chk{color:var(--green);font-weight:600;margin:6px 0}
.alt{border:1.5px dashed var(--line);border-radius:12px;padding:10px 14px;margin:14px 0 6px;background:var(--paper)}
.alt .t{font-weight:700;color:var(--indigo-ink);margin-bottom:6px}
.anstbl{margin:0 0 18px;border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:var(--paper)}
.anstbl .h{font-weight:700;margin-bottom:8px}
.anstbl .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px}
.anstbl a{display:flex;flex-direction:column;align-items:center;padding:4px 0;border-radius:8px;text-decoration:none;color:var(--ink);background:var(--ground)}
.anstbl a span{font-size:11px;color:var(--ink-soft)}
.anstbl a b{font-size:15px}
.anstbl a.k b{color:var(--red)}
@media print{.anstbl a{background:none;border:1px solid var(--line)}}
"""


# ───────── 휴대폰 폭(390) 자동 줄바꿈 (2026-12-04) ─────────
#   긴 식을 «,\quad» · «\ \Rightarrow\ » · «\quad(» 앞과 두 번째 «=» 앞에서 gathered 로 나눈다.
#   쓰는 법:  from haesol_parts import use_autosplit; M, ME = use_autosplit()
def _top_eq(t):
    d = 0; out = []
    for i, ch in enumerate(t):
        if ch in '{(': d += 1
        elif ch in '})': d -= 1
        elif ch == '=' and d == 0 and t[i - 1:i] not in ('\\', '<', '>'): out.append(i)
    return out


def autosplit(t, limit=22, line=26):
    if 'gathered' in t or len(t) < limit:
        return t
    u = (t.replace(r',\quad ', r'\\[4pt]').replace(r',\quad', r'\\[4pt]')
          .replace(r'\quad(', r'\\[4pt](').replace(r'\ \Rightarrow\ ', r'\\[4pt]\Rightarrow\ '))
    out = []
    for ln in u.split(r'\\[4pt]'):
        if len(ln) > line:
            eq = [i for i in _top_eq(ln) if i >= 3]
            if len(eq) >= 2:
                eq = eq[1:] if len(ln[:eq[0]]) < 10 else eq
            prev = 0
            for k in eq:
                out.append(ln[prev:k]); prev = k
            ln = ln[prev:]
        out.append(ln)
    u = r'\\[4pt]'.join(x for x in out if x)
    return r'\begin{gathered}' + u + r'\end{gathered}' if u != t else t


def use_autosplit():
    return (lambda t: M(autosplit(t))), (lambda t, tag: ME(autosplit(t), tag))
