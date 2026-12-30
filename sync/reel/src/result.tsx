import React from 'react';
import {
  AbsoluteFill, Composition, Img, Sequence, interpolate, registerRoot, spring,
  staticFile, useCurrentFrame,
} from 'remotion';
import {Living, P1, P2, P3, P4, P5, Pic as PicT, picH} from './living';

// 블로그 글 「9명 중 8명이 87점을 넘었습니다」 홍보 영상 — 그림은 글에 실린 다섯 장 그대로
const CREAM = '#fff3df', RED = '#b3122e', INK = '#2a1a1a', YEL = '#ffd23c', MUTE = '#6b4a44';
const HEAD = '"Jua","Pretendard",sans-serif', BODY = '"Pretendard","Noto Sans CJK KR",sans-serif';
const FPS = 30;
const cl = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

const Up: React.FC<{at: number; children: React.ReactNode; dy?: number; style?: React.CSSProperties}> = ({at, children, dy = 50, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - at, fps: FPS, config: {damping: 16, stiffness: 140}});
  return <div style={{opacity: interpolate(f, [at, at + 6], [0, 1], cl), transform: `translateY(${(1 - s) * dy}px)`, ...style}}>{children}</div>;
};
const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, children, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - at, fps: FPS, config: {damping: 11, stiffness: 170}});
  return <div style={{opacity: f >= at ? 1 : 0, transform: `scale(${0.55 + 0.45 * s})`, ...style}}>{children}</div>;
};
const Hi: React.FC<{children: React.ReactNode}> = ({children}) => <span style={{color: RED}}>{children}</span>;

