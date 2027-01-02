import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Canvas, Line, useCue, useProgress } from "../../../../src/kit";

// The palette of script.json, written out: the scenes load before it does.
const bg = "#CFDF7A", ink = "#20260F", accent = "#8A1550", muted = "#94A84A";
const GREEN = "#17573F";
const BONE = "#FFF8E2";
const SOFT = "#AFC162";

const Label = ({ x, y, size, color, o = 1, children }: {
  x: number; y: number; size: number; color?: string; o?: number; children: ReactNode;
}) => <div style={{ position: "absolute", left: x, top: y, width: 0, display: "flex", justifyContent: "center", fontSize: size, fontWeight: 800, color, opacity: o, lineHeight: 1, whiteSpace: "nowrap" }}>{children}</div>;

type Place = { x: number; y: number; s?: number; flip?: boolean };
const at = ({ x, y, s = 1, flip }: Place) => `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;

/** Both animals face left, feet on y = 0. */
const Rex = ({ jaw = 0, sway = 0, eye = bg, ...place }: Place & { jaw?: number; sway?: number; eye?: string }) => (
  <g transform={at(place)} fill={accent} stroke={accent} strokeLinejoin="round" strokeLinecap="round">
    <g opacity={0.72}>
      <path d="M95 -190 L60 -112 L118 -62 L96 -12" fill="none" strokeWidth={34} />
      <path d="M100 -12 H48" strokeWidth={24} />
    </g>
    <g transform={`rotate(${sway} 60 -200)`}>
      <path strokeWidth={4} d="M-112 -352 C-84 -318 -40 -314 10 -312 C80 -308 120 -288 165 -262 C240 -226 340 -226 452 -262 C360 -186 250 -150 165 -140 C90 -118 0 -122 -52 -180 C-84 -212 -100 -236 -118 -268 Z" />
      <path strokeWidth={4} d="M-312 -330 C-310 -362 -270 -372 -240 -378 C-222 -398 -186 -400 -168 -388 C-130 -386 -108 -368 -96 -336 L-112 -268 L-180 -300 L-306 -304 Z" />
      <g transform={`rotate(${-jaw} -150 -292)`}><path strokeWidth={4} d="M-292 -286 L-180 -290 L-112 -300 L-112 -258 C-150 -248 -240 -256 -288 -268 Z" /></g>
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${-298 + i * 24} -304 l8 15 l8 -15 Z`} fill={BONE} stroke="none" />)}
      <circle cx={-196} cy={-362} r={9} fill={eye} stroke="none" />
      <path d="M-58 -196 L-96 -164 L-122 -176 M-96 -164 L-116 -156" fill="none" strokeWidth={15} />
    </g>
    <path d="M62 -250 C140 -240 130 -150 60 -98 C10 -96 -10 -150 0 -200 Z" strokeWidth={4} />
    <path d="M34 -118 L84 -58 L54 -14" fill="none" strokeWidth={36} />
    <path d="M58 -12 H2" strokeWidth={24} />
  </g>
);

