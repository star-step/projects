import type { ReactNode } from "react";

/** Shadow puppets. Origin is between the feet, y goes up as negative. Angles are in degrees, at the joint. */
const INK = "#160D0A";
type Place = { x: number; y: number; scale?: number; flip?: boolean };

const Puppet = ({ x, y, scale = 1, flip, children }: Place & { children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`} fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </g>
);

const Joint = ({ at, angle, children }: { at: [number, number]; angle: number; children: ReactNode }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`}>{children}</g>
);

/** About 430 tall, facing right. `arm` swings the lamp pole; `stride` swings the legs apart; `glow` is the lamp, 0 to 1. */
export const Ila = ({ arm = 0, stride = 0, glow = 1, ...place }: Place & { arm?: number; stride?: number; glow?: number }) => (
  <Puppet {...place}>
    {[stride, -stride].map((angle, i) => (
      <Joint key={i} at={[i ? 16 : -16, -95]} angle={angle}>
        <path d="M-12 0 H12 L10 80 H34 Q38 95 26 95 H-12 Z" stroke="none" />
      </Joint>
    ))}
    <path d="M-34 -292 Q0 -314 34 -292 L84 -78 Q0 -56 -84 -78 Z" stroke="none" />
    <path d="M-46 -302 L0 -270 L46 -302 L30 -322 H-30 Z" stroke="none" />
    <circle cx={2} cy={-364} r={50} stroke="none" />
    <path d="M44 -376 l20 16 l-18 8 Z" stroke="none" />
    <path d="M-40 -385 Q-78 -368 -84 -318" fill="none" strokeWidth={20} />
    <path d="M-94 -314 l20 2 l-12 28 Z" stroke="none" />
    <Joint at={[18, -268]} angle={arm}>
      <path d="M0 0 L92 34" strokeWidth={34} fill="none" />
      <path d="M78 150 L122 -196" strokeWidth={9} fill="none" />
      <path d="M122 -196 h42 v20" strokeWidth={7} fill="none" />
      <circle cx={164} cy={-134} r={120} fill="url(#lamp)" stroke="none" opacity={glow} />
      <path d="M144 -176 h40 l8 14 v56 l-8 12 h-40 l-8 -12 v-56 Z" fill="none" strokeWidth={8} />
      <ellipse cx={164} cy={-132} rx={11} ry={20} fill="#FFE9A8" stroke="none" opacity={glow} />
    </Joint>
  </Puppet>
);

/** About 330 tall, facing right. `neck` tilts neck and head, `beak` opens it, `turnKey` turns the key on its back. */
export const Bosun = ({ neck = 0, beak = 0, turnKey = 0, ...place }: Place & { neck?: number; beak?: number; turnKey?: number }) => (
  <Puppet {...place}>
    <path d="M-6 0 V-130 M-6 0 h30 M-6 0 l22 -12" strokeWidth={8} fill="none" />
    <path d="M26 -130 L62 -78 L30 -34 M30 -34 l26 6" strokeWidth={8} fill="none" />
    <path d="M-124 -128 Q-60 -204 30 -186 Q66 -174 58 -146 Q30 -112 -40 -120 Z" stroke="none" />
    <circle cx={-34} cy={-150} r={9} fill="#E8A94B" stroke="none" />
    <circle cx={2} cy={-154} r={9} fill="#E8A94B" stroke="none" />
    <path d="M-34 -178 V-212" strokeWidth={9} fill="none" />
    <g transform="translate(-34 -224)">
      <g transform={`scale(${Math.cos((turnKey * Math.PI) / 180)} 1)`} fill="none" strokeWidth={9}>
        <circle cx={-18} r={15} /><circle cx={18} r={15} />
      </g>
    </g>
    <Joint at={[44, -162]} angle={neck}>
      <path d="M0 0 Q48 -36 18 -86 Q2 -124 34 -142" strokeWidth={22} fill="none" />
      <circle cx={40} cy={-146} r={23} stroke="none" />
      <path d="M22 -158 Q-14 -176 -34 -164 Q-8 -152 24 -144 Z" stroke="none" />
      <path d="M50 -160 L156 -140 L54 -138 Z" stroke="none" />
      <Joint at={[54, -140]} angle={beak}><path d="M0 0 L96 4 L0 12 Z" stroke="none" /></Joint>
      <circle cx={44} cy={-150} r={5} fill="#E8A94B" stroke="none" />
    </Joint>
  </Puppet>
);

/** Put this once in each Canvas: the lit sheet behind the puppets, and the lamp's gradient. */
export const Sheet = ({ x = 540, y = 760 }: { x?: number; y?: number }) => (
  <>
    <defs>
      <radialGradient id="sheet" gradientUnits="userSpaceOnUse" cx={x} cy={y} r={1050}>
        <stop offset="0" stopColor="#FFD98A" /><stop offset="0.45" stopColor="#E08A3C" /><stop offset="1" stopColor="#4A1E14" />
      </radialGradient>
      <radialGradient id="lamp"><stop offset="0" stopColor="#FFF3C4" /><stop offset="1" stopColor="#FFF3C4" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#sheet)" />
  </>
);
