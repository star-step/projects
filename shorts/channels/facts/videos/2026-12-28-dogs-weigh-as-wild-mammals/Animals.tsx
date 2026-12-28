import type { ReactNode } from "react";

/** Flat animals. Each stands on y = 0, is centred on x = 0 and faces right. `cut` is the colour of eyes and gaps. */
type Look = { x: number; y: number; s: number; fill: string; cut: string; flip?: boolean };
const Put = ({ x, y, s, flip, children }: Look & { children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} strokeLinecap="round" strokeLinejoin="round">{children}</g>
);

export const Elephant = (a: Look & { trunk?: number }) => (
  <Put {...a}>
    <path d="M-150 -60 C-172 -90 -170 -130 -158 -160" stroke={a.fill} strokeWidth={9} fill="none" />
    <path d="M-160 0 L-160 -140 C-160 -225 -100 -250 -20 -245 C30 -242 60 -225 80 -190 L80 0 L24 0 L24 -80 L-104 -80 L-104 0 Z" fill={a.fill} />
    <g transform={`rotate(${a.trunk ?? 0} 120 -190)`}>
      <circle cx={95} cy={-200} r={64} fill={a.fill} />
      <path d="M136 -190 C168 -150 150 -100 158 -62 C162 -38 184 -36 192 -54" stroke={a.fill} strokeWidth={30} fill="none" />
      <path d="M70 -246 C20 -262 -8 -220 6 -176 C16 -146 48 -140 68 -164 C80 -190 82 -220 70 -246 Z" fill={a.fill} stroke={a.cut} strokeWidth={7} />
      <circle cx={116} cy={-212} r={7} fill={a.cut} />
    </g>
  </Put>
);

export const Deer = (a: Look) => (
  <Put {...a}>
    <path d="M-62 -92 L-66 0 M-40 -92 L-40 0 M38 -92 L38 0 M58 -92 L64 0" stroke={a.fill} strokeWidth={12} />
    <path d="M-78 -118 C-78 -148 -40 -146 0 -142 C24 -140 40 -160 50 -196 L82 -190 C80 -140 78 -84 40 -82 L-50 -84 C-70 -86 -78 -98 -78 -118 Z" fill={a.fill} />
    <path d="M-74 -128 l-16 -14" stroke={a.fill} strokeWidth={13} />
    <path d="M46 -200 C50 -222 76 -222 90 -208 L118 -192 C122 -180 112 -174 98 -176 L62 -178 Z" fill={a.fill} />
    <path d="M50 -208 l-24 -10" stroke={a.fill} strokeWidth={12} />
    <path d="M62 -216 C50 -250 40 -266 46 -296 M53 -244 L28 -262 M46 -272 L24 -292 M74 -216 C84 -246 98 -258 98 -290 M84 -244 L110 -256 M96 -270 L118 -288" stroke={a.fill} strokeWidth={8} fill="none" />
    <circle cx={80} cy={-200} r={4.5} fill={a.cut} />
  </Put>
);

export const Mouse = (a: Look) => (
  <Put {...a}>
    <path d="M-70 -12 C-120 -4 -130 -50 -164 -34" stroke={a.fill} strokeWidth={7} fill="none" />
    <path d="M-76 0 C-92 -60 -40 -96 10 -84 C50 -76 84 -44 100 -22 C104 -10 96 0 84 0 Z" fill={a.fill} />
    <circle cx={22} cy={-82} r={27} fill={a.fill} stroke={a.cut} strokeWidth={6} />
    <circle cx={62} cy={-38} r={6} fill={a.cut} />
  </Put>
);