const PLATES: [number, number, number, number][] = [
  [-222, -130, 26, -38], [-180, -165, 38, -30], [-128, -205, 54, -20], [-62, -238, 70, -10], [14, -246, 78, 4], [88, -228, 70, 16], [150, -190, 56, 24], [206, -166, 42, 22], [256, -154, 30, 18],
];
const Plates = ({ fill, stroke = fill }: { fill: string; stroke?: string }) => (
  <>{PLATES.map(([x, y, h, a]) => (
    <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d={`M${-h * 0.28} 14 L${-h * 0.5} ${-h * 0.5} L0 ${-h * 1.2} L${h * 0.5} ${-h * 0.5} L${h * 0.28} 14 Z`} fill={fill} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />
  ))}</>
);
const Steg = ({ sway = 0, ...place }: Place & { sway?: number }) => (
  <g transform={at(place)} fill={GREEN} stroke={GREEN} strokeLinecap="round" strokeLinejoin="round">
    <g opacity={0.72}><path d="M-88 -110 V-12 H-106 M128 -130 L134 -12 H112" fill="none" strokeWidth={36} /></g>
    <Plates fill="#E07A1F" />
    <g transform={`rotate(${sway} 200 -140)`}>
      <path d="M150 -205 C230 -160 320 -150 430 -178 C330 -112 240 -90 150 -82 Z" strokeWidth={4} />
      <path d="M350 -160 L372 -224 M392 -168 L424 -226 M360 -146 L418 -120 M396 -160 L452 -142" stroke="#E07A1F" strokeWidth={11} />
    </g>
    <path strokeWidth={4} d="M-342 -84 C-338 -112 -296 -126 -262 -120 C-216 -126 -176 -172 -104 -212 C-30 -254 62 -254 120 -222 C170 -196 190 -180 200 -170 L190 -88 C110 -62 -80 -58 -146 -86 C-190 -92 -230 -82 -262 -72 C-296 -60 -338 -62 -342 -84 Z" />
    <path d="M-128 -100 L-140 -14 H-160 M92 -130 L72 -66 L84 -14 H58" fill="none" strokeWidth={44} />
    <circle cx={-290} cy={-100} r={7} fill={BONE} stroke="none" />
  </g>
);
const StegBones = ({ color, ...place }: Place & { color: string }) => (
  <g transform={at(place)} stroke={color} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Plates fill={color} />
    <path d="M-258 -104 C-206 -122 -170 -164 -104 -200 C-30 -240 62 -240 120 -208 C200 -150 320 -142 430 -178" strokeWidth={17} strokeDasharray="17 21" />
    {Array.from({ length: 8 }, (_, i) => {
      const x = -104 + i * 25, y = -198 - Math.sin(((i + 1) / 9) * Math.PI) * 30;
      return <path key={i} d={`M${x} ${y} C${x - 32} ${y + 50} ${x - 26} ${y + 100} ${x + 6} ${-86}`} strokeWidth={9} />;
    })}
    <path d="M-340 -84 C-334 -116 -296 -126 -262 -114 L-262 -84 Z" fill={color} strokeWidth={4} />
    <path d="M110 -196 L84 -104 L96 -16 H64 M-122 -176 L-138 -92 L-130 -16 H-158" strokeWidth={17} />
    <path d="M350 -160 L372 -224 M392 -168 L424 -226 M360 -146 L418 -120" strokeWidth={10} />
  </g>
);

/** A walking person, facing right, feet near y = 0, about 300 tall. */
const You = ({ phase, color = ink, ...place }: Place & { phase: number; color?: string }) => {
  const leg = (a: number) => {
    const t = Math.sin(a) * 0.5, k = t - 0.15 - Math.max(0, -Math.cos(a)) * 0.7;
    const kx = Math.sin(t) * 68, ky = -136 + Math.cos(t) * 68;
    const fx = kx + Math.sin(k) * 64, fy = ky + Math.cos(k) * 64;
    return `M0 -136 L${kx} ${ky} L${fx} ${fy} l22 0`;
  };
  const arm = (a: number) => { const t = Math.sin(a) * 0.6; return `M4 -226 L${Math.sin(t) * 50} ${-226 + 50} L${Math.sin(t) * 50 + 34} ${-226 + 84}`; };
  return (
    <g transform={at(place)} stroke={color} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g opacity={0.7}><path d={leg(phase + Math.PI)} strokeWidth={25} /><path d={arm(phase)} strokeWidth={18} /></g>
      <path d="M3 -222 L0 -140" strokeWidth={50} />
      <path d={leg(phase)} strokeWidth={27} /><path d={arm(phase + Math.PI)} strokeWidth={19} stroke={muted} />
      <circle cx={12} cy={-288} r={31} fill={color} stroke="none" />
    </g>
  );
};