// 바탕: 크림색 + 천천히 떨어지는 색종이
const Paper: React.FC<{bg?: string}> = ({bg = CREAM}) => {
  const f = useCurrentFrame();
  const cols = [RED, YEL, '#f08a8a', '#ffe9a8'];
  return (
    <AbsoluteFill style={{background: bg}}>
      {Array.from({length: 22}, (_, i) => {
        const x = (i * 211) % 1080, y = ((i * 337 + f * (1.5 + (i % 4) * 0.6)) % 2040) - 60;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: 16, height: 26, borderRadius: 4, background: cols[i % 4], opacity: bg === CREAM ? 0.5 : 0.28, transform: `rotate(${i * 40 + f * 2}deg)`}} />;
      })}
    </AbsoluteFill>
  );
};
const Fade: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{opacity: interpolate(f, [dur - 7, dur], [1, 0], cl)}}>{children}</AbsoluteFill>;
};
const Kicker: React.FC<{children: React.ReactNode; top?: number}> = ({children, top = 250}) => (
  <Up at={2} dy={-30} style={{position: 'absolute', top, width: 1080, display: 'flex', justifyContent: 'center'}}>
    <div style={{background: RED, color: '#fff', fontFamily: BODY, fontWeight: 800, fontSize: 38, padding: '14px 40px', borderRadius: 60}}>{children}</div>
  </Up>
);
// 블로그 그림 한 장 — 살짝 기울어 들어와 천천히 커진다
const Photo: React.FC<{src: string; w: number; h: number; top: number; at?: number; tilt?: number}> = ({src, w, h, top, at = 8, tilt = -1.5}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - at, fps: FPS, config: {damping: 15, stiffness: 120}});
  const zoom = 1 + interpolate(f, [at, at + 110], [0, 0.07], cl);
  return (
    <div style={{position: 'absolute', top, left: (1080 - w) / 2, width: w, height: h, borderRadius: 36, overflow: 'hidden', border: '10px solid #fff', boxSizing: 'border-box',
      boxShadow: '0 24px 60px rgba(120,40,30,.28)', opacity: interpolate(f, [at, at + 5], [0, 1], cl), transform: `translateY(${(1 - s) * 160}px) rotate(${(1 - s) * 6 + tilt}deg)`}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`}} />
    </div>
  );
};
const Head: React.FC<{at?: number; top: number; children: React.ReactNode; size?: number}> = ({at = 4, top, children, size = 96}) => (
  <Up at={at} style={{position: 'absolute', top, width: 1080, textAlign: 'center', fontFamily: HEAD, fontSize: size, lineHeight: 1.22, color: INK, letterSpacing: -1}}>{children}</Up>
);
const Cap: React.FC<{at: number; top: number; children: React.ReactNode}> = ({at, top, children}) => (
  <Up at={at} style={{position: 'absolute', top, left: 70, right: 70, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 48, lineHeight: 1.4, color: MUTE}}>{children}</Up>
);

// 1. 첫 장 — 글의 대표 그림
const S1: React.FC<{dur: number}> = ({dur}) => (
  <Fade dur={dur}>
    <Paper />
    <Kicker>부천 옥길동 루멘수학 · 중등부 기말 결과</Kicker>
    <Living pic={P1} w={1000} top={370} at={4} />
    <Cap at={30} top={370 + picH(P1, 1000) + 50}>아홉 명이 시험을 봤습니다</Cap>
  </Fade>
);
// 2. 숫자
const S2: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const n = (to: number, a: number) => Math.round(interpolate(f, [a, a + 18], [0, to], cl));
  const Stat: React.FC<{at: number; label: string; v: number; unit: string; sub: string}> = ({at, label, v, unit, sub}) => (
    <Up at={at} style={{background: '#fff', borderRadius: 36, padding: '30px 50px', marginBottom: 30, display: 'flex', alignItems: 'center', boxShadow: '0 12px 30px rgba(120,40,30,.14)'}}>
      <div style={{flex: 1, fontFamily: BODY}}>
        <div style={{fontSize: 50, fontWeight: 800, color: INK}}>{label}</div>
        <div style={{fontSize: 34, fontWeight: 600, color: MUTE, marginTop: 6}}>{sub}</div>
      </div>
      <div style={{fontFamily: HEAD, fontSize: 150, color: RED, lineHeight: 1}}>{n(v, at + 4)}<span style={{fontSize: 70}}>{unit}</span></div>
    </Up>
  );
  return (
    <Fade dur={dur}>
      <Paper />
      <Kicker>중1 · 중2 2학기 기말</Kicker>
      <Head top={350}>아홉 명 가운데</Head>
      <div style={{position: 'absolute', top: 520, left: 60, right: 60}}>
        <Stat at={10} label="87점을 넘은 아이" sub="아홉 명 중" v={8} unit="명" />
        <Stat at={24} label="90점을 넘은 아이" sub="가장 높은 점수 96점" v={6} unit="명" />
        <Stat at={38} label="지난 시험보다 오른 아이" sub="12점 오른 아이도 있습니다" v={8} unit="명" />
      </div>
    </Fade>
  );
};
// 3~5·7. 그림 + 한마디
const Pic: React.FC<{dur: number; kicker: string; head: React.ReactNode; pic: PicT; cap: React.ReactNode; tilt?: number}> = ({dur, kicker, head, pic, cap, tilt}) => (
  <Fade dur={dur}>
    <Paper />
    <Kicker>{kicker}</Kicker>
    <Head top={350}>{head}</Head>
    <Living pic={pic} w={1000} top={650} at={12} tilt={tilt} />
    <Cap at={34} top={650 + picH(pic, 1000) + 56}>{cap}</Cap>
  </Fade>
);
// 6. 한 문장
const S6: React.FC<{dur: number}> = ({dur}) => (
  <Fade dur={dur}>
    <Paper bg={RED} />
    <Up at={2} style={{position: 'absolute', top: 470, width: 1080, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 46, color: YEL}}>왜 이렇게까지 시키는가</Up>
    <Up at={10} style={{position: 'absolute', top: 610, width: 1080, textAlign: 'center', fontFamily: HEAD, fontSize: 104, lineHeight: 1.3, color: '#fff'}}>푼 문제를<br />다시 맞힐 수 있을 때</Up>
    <Pop at={38} style={{position: 'absolute', top: 930, width: 1080, textAlign: 'center', fontFamily: HEAD, fontSize: 104, lineHeight: 1.3, color: YEL}}>많이 푼 것이<br />점수가 됩니다</Pop>
  </Fade>
);
// 8. 맺음
const S8: React.FC = () => (
  <AbsoluteFill>
    <Paper />
    <Pop at={4} style={{position: 'absolute', top: 400, width: 1080, display: 'flex', justifyContent: 'center'}}>
      <Img src={staticFile('logo.png')} style={{width: 260, height: 260, borderRadius: 56, boxShadow: '0 20px 50px rgba(120,40,30,.3)'}} />
    </Pop>
    <Up at={12} style={{position: 'absolute', top: 710, width: 1080, textAlign: 'center', fontFamily: HEAD, fontSize: 170, color: INK}}>루멘수학</Up>
    <Up at={18} style={{position: 'absolute', top: 920, width: 1080, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 50, color: MUTE}}>부천 옥길동 수학학원</Up>
    <Up at={30} style={{position: 'absolute', top: 1070, left: 90, right: 90, background: RED, color: '#fff', borderRadius: 44, padding: '44px 0', textAlign: 'center', fontFamily: HEAD, fontSize: 68, lineHeight: 1.35}}>
      겨울방학에는<br /><span style={{color: YEL}}>다음 학년 과정</span>을 시작합니다
    </Up>
    <Up at={44} style={{position: 'absolute', top: 1400, width: 1080, textAlign: 'center', fontFamily: BODY, fontWeight: 600, fontSize: 40, lineHeight: 1.5, color: MUTE}}>옥길로 116, 6층 · 문의는 네이버 톡톡</Up>
  </AbsoluteFill>
);

const D = [120, 105, 115, 115, 115, 100, 110, 120];
const at = (i: number) => D.slice(0, i).reduce((a, b) => a + b, 0);
const Result: React.FC = () => (
  <AbsoluteFill style={{background: CREAM}}>
    <Sequence from={at(0)} durationInFrames={D[0]}><S1 dur={D[0]} /></Sequence>
    <Sequence from={at(1)} durationInFrames={D[1]}><S2 dur={D[1]} /></Sequence>
    <Sequence from={at(2)} durationInFrames={D[2]}>
      <Pic dur={D[2]} kicker="이번 학기에 시킨 것" head={<>적어놓고 보니<br /><Hi>꽤 많습니다</Hi></>} pic={P2} cap="어른이 해도 귀찮은 일입니다" />
    </Sequence>
    <Sequence from={at(3)} durationInFrames={D[3]}>
      <Pic dur={D[3]} kicker="아하노트" head={<>그걸 아이들이<br /><Hi>해냈습니다</Hi></>} pic={P3} tilt={1.5} cap={<>틀린 문제를 자기 말로 다시 적기<br />아홉 명 중 일곱 명이 썼습니다</>} />
    </Sequence>
    <Sequence from={at(4)} durationInFrames={D[4]}>
      <Pic dur={D[4]} kicker="2학기는 도형" head={<>답이 맞아도<br /><Hi>「왜?」</Hi>를 한 줄로</>} pic={P4} cap="같은 자리에서 두 번 넘어지지 않도록" />
    </Sequence>
    <Sequence from={at(5)} durationInFrames={D[5]}><S6 dur={D[5]} /></Sequence>
    <Sequence from={at(6)} durationInFrames={D[6]}>
      <Pic dur={D[6]} kicker="고맙다는 말을 적어둡니다" head={<>따라와 줘서<br /><Hi>고맙습니다</Hi></>} pic={P5} tilt={1.5} cap="이번 점수는 아이들이 받아낸 결과입니다" />
    </Sequence>
    <Sequence from={at(7)} durationInFrames={D[7]}><S8 /></Sequence>
  </AbsoluteFill>
);

registerRoot(() => (
  <Composition id="Result" component={Result} width={1080} height={1920} fps={FPS} durationInFrames={D.reduce((a, b) => a + b, 0)} />
));
