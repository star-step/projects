import type { ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress } from "../../../../src/kit";

const FAT = "#FFBE2E";
const WATER = "#2F7FE0";
const PALE = "#FFF3EC";

const Label = ({ x, y, size, color, weight = 800, o = 1, children }: {
  x: number; y: number; size: number; color?: string; weight?: 500 | 800; o?: number; children: ReactNode;
}) => <div style={{ position: "absolute", left: x, top: y, fontSize: size, fontWeight: weight, color, opacity: o, lineHeight: 1.05, whiteSpace: "nowrap" }}>{children}</div>;

/** Carbon dioxide: one dark carbon between two oxygens. */
const Gas = ({ x, y, s = 1, turn = 0, o = 1 }: { x: number; y: number; s?: number; turn?: number; o?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} opacity={o}>
    <circle cx={-34} r={25} fill={palette.accent} /><circle cx={34} r={25} fill={palette.accent} /><circle r={29} fill={palette.ink} />
  </g>
);
const Water = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <circle cx={-27} cy={22} r={16} fill={PALE} /><circle cx={27} cy={22} r={16} fill={PALE} /><circle r={27} fill={palette.accent} />
  </g>
);

const BUST = "M250 1280 C250 1080 330 1020 425 985 L425 900 C330 860 285 760 300 650 C315 510 430 430 565 440 C685 450 742 525 745 620 L750 665 C766 712 800 745 808 768 C812 786 792 795 770 797 L778 828 L752 846 L776 866 L762 892 C770 935 742 958 690 956 L625 952 L628 995 C745 1040 802 1130 810 1280 Z";

const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const shrink = 1 - 0.7 * p(cue("fat"), 75);
  return (
    <>
      <Canvas>
        <g transform="translate(-130 190) scale(.85)">
          <path d={BUST} fill={palette.ink} />
          <ellipse cx={530} cy={1175} rx={150 * shrink} ry={78 * shrink} fill={FAT} />
        </g>
        {Array.from({ length: 12 }, (_, i) => {
          const t = ((frame + 30 + i * 9.34) % 112) / 112;
          const inside = t < 0.4;
          if (inside) {
            const k = t / 0.4;
            const x = interpolate(k, [0, 0.65, 1], [320, 322, 500]);
            const y = interpolate(k, [0, 0.65, 1], [1170, 925, 909]);
            return <circle key={i} cx={x} cy={y} r={15} fill={FAT} />;
          }
          const k = (t - 0.4) / 0.6;
          return <Gas key={i} x={560 + k * 370} y={909 + k * ([-300, 60, -120, 170, -210, -30][i % 6])} s={0.45 + k * 0.5} turn={random(`r${i}`) * 180 + frame} o={Math.min(1, (1 - k) * 4)} />;
        })}
      </Canvas>
      <Line at={-14} y={290} size={92}>Where does fat go?</Line>
      <Line at={cue("breathed") - 3} y={410} size={88} color={palette.accent}>Out with your breath</Line>
    </>
  );
};

