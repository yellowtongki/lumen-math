import React from 'react';
import {
  AbsoluteFill, Composition, Img, Sequence, interpolate, registerRoot, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';

const PURPLE = '#5a2fb0', BLUE = '#215acd', YEL = '#ffe14d', INK = '#15171c', MUTE = '#566074', SOFT = '#eef1f5';
const FONT = '"Noto Sans CJK KR","Noto Sans KR",sans-serif';
const FPS = 30;

// 등장: 아래에서 올라오며 또렷해진다
const Up: React.FC<{at: number; children: React.ReactNode; dy?: number; style?: React.CSSProperties}> = ({at, children, dy = 60, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - at, fps: FPS, config: {damping: 16, stiffness: 140}});
  return <div style={{opacity: Math.min(1, Math.max(0, (f - at) / 6)), transform: `translateY(${(1 - s) * dy}px)`, ...style}}>{children}</div>;
};
// 등장: 크게 찍히듯
const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, children, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - at, fps: FPS, config: {damping: 11, stiffness: 170}});
  return <div style={{opacity: f >= at ? 1 : 0, transform: `scale(${0.6 + 0.4 * s})`, ...style}}>{children}</div>;
};
// 장면 끝에서 살짝 빠진다
const Scene: React.FC<{bg: string; dur: number; children: React.ReactNode}> = ({bg, dur, children}) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [dur - 8, dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: bg, fontFamily: FONT, color: '#fff'}}>
      <Snow />
      <AbsoluteFill style={{opacity: out, transform: `scale(${1 + (1 - out) * 0.04})`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
const Snow: React.FC = () => {
  const f = useCurrentFrame();
  const dots = Array.from({length: 26}, (_, i) => i);
  return (
    <AbsoluteFill>
      {dots.map((i) => {
        const x = (i * 197) % 1080, sp = 1.2 + (i % 5) * 0.5, size = 6 + (i % 4) * 4;
        const y = ((i * 331 + f * sp * 2) % 2000) - 40;
        return <div key={i} style={{position: 'absolute', left: x + Math.sin((f + i * 20) / 30) * 18, top: y, width: size, height: size, borderRadius: size, background: '#fff', opacity: 0.16 + (i % 3) * 0.08}} />;
      })}
    </AbsoluteFill>
  );
};
const Brand: React.FC<{sub?: string}> = ({sub = '옥길동 관리형 수학학원'}) => (
  <div style={{position: 'absolute', top: 250, left: 80, right: 80, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
    <div style={{fontSize: 44, fontWeight: 900}}>루멘수학</div>
    <div style={{fontSize: 30, fontWeight: 500, opacity: 0.8}}>{sub}</div>
  </div>
);

// 1. 첫 화면
const S1: React.FC = () => (
  <Scene bg={PURPLE} dur={90}>
    <Brand />
    <Up at={4} style={{position: 'absolute', top: 400, left: 80, fontSize: 40, fontWeight: 700, lineHeight: 1.5}}>#겨울의 기적<br />#한 학기 앞서기</Up>
    <Pop at={10} style={{position: 'absolute', top: 560, left: 70, fontSize: 250, fontWeight: 900, letterSpacing: -12, lineHeight: 1, transformOrigin: 'left center'}}>겨울방학</Pop>
    <Pop at={22} style={{position: 'absolute', top: 800, right: 70, fontSize: 250, fontWeight: 900, letterSpacing: -12, lineHeight: 1, color: YEL, transformOrigin: 'right center'}}>특강</Pop>
    <Up at={34} style={{position: 'absolute', top: 850, left: 84, fontSize: 46, fontWeight: 700}}>2027 · 중등부 · 고등부</Up>
    <Up at={40} dy={200} style={{position: 'absolute', top: 1150, left: 0, width: 1080}}>
      <Img src={staticFile('kids.png')} style={{width: 1080, display: 'block'}} />
      <div style={{height: 14, background: '#fff', margin: '0 60px', borderRadius: 7, opacity: 0.9}} />
    </Up>
  </Scene>
);

// 2. 120분
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [8, 34], [0, 120], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const w1 = interpolate(f, [36, 50], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const w2 = interpolate(f, [50, 64], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const bar = (w: number, bg: string, color: string, label: string) => (
    <div style={{width: 440, height: 170, borderRadius: 28, background: 'rgba(255,255,255,.16)', overflow: 'hidden', position: 'relative'}}>
      <div style={{width: `${w * 100}%`, height: '100%', background: bg}} />
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color, opacity: w}}>
        <div style={{fontSize: 40, fontWeight: 700}}>{label}</div>
        <div style={{fontSize: 64, fontWeight: 900, lineHeight: 1.1}}>60분</div>
      </div>
    </div>
  );
  return (
    <Scene bg={BLUE} dur={105}>
      <Brand />
      <Up at={2} style={{position: 'absolute', top: 430, width: 1080, textAlign: 'center', fontSize: 60, fontWeight: 700}}>모든 특강은 1회</Up>
      <div style={{position: 'absolute', top: 520, width: 1080, textAlign: 'center', fontSize: 330, fontWeight: 900, letterSpacing: -10, lineHeight: 1.1}}>
        {n}<span style={{fontSize: 130, letterSpacing: 0}}>분</span>
      </div>
      <div style={{position: 'absolute', top: 940, left: 80, right: 80, display: 'flex', gap: 40}}>
        {bar(w1, '#fff', BLUE, '수업')}
        {bar(w2, '#57e36b', '#0c3a14', '이론정리')}
      </div>
      <Up at={66} style={{position: 'absolute', top: 1200, width: 1080, textAlign: 'center', fontSize: 68, fontWeight: 900, lineHeight: 1.35}}>
        배운 것은<br /><span style={{color: '#57e36b'}}>그날 정리하고</span> 갑니다
      </Up>
    </Scene>
  );
};

// 3·4. 시간표
type Row = {name: string; sub: string; time: string; start: string};
const Table: React.FC<{bg: string; dur: number; kicker: string; title: string; pill: string; rows: Row[]; note: string}> = ({bg, dur, kicker, title, pill, rows, note}) => (
  <Scene bg={bg} dur={dur}>
    <Brand />
    <Up at={2} style={{position: 'absolute', top: 370, left: 80, fontSize: 44, fontWeight: 700, opacity: 0.9}}>{kicker}</Up>
    <Pop at={6} style={{position: 'absolute', top: 430, left: 76, fontSize: 150, fontWeight: 900, letterSpacing: -6, transformOrigin: 'left center'}}>{title}</Pop>
    <Up at={14} dy={300} style={{position: 'absolute', top: 680, left: 50, right: 50, background: '#fff', borderRadius: 48, padding: '36px 36px 40px', color: INK}}>
      <div style={{background: bg, color: '#fff', borderRadius: 26, padding: '22px 0', textAlign: 'center', fontSize: 48, fontWeight: 900}}>{pill}</div>
      {rows.map((r, i) => (
        <Up key={r.name} at={26 + i * 9} dy={40} style={{display: 'flex', alignItems: 'center', marginTop: 18, background: SOFT, borderRadius: 22, padding: '20px 30px'}}>
          <div style={{flex: 1}}>
            <div style={{fontSize: 50, fontWeight: 900, lineHeight: 1.2}}>{r.name}</div>
            <div style={{fontSize: 30, fontWeight: 500, color: MUTE}}>{r.sub}</div>
          </div>
          <div style={{fontSize: 52, fontWeight: 900, width: 300, textAlign: 'right'}}>{r.time}</div>
          <div style={{fontSize: 30, fontWeight: 700, color: bg, width: 150, textAlign: 'right'}}>{r.start}</div>
        </Up>
      ))}
      <Up at={26 + rows.length * 9 + 4} dy={20} style={{marginTop: 26, textAlign: 'center', fontSize: 34, fontWeight: 700, color: MUTE}}>{note}</Up>
    </Up>
  </Scene>
);
const MID: Row[] = [
  {name: '중2-1', sub: '중2 1학기 과정 · 현 중1', time: '09~11시', start: '1/7 개강'},
  {name: '중3-1', sub: '중3 1학기 과정 · 현 중2', time: '11~13시', start: '1/7 개강'},
  {name: '중2-2', sub: '중2 2학기 과정 · 현 중1', time: '13~15시', start: '1/7 개강'},
  {name: '중3-2', sub: '중3 2학기 과정 · 현 중2', time: '14~16시', start: '1/7 개강'},
];
const HIGH: Row[] = [
  {name: '공통수학', sub: '예비고1 · 공통수학1 → 2', time: '11~13시', start: '1/8 개강'},
  {name: '대수', sub: '예비고2', time: '09~11시', start: '12월 개강'},
  {name: '미적분1', sub: '예비고2', time: '12~14시', start: '12월 개강'},
  {name: '확률과 통계', sub: '예비고3', time: '10~12시', start: '12월 개강'},
];

// 5. 정원
const S5: React.FC = () => (
  <Scene bg={PURPLE} dur={90}>
    <Brand />
    <Up at={2} style={{position: 'absolute', top: 520, width: 1080, textAlign: 'center', fontSize: 80, fontWeight: 900}}>강좌별 정원</Up>
    <Pop at={10} style={{position: 'absolute', top: 620, width: 1080, textAlign: 'center', fontSize: 520, fontWeight: 900, color: YEL, lineHeight: 1.1, letterSpacing: -10}}>
      8<span style={{fontSize: 200, letterSpacing: 0}}>명</span>
    </Pop>
    <Up at={26} style={{position: 'absolute', top: 1240, width: 1080, textAlign: 'center', fontSize: 62, fontWeight: 700}}>먼저 신청한 순서로 마감됩니다</Up>
  </Scene>
);

// 6. 맺음
const S6: React.FC = () => (
  <AbsoluteFill style={{background: PURPLE, fontFamily: FONT, color: '#fff'}}>
    <Snow />
    <Up at={2} style={{position: 'absolute', top: 520, width: 1080, textAlign: 'center', fontSize: 54, fontWeight: 700}}>2027 겨울방학 특강</Up>
    <Pop at={8} style={{position: 'absolute', top: 620, width: 1080, textAlign: 'center', fontSize: 210, fontWeight: 900, letterSpacing: -8}}>루멘수학</Pop>
    <Up at={18} style={{position: 'absolute', top: 900, width: 1080, textAlign: 'center', fontSize: 50, fontWeight: 500, opacity: 0.9}}>옥길동 관리형 수학학원</Up>
    <Up at={30} style={{position: 'absolute', top: 1110, left: 110, right: 110, background: YEL, color: INK, borderRadius: 40, padding: '40px 0', textAlign: 'center', fontSize: 56, fontWeight: 900, lineHeight: 1.4}}>
      신청 · 문의는<br />전화나 문자로 연락 주세요
    </Up>
  </AbsoluteFill>
);

const D = [90, 105, 150, 165, 90, 120];
const at = (i: number) => D.slice(0, i).reduce((a, b) => a + b, 0);
const Reel: React.FC = () => (
  <AbsoluteFill style={{background: PURPLE}}>
    <Sequence from={at(0)} durationInFrames={D[0]}><S1 /></Sequence>
    <Sequence from={at(1)} durationInFrames={D[1]}><S2 /></Sequence>
    <Sequence from={at(2)} durationInFrames={D[2]}>
      <Table bg={PURPLE} dur={D[2]} kicker="다음 학년 1·2학기를 함께" title="중등부" pill="화·목 · 1/7 ~ 2/25 · 14회" rows={MID} note="선행 강좌는 레벨테스트 합격 후 수강" />
    </Sequence>
    <Sequence from={at(3)} durationInFrames={D[3]}>
      <Table bg={BLUE} dur={D[3]} kicker="과목별로 골라 듣는" title="고등부" pill="1월 8일부터 월·수·금" rows={HIGH} note="종강 2월 말 · 레벨테스트 없이 신청" />
    </Sequence>
    <Sequence from={at(4)} durationInFrames={D[4]}><S5 /></Sequence>
    <Sequence from={at(5)} durationInFrames={D[5]}><S6 /></Sequence>
  </AbsoluteFill>
);

registerRoot(() => (
  <Composition id="Reel" component={Reel} width={1080} height={1920} fps={FPS} durationInFrames={D.reduce((a, b) => a + b, 0)} />
));
