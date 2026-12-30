import React from 'react';
import {AbsoluteFill, Composition, Img, interpolate, registerRoot, spring, staticFile, useCurrentFrame} from 'remotion';

// 대표 그림 한 장을 «조각별로» 움직인다 — 그림은 그대로, 머리·주먹·시험지·트로피만 살짝씩
const CREAM = '#fff3df', RED = '#b3122e', YEL = '#ffd23c', MUTE = '#6b4a44';
const BODY = '"Pretendard","Noto Sans CJK KR",sans-serif';
const FPS = 30, IW = 1199, IH = 1312, W = 1080, K = W / IW, H = IH * K;
const cl = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const src = staticFile('b1.png');

// 그림의 한 부분(타원)만 떼어 그 자리에서 움직이는 조각. 가장자리는 흐리게 섞는다
type P = {cx: number; cy: number; rx: number; ry: number; children?: never};
const Piece: React.FC<P & {t: string; ox?: number; oy?: number; solid?: number}> = ({cx, cy, rx, ry, t, ox, oy, solid = 62}) => {
  const m = `radial-gradient(ellipse ${rx * K}px ${ry * K}px at ${cx * K}px ${cy * K}px, #000 ${solid}%, transparent 100%)`;
  return (
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${src})`, backgroundSize: `${W}px ${H}px`,
      WebkitMaskImage: m, maskImage: m, transformOrigin: `${(ox ?? cx) * K}px ${(oy ?? cy + ry) * K}px`, transform: t}} />
  );
};

const HEADS: (P & {ph: number})[] = [
  {cx: 215, cy: 745, rx: 165, ry: 160, ph: 0},
  {cx: 450, cy: 725, rx: 150, ry: 150, ph: 1.7},
  {cx: 885, cy: 725, rx: 150, ry: 150, ph: 3.1},
  {cx: 645, cy: 805, rx: 150, ry: 150, ph: 0.9},
  {cx: 350, cy: 990, rx: 165, ry: 150, ph: 2.4},
  {cx: 1010, cy: 990, rx: 165, ry: 150, ph: 4.0},
];
const FISTS: (P & {ph: number})[] = [
  {cx: 68, cy: 705, rx: 75, ry: 80, ph: 0.3},
  {cx: 1105, cy: 775, rx: 75, ry: 80, ph: 2.0},
  {cx: 130, cy: 935, rx: 70, ry: 70, ph: 3.3},
  {cx: 835, cy: 880, rx: 60, ry: 60, ph: 1.1},
  {cx: 1100, cy: 1095, rx: 65, ry: 70, ph: 4.4},
  {cx: 215, cy: 1075, rx: 65, ry: 65, ph: 5.2},
];

const Hero: React.FC = () => {
  const f = useCurrentFrame();
  const inS = spring({frame: f - 2, fps: FPS, config: {damping: 14, stiffness: 110}});
  const amp = interpolate(f, [14, 40], [0, 1], cl);                 // 움직임이 서서히 커진다
  const zoom = 1 + interpolate(f, [0, 240], [0, 0.045], cl);
  const pulse = (at: number, k: number) => 1 + k * Math.max(0, Math.sin(interpolate(f, [at, at + 16], [0, Math.PI], cl)));
  const w = (ph: number, sp = 0.26) => Math.sin(f * sp + ph);
  const shine = interpolate(f % 75, [0, 30], [-40, 140], cl);       // 트로피를 훑는 빛
  const sparkle = [[1000, 250], [1150, 300], [1170, 610], [930, 600], [1090, 250]];

  return (
    <AbsoluteFill style={{background: CREAM, fontFamily: BODY}}>
      {/* 떨어지는 색종이 */}
      {Array.from({length: 30}, (_, i) => {
        const x = (i * 211) % 1080, y = ((i * 337 + f * (3 + (i % 4))) % 2040) - 60;
        return <div key={i} style={{position: 'absolute', left: x + Math.sin((f + i * 9) / 14) * 20, top: y, width: 18, height: 28, borderRadius: 4,
          background: [RED, YEL, '#f08a8a', '#ffe9a8'][i % 4], opacity: 0.65, transform: `rotate(${i * 40 + f * 5}deg)`}} />;
      })}
      <div style={{position: 'absolute', top: 250, width: 1080, display: 'flex', justifyContent: 'center', opacity: interpolate(f, [0, 8], [0, 1], cl)}}>
        <div style={{background: RED, color: '#fff', fontWeight: 800, fontSize: 38, padding: '14px 40px', borderRadius: 60}}>부천 옥길동 루멘수학 · 중등부 기말 결과</div>
      </div>

      <div style={{position: 'absolute', top: 370, left: 0, width: W, height: H, overflow: 'hidden', opacity: interpolate(f, [2, 8], [0, 1], cl),
        transform: `translateY(${(1 - inS) * 140}px) scale(${(0.9 + 0.1 * inS) * zoom})`, boxShadow: '0 24px 60px rgba(120,40,30,.28)'}}>
        <Img src={src} style={{position: 'absolute', width: W, height: H}} />

        {/* 제목의 숫자가 차례로 툭 튀어나온다 */}
        <Piece cx={250} cy={395} rx={200} ry={95} solid={78} oy={395} t={`scale(${pulse(22, 0.09)})`} />
        <Piece cx={600} cy={525} rx={125} ry={60} solid={78} oy={525} t={`scale(${pulse(44, 0.1)})`} />

        {/* 아이들 — 뒷줄부터, 저마다 다른 박자로 들썩 */}
        {HEADS.map((h, i) => (
          <Piece key={i} {...h} t={`translateY(${-Math.abs(w(h.ph)) * 9 * amp}px) rotate(${w(h.ph, 0.13) * 2.2 * amp}deg)`} />
        ))}
        {FISTS.map((h, i) => (
          <Piece key={i} {...h} solid={55} t={`translateY(${-Math.abs(w(h.ph, 0.3)) * 16 * amp}px) rotate(${w(h.ph, 0.3) * 4 * amp}deg)`} />
        ))}
        {/* 96점 시험지 */}
        <Piece cx={670} cy={1035} rx={150} ry={135} solid={70} oy={1035} t={`rotate(${w(0.5, 0.2) * 2.5 * amp}deg) scale(${1 + 0.03 * amp + pulse(96, 0.07) - 1})`} />

        {/* 트로피 — 숨 쉬듯 커졌다 작아지고 빛이 지나간다 */}
        <Piece cx={1075} cy={400} rx={105} ry={130} solid={68} oy={520} t={`scale(${1 + 0.02 * w(0, 0.18) * amp})`} />
        <Piece cx={1025} cy={555} rx={140} ry={95} solid={72} oy={555} t={`scale(${pulse(68, 0.07)})`} />
        <div style={{position: 'absolute', left: 965 * K, top: 255 * K, width: 225 * K, height: 390 * K, overflow: 'hidden', borderRadius: '45%', mixBlendMode: 'screen', opacity: amp}}>
          <div style={{position: 'absolute', top: -40, bottom: -40, left: `${shine}%`, width: 60, background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent)', transform: 'rotate(18deg)'}} />
        </div>
        {sparkle.map(([x, y], i) => {
          const s = Math.max(0, Math.sin(f * 0.22 + i * 1.6));
          return <div key={i} style={{position: 'absolute', left: x * K - 22, top: y * K - 22, width: 44, height: 44, opacity: s * amp, transform: `scale(${0.4 + s}) rotate(${f * 3}deg)`,
            background: '#fff', clipPath: 'polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)', filter: 'drop-shadow(0 0 8px #ffd23c)'}} />;
        })}
      </div>

      <div style={{position: 'absolute', top: 370 + H + 60, width: 1080, textAlign: 'center', fontWeight: 700, fontSize: 50, color: MUTE,
        opacity: interpolate(f, [50, 60], [0, 1], cl)}}>아홉 명이 시험을 봤습니다</div>
    </AbsoluteFill>
  );
};

registerRoot(() => <Composition id="Hero" component={Hero} width={1080} height={1920} fps={FPS} durationInFrames={240} />);