/** 150 people, drawn as 15 by 10. */
const Survey = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const no = p(cue("atoms"), 10);
  const bubble = p(cue("energy") - 4, 12);
  return (
    <>
      <Canvas>
        {Array.from({ length: 150 }, (_, i) => {
          const c = i % 15, r = Math.floor(i / 15);
          const a = p(r * 3 + c - 12, 10);
          const bob = Math.sin(frame / 9 + c * 0.7 + r) * 3;
          return (
            <g key={i} transform={`translate(${120 + c * 60} ${790 + r * 50 + bob}) scale(${a})`} fill={[palette.ink, palette.accent, "#B4472F"][Math.floor(c / 5)]}>
              <circle cy={-9} r={10} /><path d="M-17 20 Q-17 4 0 4 Q17 4 17 20 Z" />
            </g>
          );
        })}
        <g transform={`translate(540 700) scale(${bubble}) translate(-540 -700)`}>
          <path d="M170 250 H910 Q950 250 950 290 V600 Q950 640 910 640 H590 L540 705 L490 640 H170 Q130 640 130 600 V290 Q130 250 170 250 Z" fill={PALE} />
          <path d="M270 560 C190 500 220 420 265 385 C262 425 285 430 292 412 C310 375 292 340 282 318 C350 345 400 430 380 490 C370 530 340 560 270 560 Z" fill="#E4572E" />
          <path d="M292 556 C255 530 265 490 296 462 C300 490 335 500 325 535 C320 552 306 558 292 556 Z" fill={FAT} />
        </g>
        <path d="M200 590 L880 300" stroke={palette.accent} strokeWidth={26} strokeLinecap="round" strokeDasharray={740} strokeDashoffset={740 * (1 - no)} opacity={no > 0 ? 1 : 0} />
      </Canvas>
      <Label x={440} y={345} size={100} o={bubble}>energy</Label>
      <Label x={440} y={450} size={100} o={bubble}>or heat?</Label>
      <div style={{ opacity: 1 - p(cue("said") - 6, 8) }}>
        <Line at={cue("more") - 4} y={275} size={84}>More than half of</Line>
        <Line at={cue("150")} y={440} size={240} color={palette.accent}>150</Line>
        <Line at={cue("doctors") + 4} y={615} size={58} weight={500}>doctors, dietitians, trainers</Line>
      </div>
    </>
  );
};

const Atom = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => <circle cx={x} cy={y} r={r} fill={fill} />;

/** A fat molecule: three long carbon chains on one short spine. Chain length is shortened. */
const Fat = ({ wave }: { wave: number }) => (
  <g>
    <path d="M150 470 V810" stroke={palette.ink} strokeWidth={10} />
    {[470, 640, 810].map((y, row) => (
      <g key={y}>
        <path d={`M320 ${y} H914`} stroke={FAT} strokeWidth={66} strokeLinecap="round" />
        <path d={`M150 ${y} H250 ` + Array.from({ length: 10 }, (_, i) => `L${320 + i * 66} ${y + (i % 2 ? 18 : -18) + Math.sin(wave + i * 0.5 + row) * 7}`).join(" ")} stroke={palette.ink} strokeWidth={10} fill="none" />
        <Atom x={150} y={y} r={27} fill={palette.ink} />
        <Atom x={236} y={y} r={25} fill={palette.accent} />
        {Array.from({ length: 10 }, (_, i) => {
          const cx = 320 + i * 66, d = i % 2 ? 1 : -1, cy = y + d * 18 + Math.sin(wave + i * 0.5 + row) * 7;
          return (
            <g key={i}>
              {i === 0 ? <Atom x={cx} y={cy - 46} r={25} fill={palette.accent} /> : [-15, 15].map((h) => <circle key={h} cx={cx + h} cy={cy + d * 33} r={13} fill={PALE} stroke={palette.ink} strokeWidth={3} />)}
              <Atom x={cx} y={cy} r={25} fill={palette.ink} />
            </g>
          );
        })}
      </g>
    ))}
  </g>
);