/** One shoe print, toes to the right, 100 long. */
const Print = ({ x, y, s = 1, turn = 0, fill = ink, o = 1 }: { x: number; y: number; s?: number; turn?: number; fill?: string; o?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} fill={fill} opacity={o}>
    <path d="M-8 -17 C14 -26 50 -24 50 2 C50 24 16 22 -8 15 Z" /><path d="M-16 -15 L-16 14 C-36 18 -50 12 -50 0 C-50 -14 -36 -19 -16 -15 Z" />
  </g>
);

/** 66 and 80 million years on one line, 6 px to a million years. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const near = p(cue("closer") - 2, 22), far = p(cue("than"), 26);
  const X0 = 120, XR = X0 + 66 * 5.7, XS = XR + 80 * 5.7, Y = 1040;
  return (
    <>
      <Canvas>
        <rect x={0} y={Y} width={1080} height={880} fill={muted} opacity={0.55} />
        <You x={X0} y={Y - 2} s={0.62} phase={1.1 + Math.sin(frame / 14) * 0.25} />
        <Rex x={XR + 4} y={Y} s={0.56} jaw={5 + Math.sin(frame / 8) * 5} sway={Math.sin(frame / 16)} />
        <g transform={`translate(${(1 - far) * 420} 0)`}><Steg x={XS - 120} y={Y} s={0.33} sway={Math.sin(frame / 10) * 4} /></g>
        <rect x={X0} y={1085} width={(XR - X0) * near} height={52} fill={accent} />
        <rect x={XR + 6} y={1085} width={(XS - XR - 6) * far} height={52} fill={GREEN} />
      </Canvas>
      <Line at={-14} y={300} size={170} color={accent}>T. REX</Line>
      <Line at={cue("closer") - 4} y={455} size={92}>closer to you</Line>
      <Line at={cue("than") - 2} y={565} size={78} color={GREEN}>than to Stegosaurus</Line>
      <Label x={(X0 + XR) / 2} y={1165} size={50} color={accent} o={near}>66 million</Label>
      <Label x={(XR + XS) / 2} y={1165} size={50} color={GREEN} o={far}>about 80 million</Label>
      <Label x={540} y={1232} size={38} o={far}>years apart</Label>
    </>
  );
};

const Walking = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const STEP = 190, FR = 16;
  const shift = (frame / FR) * STEP;
  return (
    <>
      <Canvas>
        <circle cx={870} cy={690} r={92} fill={BONE} />
        {[0.25, 0.5].map((k, j) => (
          <g key={j} transform={`translate(${-((shift * k) % 540)} 0)`} fill={muted} opacity={0.5 + j * 0.4}>
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M${i * 540 - 60} 1060 C${i * 540 + 60} ${820 - j * -90} ${i * 540 + 260} ${790 + j * 100} ${i * 540 + 480} 1060 Z`} />)}
          </g>
        ))}
        <rect x={0} y={1040} width={1080} height={880} fill={SOFT} />
        {Array.from({ length: 12 }, (_, i) => {
          const x = 500 - (shift % STEP) - (i - 1) * STEP;
          return x > 560 ? null : <Print key={i} x={x} y={1110 + ((Math.floor(shift / STEP) + i) % 2) * 32} s={1.05} />;
        })}
        <You x={540} y={1060} s={1.25} phase={(frame / FR) * Math.PI} />
      </Canvas>
      <Line at={-14} y={270} size={88}>Walk back in time</Line>
      <Line at={cue("Every") - 2} y={390} size={96} color={accent}>1 step</Line>
      <Line at={cue("one") - 2} y={495} size={80} color={accent}>= 1 million years</Line>
      <div style={{ opacity: p(0) }} />
    </>
  );
};

/** One step, magnified. The bar between the heels is one million years, 840 px. */
const OneStep = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const W = 840, X = 120;
  const old = p(cue("300") - 2, 20), third = p(cue("third") - 4, 20);
  const pulse = 1 + 0.05 * Math.sin(frame / 7) * third;
  return (
    <>
      <Canvas>
        <rect x={X} y={900} width={W * p(-4, 26)} height={130} fill={muted} />
        <rect x={X} y={900} width={W * 0.3 * old} height={130} fill={accent} />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => <path key={i} d={`M${X + i * W / 10} 1040 v${i % 5 ? 20 : 38}`} stroke={ink} strokeWidth={6} opacity={p(i * 2, 8)} />)}
        <g opacity={p(-8, 12)}><Print x={X + 25} y={790} s={1.5} turn={-90} /></g>
        <Print x={X + W - 15} y={790 - (1 - p(6, 16)) * 120} s={1.5} turn={-90} o={p(6, 10)} />
        <g transform={`translate(${X + W * 0.15 + 60} ${640 + Math.sin(frame / 8) * 5}) scale(${pulse * old})`}>
          <path d="M-70 -95 C-70 -165 70 -165 78 -95 C82 -50 66 -26 50 -10 L46 34 C40 58 -34 58 -42 34 L-46 2 C-64 -20 -70 -50 -70 -95 Z" fill={BONE} stroke={ink} strokeWidth={8} />
          <ellipse cx={-20} cy={-62} rx={19} ry={21} fill={ink} /><ellipse cx={38} cy={-62} rx={19} ry={21} fill={ink} />
          <path d="M8 -34 L-2 -12 H18 Z" fill={ink} /><path d="M-32 24 H38 M-16 10 V40 M2 10 V40 M20 10 V40" stroke={ink} strokeWidth={6} />
        </g>
      </Canvas>
      <Line at={-14} y={270} size={88}>Our whole species</Line>
      <Line at={cue("300") - 2} y={390} size={104} color={accent}>300,000 years</Line>
      <Label x={X + W / 2} y={1100} size={50} o={p(8)}>1 step = 1 million years</Label>
      <Label x={X + W / 2} y={1190} size={62} color={accent} o={third}>about a third of a step</Label>
    </>
  );
};