/** Hangs in the air: its centre is at y = 0. `flap` runs from -1 to 1. */
export const Bat = ({ flap = 0, ...a }: Look & { flap?: number }) => {
  const wing = <path d="M0 -14 C40 -30 60 -66 90 -74 C130 -64 160 -30 172 16 C150 2 130 4 118 24 C104 8 84 8 72 30 C54 14 30 14 0 30 Z" fill={a.fill} />;
  return (
    <Put {...a}>
      <g transform={`rotate(${flap * 16}) `}>{wing}</g>
      <g transform={`scale(-1 1) rotate(${flap * 16})`}>{wing}</g>
      <ellipse cx={0} cy={8} rx={24} ry={40} fill={a.fill} />
      <path d="M-24 -30 L-24 -72 L-8 -52 L8 -52 L24 -72 L24 -30 C24 -8 -24 -8 -24 -30 Z" fill={a.fill} />
      <circle cx={-9} cy={-34} r={4.5} fill={a.cut} /><circle cx={9} cy={-34} r={4.5} fill={a.cut} />
    </Put>
  );
};

/** A sitting dog. `wag` runs from -1 to 1. */
export const Dog = ({ wag = 0, ...a }: Look & { wag?: number }) => (
  <Put {...a}>
    <g transform={`rotate(${wag * 14} -70 -20)`}><path d="M-66 -18 C-110 -20 -128 -50 -122 -88" stroke={a.fill} strokeWidth={20} fill="none" /></g>
    <path d="M-84 0 C-100 -60 -62 -96 -30 -130 C-14 -148 -8 -170 -4 -196 L70 -180 C72 -140 66 -110 62 -80 L62 -22 L78 -18 C90 -14 90 0 80 0 L26 0 L24 -58 C10 -40 0 -30 -8 -22 L6 -18 C14 -12 12 0 2 0 Z" fill={a.fill} />
    <path d="M-12 -214 C-14 -262 30 -280 62 -264 C76 -258 82 -246 86 -236 L124 -226 C136 -222 136 -200 122 -194 C100 -184 80 -182 64 -168 C30 -160 -8 -176 -12 -214 Z" fill={a.fill} />
    <path d="M20 -262 C-14 -270 -38 -240 -38 -194 C-36 -172 -12 -172 -4 -190 C6 -212 22 -230 20 -262 Z" fill={a.fill} stroke={a.cut} strokeWidth={7} />
    <circle cx={60} cy={-234} r={7} fill={a.cut} />
    <path d="M-6 -166 C16 -150 44 -150 66 -160" stroke={a.cut} strokeWidth={11} fill="none" />
  </Put>
);

export const Cow = (a: Look) => (
  <Put {...a}>
    <path d="M-126 -160 C-150 -130 -140 -100 -146 -70" stroke={a.fill} strokeWidth={9} fill="none" />
    <path d="M-130 0 L-130 -140 C-130 -170 -116 -178 -90 -178 L60 -178 L84 -190 L110 -130 L84 -90 L84 0 L54 0 L50 -68 L-86 -68 L-98 0 Z" fill={a.fill} />
    <path d="M-60 -68 q24 34 48 0 Z" fill={a.fill} />
    <path d="M70 -204 C90 -222 122 -218 132 -200 L158 -140 C160 -122 136 -112 122 -122 L82 -160 Z" fill={a.fill} />
    <path d="M78 -196 L46 -204" stroke={a.fill} strokeWidth={17} />
    <path d="M92 -212 C84 -230 92 -244 106 -246" stroke={a.fill} strokeWidth={10} fill="none" />
    <circle cx={114} cy={-184} r={6} fill={a.cut} />
    <path d="M-80 -178 C-84 -130 -40 -120 -20 -150 C-10 -166 -16 -178 -20 -178 Z M20 -120 C44 -140 62 -116 50 -98 C36 -84 8 -96 20 -120 Z" fill={a.cut} />
  </Put>
);

export const Person = (a: Look) => (
  <Put {...a}>
    <circle cx={0} cy={-222} r={30} fill={a.fill} />
    <path d="M-28 -184 H28 C46 -184 52 -172 52 -156 V-96 C52 -82 32 -82 32 -96 V-146 V-8 C32 4 6 4 6 -8 V-88 H-6 V-8 C-6 4 -32 4 -32 -8 V-146 V-96 C-32 -82 -52 -82 -52 -96 V-156 C-52 -172 -46 -184 -28 -184 Z" fill={a.fill} />
  </Put>
);