const Chemistry = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const gone = p(cue("out") - 6, 14);
  const o2 = p(cue("combine"), 55);
  const key = (x: number, at: string, fill: string, name: string, r: number) => (
    <div style={{ opacity: p(cue(at)) * (1 - gone) }}>
      <svg width={70} height={70} style={{ position: "absolute", left: x, top: 1000 }}><circle cx={35} cy={35} r={r} fill={fill} /></svg>
      <Label x={x + 72} y={1008} size={50}>{name}</Label>
    </div>
  );
  const co = p(cue("out") + 2, 14), wa = p(cue("water") - 4, 14);
  return (
    <>
      <Canvas>
        <g opacity={1 - gone} transform={`translate(0 ${45})`}><Fat wave={frame / 10} /></g>
        {Array.from({ length: 8 }, (_, i) => {
          const x = 140 + i * 115, y = 1240 - o2 * (330 - (i % 3) * 45) + Math.sin(frame / 8 + i) * 8;
          return <g key={i} opacity={Math.min(1, o2 * 5) * (1 - gone)} transform={`translate(${x} ${1230 - (1230 - y) * 0.3}) rotate(${i * 40 + frame})`}><circle cx={-19} r={23} fill={palette.accent} /><circle cx={19} r={23} fill={palette.accent} /></g>;
        })}
        <Gas x={300} y={600 + Math.sin(frame / 9) * 14} s={3.3 * co} turn={-12} />
        <Water x={790} y={585 + Math.sin(frame / 9 + 2) * 14} s={3.3 * wa} />
      </Canvas>
      <div style={{ opacity: 1 - gone }}><Line at={-14} y={290} size={100}>A fat molecule</Line><Line at={4} y={375} size={42} weight={500}>simplified</Line></div>
      {key(110, "carbon", palette.ink, "carbon", 27)}{key(390, "hydrogen", PALE, "hydrogen", 20)}{key(730, "oxygen", palette.accent, "oxygen", 27)}
      <div style={{ position: "absolute", left: 70, width: 460, top: 840, textAlign: "center", fontSize: 74, fontWeight: 800, lineHeight: 1.05, color: palette.accent, opacity: co }}>carbon dioxide</div>
      <div style={{ position: "absolute", left: 560, width: 460, top: 840, textAlign: "center", fontSize: 74, fontWeight: 800, opacity: wa }}>water</div>
    </>
  );
};

/** One bar, 10 kg tall at 88 px a kilo, cut to scale at 8.4. */
const Split = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const K = 88, top = 370, h1 = 8.4 * K, h2 = 1.6 * K;
  const a = p(cue("84"), 20), b = p(cue("16"), 20);
  const drop = b * 28;
  return (
    <>
      <Canvas>
        <rect x={100} y={top - a * 14} width={360} height={h1} fill={FAT} />
        <rect x={100} y={top - a * 14 + h1 * (1 - a)} width={360} height={h1 * a} fill={palette.accent} />
        <rect x={100} y={top + h1 + drop} width={360} height={h2} fill={b > 0 ? WATER : FAT} />
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1={100} x2={460} y1={top + (i + 1) * K + (i >= 8 ? drop : -a * 14)} y2={top + (i + 1) * K + (i >= 8 ? drop : -a * 14)} stroke={palette.bg} strokeWidth={5} />)}
        {Array.from({ length: 9 }, (_, i) => {
          const t = ((frame + i * 13) % 110) / 110;
          return <Gas key={i} x={540 + random(`x${i}`) * 400} y={640 - t * 240} s={0.6} turn={i * 50 + frame} o={a * Math.sin(Math.PI * t)} />;
        })}
      </Canvas>
      <Line at={-14} y={270} size={84}>10 kilos of fat</Line>
      <Label x={510} y={690} size={150} color={palette.accent} o={a}>8.4 kg</Label>
      <Label x={516} y={850} size={48} weight={500} o={p(cue("lungs"))}>out through the lungs</Label>
      <Label x={510} y={1085} size={120} o={b}>1.6 kg</Label>
      <Label x={516} y={1210} size={48} weight={500} o={p(cue("water"))}>becomes water</Label>
    </>
  );
};

const LUNG = "M-22 -120 C-70 -170 -150 -90 -178 30 C-196 110 -190 190 -150 190 C-100 190 -22 160 -22 90 Z";