/** The path: one print for every million years, 11 to a row, turning at each end. */
const spot = (i: number) => {
  const row = Math.floor(i / 11), c = i % 11;
  return { x: 350 + (row % 2 ? 10 - c : c) * 65, y: 420 + row * 56, turn: row % 2 ? 180 : 0 };
};
const Path = ({ n }: { n: number }) => (
  <>{Array.from({ length: 146 }, (_, i) => {
    const { x, y, turn } = spot(i);
    const o = Math.max(0, Math.min(1, n - i));
    return <Print key={i} x={x} y={y + (i % 2 ? 9 : -9)} turn={turn} s={0.5 + (1 - o) * 0.25} o={o} fill={i < 66 ? accent : GREEN} />;
  })}</>
);
const Dot = ({ n }: { n: number }) => {
  const { x, y } = spot(Math.max(0, Math.min(145, Math.ceil(n) - 1)));
  return <circle cx={x} cy={y} r={34} fill="none" stroke={ink} strokeWidth={8} />;
};

const Sixty = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const n = interpolate(frame, [0, cue("steps") + 8], [1, 66], { extrapolateRight: "clamp" });
  const meet = p(cue("meet") - 4, 12);
  return (
    <>
      <Canvas>
        <Path n={n} />{n < 66 && <Dot n={n} />}
        <g transform={`translate(${(meet - 1) * 330} 0)`}><Rex x={196} y={775} s={0.31} flip jaw={6 + Math.sin(frame / 6) * 6} /></g>
      </Canvas>
      <Label x={540} y={215} size={130} color={accent}>{Math.round(n)} {Math.round(n) === 1 ? "step" : "steps"}</Label>
      <Line at={cue("meet") - 2} y={900} size={96} color={accent}>The last T. rex</Line>
      <Line at={cue("meet") + 6} y={1000} size={60}>66 million years ago</Line>
    </>
  );
};

