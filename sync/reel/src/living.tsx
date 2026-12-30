import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';

// 그림 한 장을 «조각별로» 움직인다 — 그림은 그대로 두고, 타원으로 뗀 조각만 그 자리에서 살짝씩.
// 좌표는 그림 원본 픽셀. 조각 가장자리는 흐리게 섞어 이음매를 감춘다.
const FPS = 30;
const cl = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
type Ctx = {f: number; amp: number; w: (ph: number, sp?: number) => number; pulse: (at: number, k: number) => number};
export type PieceDef = {cx: number; cy: number; rx: number; ry: number; solid?: number; ox?: number; oy?: number; t: (c: Ctx) => string};
export type Extra = (c: Ctx, k: number) => React.ReactNode;
export type Pic = {src: string; iw: number; ih: number; pieces: PieceDef[]; extra?: Extra};

const bob = (ph: number, y = 9, r = 2.2): PieceDef['t'] => ({w, amp}) => `translateY(${-Math.abs(w(ph)) * y * amp}px) rotate(${w(ph, 0.13) * r * amp}deg)`;
const fist = (ph: number): PieceDef['t'] => ({w, amp}) => `translateY(${-Math.abs(w(ph, 0.3)) * 15 * amp}px) rotate(${w(ph, 0.3) * 4 * amp}deg)`;
const pop = (at: number, k = 0.08): PieceDef['t'] => ({pulse}) => `scale(${pulse(at, k)})`;
const Star: React.FC<{x: number; y: number; s: number; rot: number}> = ({x, y, s, rot}) => (
  <div style={{position: 'absolute', left: x - 22, top: y - 22, width: 44, height: 44, opacity: s, transform: `scale(${0.4 + s}) rotate(${rot}deg)`,
    background: '#fff', clipPath: 'polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)', filter: 'drop-shadow(0 0 8px #ffd23c)'}} />
);