const Harder = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const use = p(cue("cells") - 4, 45);
  const calm = p(cue("gas") - 6, 12);
  const breath = 1 + (0.11 * (1 - calm) + 0.03) * Math.sin(frame / 3.2 * (calm > 0 ? 0.6 : 1));
  const side = 300 * Math.sqrt(1 - use * 0.55);
  return (
    <>
      <Canvas>
        <g transform={`translate(540 650)`}>
          <path d="M0 -240 V-100 M0 -110 L-60 -20 M0 -110 L60 -20" stroke={palette.ink} strokeWidth={34} strokeLinecap="round" fill="none" />
          <g transform={`scale(${breath})`} fill={palette.muted} stroke={palette.ink} strokeWidth={10}><path d={LUNG} /><path d={LUNG} transform="scale(-1 1)" /></g>
        </g>
        <rect x={540 - side / 2} y={1230 - side} width={side} height={side} rx={26} fill={FAT} />
        {Array.from({ length: 10 }, (_, i) => {
          const t = ((frame + i * 9) % 60) / 60;
          const s = i % 2 ? 1 : -1;
          return <Gas key={i} x={540 + s * (170 + 90 * Math.sin(t * 2.6) + (i % 3) * 30)} y={1130 - t * 420} s={0.7} turn={i * 50 + frame * 2} o={Math.min(1, use * 3) * Math.sin(Math.PI * t)} />;
        })}
      </Canvas>
      <div style={{ opacity: 1 - calm }}><Line at={-14} y={290} size={92}>Breathe harder?</Line></div>
      <div style={{ opacity: p(cue("speed")) * (1 - calm), position: "absolute", left: 0, right: 0, top: 1055, textAlign: "center", fontSize: 62, fontWeight: 800, lineHeight: 1 }}>same<br />fat</div>
      <Line at={cue("gas")} y={290} size={92} color={palette.accent}>Cells make the gas</Line>
    </>
  );
};

const Leaf = ({ x, y, a, s }: { x: number; y: number; a: number; s: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <path d="M0 0 C60 -90 190 -100 270 0 C190 80 60 70 0 0 Z" fill={palette.accent} /><path d="M10 0 H220" stroke={palette.bg} strokeWidth={7} strokeLinecap="round" />
  </g>
);

const Ending = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = p(cue("subscribe") - 4, 14);
  const sway = Math.sin(frame / 18) * 3;
  const grow = (i: number) => p(cue("leaves") - 8 + i * 12, 30);
  const stem = 0.35 + 0.65 * p(0, 90);
  const leaves: [number, number, number][] = [[1120, -18, 1], [1040, 198, 1], [950, -28, 0.95], [870, 210, 0.9], [790, -38, 0.8], [730, 228, 0.7], [690, -88, 0.62]];
  return (
    <>
      <Canvas>
        <g transform={`rotate(${sway} 540 1270)`}>
          <path d="M540 1270 V690" stroke={palette.ink} strokeWidth={22} strokeLinecap="round" strokeDasharray={580} strokeDashoffset={580 * (1 - stem)} />
          {leaves.map(([y, a, s], i) => <Leaf key={i} x={540} y={y} a={a} s={s * grow(i)} />)}
        </g>
        <path d="M330 1280 Q540 1215 750 1280 Z" fill={palette.ink} />
        {Array.from({ length: 12 }, (_, i) => {
          const t = ((frame + i * 11) % 132) / 132;
          const from = i % 2 ? 1000 : 80;
          return <Gas key={i} x={from + (540 - from) * t * 0.85} y={500 + random(`g${i}`) * 300 + t * 200} s={0.75 * (1 - t * 0.5)} turn={i * 47 + frame} o={Math.sin(Math.PI * t)} />;
        })}
      </Canvas>
      <div style={{ opacity: 1 - sub }}>
        <Line at={-14} y={300} size={92}>Same gas, new leaf</Line>
        <Line at={cue("gone")} y={425} size={92} color={palette.accent}>Not gone. In the air.</Line>
      </div>
      <Line at={cue("subscribe") - 2} y={340} size={178} color={palette.accent}>Subscribe</Line>
      <Line at={cue("every")} y={480} size={54} weight={500}>something ordinary turns strange</Line>
    </>
  );
};

export const scenes = [Opening, Survey, Chemistry, Split, Harder, Ending];