const Eighty = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const start = cue("No") - 2;
  const more = interpolate(frame, [start, cue("steps") + 8], [0, 80], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const come = p(cue("steps") + 2, 14);
  return (
    <>
      <Canvas>
        <Path n={66 + more} />{more > 0 && more < 80 && <Dot n={66 + more} />}
        <Rex x={196} y={775} s={0.31} flip jaw={6 + Math.sin(frame / 6) * 6} />
        <g transform={`translate(${(come - 1) * 800} 0)`}><Steg x={560} y={1285} s={0.44} flip sway={Math.sin(frame / 8) * 4} /></g>
      </Canvas>
      <div style={{ opacity: 1 - p(start, 8) }}><Label x={540} y={225} size={98} color={GREEN}>Stegosaurus next?</Label></div>
      <Label x={540} y={215} size={130} color={GREEN} o={p(start + 4, 8)}>+ {Math.round(more)} steps</Label>
    </>
  );
};

const Buried = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const a = p(cue("extinct") - 4, 24), b = p(cue("gone") - 4, 24);
  const px = 11;
  const G = 785;
  return (
    <>
      <Canvas>
        {[["#B9A04E", 0], ["#A5803C", 110], ["#8A6231", 180], ["#5B3D22", 250]].map(([c, y], i) => (
          <path key={i} d={`M0 ${G + Number(y)} ` + (i ? `C270 ${G + Number(y) - 26} 540 ${G + Number(y) + 30} 1080 ${G + Number(y) - 8}` : `H1080`) + ` V1920 H0 Z`} fill={String(c)} />
        ))}
        <path d="M0 1292 C270 1276 540 1306 1080 1284 V1920 H0 Z" fill={bg} />
        <StegBones x={500} y={1262} s={0.66} color={BONE} />
        <Rex x={640 - p(-6, 40) * 60} y={G + 3} s={0.66} jaw={4 + Math.sin(frame / 8) * 4} sway={Math.sin(frame / 15)} />
        <rect x={90} y={292} width={80 * px * a} height={50} fill={GREEN} />
        <rect x={90} y={442} width={66 * px * b} height={50} fill={accent} />
      </Canvas>
      <div style={{ position: "absolute", left: 90, top: 230, whiteSpace: "nowrap", fontSize: 42, fontWeight: 800, color: GREEN, opacity: p(cue("Stegosaurus") - 4) }}>Stegosaurus gone: about 80 million years</div>
      <div style={{ position: "absolute", left: 90, top: 380, fontSize: 42, fontWeight: 800, color: accent, opacity: p(cue("gone") - 8) }}>T. rex gone: 66 million years</div>
      <div style={{ position: "absolute", right: 70, top: 803, fontSize: 36, fontWeight: 800, color: ink }}>illustration</div>
    </>
  );
};

const Museum = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = p(cue("Subscribe") - 3, 14);
  const walk = p(-10, 50);
  return (
    <>
      <Canvas>
        <rect x={0} y={1130} width={1080} height={790} fill={SOFT} />
        <path d="M540 560 L200 1090 H880 Z" fill={BONE} opacity={0.35 + 0.06 * Math.sin(frame / 12)} transform="translate(-195 0)" />
        <rect x={80} y={1040} width={500} height={90} fill={ink} />
        <StegBones x={325} y={1040} s={0.62} flip color={GREEN} />
        <Rex x={815 - walk * 30} y={1200} s={0.54} jaw={3 + 9 * p(cue("ancient") - 4, 10)} sway={Math.sin(frame / 14) * 1.4} />
      </Canvas>
      <Label x={330} y={1062} size={46} color={BONE} o={p(cue("ancient") - 4)}>ANCIENT</Label>
      <div style={{ opacity: 1 - p(cue("Subscribe") - 11, 8) }}>
        <Line at={-14} y={300} size={84}>So long, it had its own</Line>
        <Line at={cue("ancient") - 3} y={420} size={104} color={accent}>ancient dinosaurs</Line>
      </div>
      <div style={{ opacity: sub, transform: `scale(${0.85 + 0.15 * sub})`, transformOrigin: "540px 360px" }}>
        <Label x={540} y={270} size={178} color={accent}>Subscribe</Label>
      </div>
      <Line at={cue("world") - 3} y={505} size={56}>The world you picture, redrawn</Line>
    </>
  );
};

export const scenes = [Opening, Walking, OneStep, Sixty, Eighty, Buried, Museum];