// 1. 대표 그림 — 환호하는 아이들·트로피
export const P1: Pic = {
  src: 'b1.png', iw: 1199, ih: 1312,
  pieces: [
    {cx: 250, cy: 395, rx: 200, ry: 95, solid: 78, oy: 395, t: pop(22, 0.09)},
    {cx: 600, cy: 525, rx: 125, ry: 60, solid: 78, oy: 525, t: pop(44, 0.1)},
    {cx: 215, cy: 745, rx: 165, ry: 160, t: bob(0)}, {cx: 450, cy: 725, rx: 150, ry: 150, t: bob(1.7)},
    {cx: 885, cy: 725, rx: 150, ry: 150, t: bob(3.1)}, {cx: 645, cy: 805, rx: 150, ry: 150, t: bob(0.9)},
    {cx: 350, cy: 990, rx: 165, ry: 150, t: bob(2.4)}, {cx: 1010, cy: 990, rx: 165, ry: 150, t: bob(4.0)},
    {cx: 68, cy: 705, rx: 75, ry: 80, solid: 55, t: fist(0.3)}, {cx: 1105, cy: 775, rx: 75, ry: 80, solid: 55, t: fist(2.0)},
    {cx: 130, cy: 935, rx: 70, ry: 70, solid: 55, t: fist(3.3)}, {cx: 835, cy: 880, rx: 60, ry: 60, solid: 55, t: fist(1.1)},
    {cx: 1100, cy: 1095, rx: 65, ry: 70, solid: 55, t: fist(4.4)}, {cx: 215, cy: 1075, rx: 65, ry: 65, solid: 55, t: fist(5.2)},
    {cx: 670, cy: 1035, rx: 150, ry: 135, solid: 70, oy: 1035, t: ({w, amp, pulse}) => `rotate(${w(0.5, 0.2) * 2.5 * amp}deg) scale(${pulse(60, 0.07) + 0.03 * amp})`},
    {cx: 1075, cy: 400, rx: 105, ry: 130, solid: 68, oy: 520, t: ({w, amp}) => `scale(${1 + 0.02 * w(0, 0.18) * amp})`},
    {cx: 1025, cy: 555, rx: 140, ry: 95, solid: 72, oy: 555, t: pop(52, 0.07)},
  ],
  extra: ({f, amp}, k) => {
    const shine = interpolate(f % 75, [0, 30], [-40, 140], cl);
    return (
      <>
        <div style={{position: 'absolute', left: 965 * k, top: 255 * k, width: 225 * k, height: 390 * k, overflow: 'hidden', borderRadius: '45%', mixBlendMode: 'screen', opacity: amp}}>
          <div style={{position: 'absolute', top: -40, bottom: -40, left: `${shine}%`, width: 60, background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent)', transform: 'rotate(18deg)'}} />
        </div>
        {[[1000, 250], [1150, 300], [1170, 610], [930, 600], [1090, 250]].map(([x, y], i) => (
          <Star key={i} x={x * k} y={y * k} s={Math.max(0, Math.sin(f * 0.22 + i * 1.6)) * amp} rot={f * 3} />
        ))}
      </>
    );
  },
};

// 2. 플래너 — 손이 쓰고, 체크가 하나씩 찍힌다
export const P2: Pic = {
  src: 'b2.jpg', iw: 1192, ih: 738,
  pieces: [
    ...[[380, 455], [405, 520], [432, 587], [458, 655], [482, 712]].map(([cx, cy], i): PieceDef => ({cx, cy, rx: 42, ry: 40, solid: 60, oy: cy, t: pop(22 + i * 11, 0.45)})),
    {cx: 1010, cy: 120, rx: 95, ry: 85, solid: 60, oy: 160, ox: 960, t: ({w, amp}) => `scale(${1 + 0.12 * Math.max(0, w(0, 0.35)) * amp})`},
    {cx: 1050, cy: 430, rx: 185, ry: 235, solid: 62, ox: 1150, oy: 640, t: ({w, amp}) => `translate(${w(0, 0.9) * 3 * amp}px, ${w(1, 0.55) * 3 * amp}px) rotate(${w(0.4, 0.45) * 1.6 * amp}deg)`},
  ],
};

// 3. 아하노트 — 녹음 파형이 뛰고, 쪽지가 흔들리고, 171건이 튀어나온다
export const P3: Pic = {
  src: 'b3.jpg', iw: 1194, ih: 738,
  pieces: [
    {cx: 455, cy: 493, rx: 165, ry: 42, solid: 70, oy: 493, t: ({w, amp}) => `scaleY(${1 + 0.45 * w(0, 0.7) * amp})`},
    {cx: 250, cy: 513, rx: 48, ry: 48, solid: 65, oy: 513, t: ({w, amp}) => `scale(${1 + 0.1 * Math.max(0, w(0, 0.3)) * amp})`},
    {cx: 955, cy: 235, rx: 255, ry: 215, solid: 70, oy: 30, t: ({w, amp}) => `rotate(${w(0, 0.1) * 1.3 * amp}deg)`},
    {cx: 880, cy: 600, rx: 310, ry: 150, solid: 74, oy: 600, t: ({w, amp, pulse}) => `scale(${pulse(34, 0.09) + 0.015 * w(2, 0.2) * amp})`},
  ],
  extra: ({f, amp}, k) => {
    const x = interpolate(f % 70, [0, 70], [300, 605]);
    return <div style={{position: 'absolute', left: x * k, top: 455 * k, width: 5, height: 78 * k, background: '#c0162f', borderRadius: 3, opacity: 0.85 * amp}} />;
  },
};

// 4. 도형 — 아이가 쓰고, 칠판의 도형이 차례로 도드라진다
export const P4: Pic = {
  src: 'b4.jpg', iw: 1192, ih: 874,
  pieces: [
    {cx: 190, cy: 530, rx: 150, ry: 125, solid: 60, oy: 530, t: pop(20, 0.07)},
    {cx: 505, cy: 525, rx: 140, ry: 140, solid: 60, oy: 525, t: pop(34, 0.07)},
    {cx: 300, cy: 730, rx: 125, ry: 100, solid: 60, oy: 730, t: pop(48, 0.07)},
    {cx: 1140, cy: 118, rx: 60, ry: 60, solid: 55, oy: 150, ox: 1110, t: ({w, amp}) => `scale(${1 + 0.18 * Math.max(0, w(0, 0.35)) * amp})`},
    {cx: 915, cy: 365, rx: 285, ry: 295, solid: 66, ox: 950, oy: 620, t: ({w, amp}) => `translateY(${w(0, 0.12) * 3 * amp}px) rotate(${w(0, 0.12) * 0.9 * amp}deg)`},
    {cx: 760, cy: 725, rx: 105, ry: 125, solid: 58, ox: 700, oy: 800, t: ({w, amp}) => `translate(${w(0, 0.9) * 4 * amp}px, ${w(1, 0.5) * 2 * amp}px) rotate(${w(0.4, 0.45) * 2 * amp}deg)`},
  ],
  extra: ({f, amp}, k) => (
    <>{[[70, 400], [640, 420], [420, 640], [130, 700]].map(([x, y], i) => <Star key={i} x={x * k} y={y * k} s={Math.max(0, Math.sin(f * 0.2 + i * 1.9)) * amp * 0.8} rot={f * 2} />)}</>
  ),
};

// 5. 감사 — 아이들이 들썩이고 하트가 떠오른다
export const P5: Pic = {
  src: 'b5.jpg', iw: 1194, ih: 874,
  pieces: [
    {cx: 310, cy: 275, rx: 285, ry: 82, solid: 76, oy: 275, t: pop(20, 0.06)},
    {cx: 935, cy: 150, rx: 150, ry: 140, t: bob(0, 8, 2)}, {cx: 1075, cy: 370, rx: 125, ry: 140, t: bob(3.1, 8, 2)},
    {cx: 765, cy: 330, rx: 140, ry: 140, t: bob(1.7, 8, 2)}, {cx: 595, cy: 470, rx: 140, ry: 135, t: bob(2.4, 8, 2)},
    {cx: 930, cy: 600, rx: 170, ry: 150, t: bob(0.9, 8, 2)},
    {cx: 1135, cy: 145, rx: 62, ry: 65, solid: 55, t: fist(0.3)}, {cx: 460, cy: 545, rx: 60, ry: 65, solid: 55, t: fist(2.0)}, {cx: 1140, cy: 545, rx: 58, ry: 62, solid: 55, t: fist(3.3)},
    ...[[735, 60, 58], [695, 145, 46], [1080, 52, 42], [425, 400, 42]].map(([cx, cy, r], i): PieceDef => ({cx, cy, rx: r, ry: r, solid: 55, oy: cy,
      t: ({w, amp}) => `translateY(${w(i * 1.3, 0.14) * 7 * amp}px) scale(${1 + 0.16 * Math.max(0, w(i * 1.3, 0.28)) * amp})`})),
    {cx: 297, cy: 775, rx: 70, ry: 72, solid: 62, oy: 775, t: ({w, amp}) => `scale(${1 + 0.08 * Math.max(0, w(0, 0.25)) * amp})`},
  ],
};

export const Living: React.FC<{pic: Pic; w: number; top: number; at?: number; tilt?: number; frame?: boolean}> = ({pic, w, top, at = 8, tilt = 0, frame = true}) => {
  const f = useCurrentFrame();
  const b = frame ? 10 : 0, W = w - 2 * b, k = W / pic.iw, H = pic.ih * k;
  const inS = spring({frame: f - at, fps: FPS, config: {damping: 15, stiffness: 120}});
  const c: Ctx = {
    f, amp: interpolate(f, [at + 10, at + 32], [0, 1], cl),
    w: (ph, sp = 0.26) => Math.sin(f * sp + ph),
    pulse: (a, kk) => 1 + kk * Math.max(0, Math.sin(interpolate(f, [at + a, at + a + 16], [0, Math.PI], cl))),
  };
  const url = staticFile(pic.src);
  return (
    <div style={{position: 'absolute', top, left: (1080 - w) / 2, width: w, height: H + 2 * b, borderRadius: frame ? 36 : 0, overflow: 'hidden', border: `${b}px solid #fff`, boxSizing: 'border-box',
      boxShadow: '0 24px 60px rgba(120,40,30,.28)', opacity: interpolate(f, [at, at + 5], [0, 1], cl), transform: `translateY(${(1 - inS) * 160}px) rotate(${(1 - inS) * 6 + tilt}deg)`}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${1 + interpolate(f, [at, at + 120], [0, 0.04], cl)})`}}>
        <Img src={url} style={{position: 'absolute', width: W, height: H}} />
        {pic.pieces.map((p, i) => {
          const m = `radial-gradient(ellipse ${p.rx * k}px ${p.ry * k}px at ${p.cx * k}px ${p.cy * k}px, #000 ${p.solid ?? 62}%, transparent 100%)`;
          return <div key={i} style={{position: 'absolute', inset: 0, backgroundImage: `url(${url})`, backgroundSize: `${W}px ${H}px`, WebkitMaskImage: m, maskImage: m,
            transformOrigin: `${(p.ox ?? p.cx) * k}px ${(p.oy ?? p.cy + p.ry) * k}px`, transform: p.t(c)}} />;
        })}
        {pic.extra?.(c, k)}
      </div>
    </div>
  );
};
export const picH = (pic: Pic, w: number) => (w - 20) * pic.ih / pic.iw + 20;
