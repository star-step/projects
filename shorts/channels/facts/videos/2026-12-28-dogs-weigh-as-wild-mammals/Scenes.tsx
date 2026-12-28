import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Bat, Cow, Deer, Dog, Elephant, Mouse, Person } from "./Animals";

const { bg, ink, accent, muted } = script.palette;
const wild = { fill: ink, cut: bg };
const tame = { fill: accent, cut: bg };

const Label = ({ x, y, w, size, color, opacity = 1, align = "center", children }: {
  x: number; y: number; w: number; size: number; color?: string; opacity?: number; align?: "center" | "left"; children: ReactNode;
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, fontSize: size, fontWeight: 800, lineHeight: 1.05, textAlign: align, color, opacity }}>{children}</div>
);

/** A plank on a pivot; children stand on the plank, whose top is y = 0. */
const Seesaw = ({ y, angle, children }: { y: number; angle: number; children: ReactNode }) => (
  <g transform={`translate(540 ${y})`}>
    <path d="M0 10 L78 124 H-78 Z" fill={muted} stroke={muted} strokeWidth={12} strokeLinejoin="round" />
    <rect x={-470} y={124} width={940} height={10} rx={5} fill={muted} />
    <g transform={`rotate(${angle})`}>
      <rect x={-470} y={0} width={940} height={24} rx={12} fill={ink} />
      {children}
    </g>
  </g>
);

const Balance = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const level = cue("combined");
  const t = Math.min(1, frame / level);
  const angle = frame < level ? 7 * Math.cos(t * Math.PI * 2.5) * (1 - t * 0.6) : 1.4 * Math.exp(-(frame - level) / 7) * Math.sin((frame - level) / 2);
  return (
    <>
      <Canvas>
        <Seesaw y={1100} angle={angle}>
          <Elephant x={-240} y={0} s={1.02} trunk={Math.sin(frame / 9) * 4} {...wild} />
          <Deer x={-300} y={-246} s={0.62} {...wild} />
          <Mouse x={-146} y={-264} s={0.3} {...wild} />
          <Dog x={250} y={0} s={1.5} wag={Math.sin(frame / 3)} {...tame} />
        </Seesaw>
        <Bat x={420} y={600 + Math.sin(frame / 8) * 14} s={0.55} flap={Math.sin(frame / 2.5)} {...wild} />
      </Canvas>
      <Label x={70} y={330} w={450} size={66} opacity={p(cue("every"))}>every wild<br />land mammal</Label>
      <Label x={570} y={330} w={440} size={66} color={accent}>the world’s<br />dogs</Label>
    </>
  );
};

const Everyone = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const pop = (word: string) => p(cue(word) - 3, 10);
  return (
    <>
      <Canvas>
        <Elephant x={300 - (1 - p(0, 24)) * 60} y={610} s={1.3} trunk={Math.sin(frame / 10) * 6} {...wild} />
        <Deer x={800} y={610} s={1.25 * pop("deer")} {...wild} />
        <Mouse x={290 + Math.sin(frame / 14) * 24} y={900} s={1.3 * pop("mouse")} {...wild} />
        <Bat x={780} y={810 + Math.sin(frame / 9) * 16} s={1.15 * pop("bat")} flap={Math.sin(frame / 3)} {...wild} />
      </Canvas>
      <Line at={cue("6,000")} y={1040} size={100}>6,000+ species</Line>
      <Line at={cue("20")} y={1180} size={92} color={accent}>≈ 20 million tonnes</Line>
    </>
  );
};

const OneSpecies = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const hop = Math.max(0, Math.sin((frame - cue("one")) / 3)) * 26 * (1 - p(cue("one"), 24)) * (frame > cue("one") ? 1 : 0);
  return (
    <>
      <Canvas>
        <circle cx={540} cy={700} r={300 + p(0, 20) * 30} fill={muted} opacity={0.45} />
        <Dog x={530} y={1000 - hop} s={2} wag={Math.sin(frame / 3)} {...tame} />
      </Canvas>
      <Line at={cue("one")} y={280} size={110}>1 species</Line>
      <Line at={cue("20")} y={1130} size={92} color={accent}>≈ 20 million tonnes</Line>
      <Line at={cue("Scientists")} y={1235} size={46} weight={500}>scientists’ estimate</Line>
    </>
  );
};

/** Areas are to scale: 20, 20, 390 and 420 million tonnes. */
const Weights = () => {
  const cue = useCue();
  const p = useProgress();
  const side = (tonnes: number) => 21.4 * Math.sqrt(tonnes);
  const human = p(cue("Humans"), 24), cattle = p(cue("cattle"), 24);
  const start = p(0, 16);
  const floor = 1230;
  const Block = ({ x, y, size, color, grow }: { x: number; y: number; size: number; color: string; grow: number }) => (
    <rect x={x + (size * (1 - grow)) / 2} y={y - size * grow} width={size * grow} height={size * grow} rx={10 * grow} fill={color} />
  );
  return (
    <>
      <Canvas>
        <Block x={80} y={346} size={side(20)} color={ink} grow={0.6 + 0.4 * start} />
        <Block x={80} y={476} size={side(20)} color={accent} grow={0.6 + 0.4 * start} />
        <Block x={80} y={floor} size={side(390)} color={muted} grow={human} />
        <Block x={562} y={floor} size={side(420)} color={muted} grow={cattle} />
        <g opacity={human}><Person x={80 + side(390) / 2} y={floor - 60} s={1.2 * human} fill={ink} cut={muted} /></g>
        <g opacity={cattle}><Cow x={562 + side(420) / 2} y={floor - 90} s={1.15 * cattle} fill={ink} cut={muted} /></g>
      </Canvas>
      <Label x={205} y={270} w={800} size={56} align="left">Wild land mammals: 20</Label>
      <Label x={205} y={400} w={800} size={56} align="left" color={accent}>Dogs: 20</Label>
      <Label x={80} y={525} w={900} size={40} align="left">million tonnes, estimated</Label>
      <Label x={80} y={618} w={422} size={56} opacity={human}>Humans</Label>
      <Label x={80} y={680} w={422} size={94} opacity={p(cue("390"))}>390</Label>
      <Label x={562} y={618} w={438} size={56} opacity={cattle}>Cattle</Label>
      <Label x={562} y={680} w={438} size={94} opacity={p(cue("420"))}>420</Label>
    </>
  );
};

/** Fifty animals, each one million tonnes; twenty are left today. */
const Lost = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const past = cue("1850"), gone = cue("More");
  const then = frame >= past && frame < gone;
  return (
    <>
      <Canvas>
        {Array.from({ length: 50 }, (_, i) => {
          const x = 135 + (i % 10) * 90, y = 620 + Math.floor(i / 10) * 118 + Math.sin(frame / 8 + i) * 4;
          const lost = i >= 20;
          const order = (i * 7) % 30;
          const seen = lost ? p(past + order * 0.6, 10) : 1;
          const left = lost ? p(gone + order * 1.1, 20) : 0;
          const Animal = i % 2 ? Deer : Elephant;
          return (
            <g key={i}>
              {lost && <circle cx={x} cy={y - 26} r={9} fill={muted} opacity={left} />}
              <g opacity={seen * (1 - left)}><Animal x={x} y={y - left * 50} s={i % 2 ? 0.27 : 0.23} {...wild} /></g>
            </g>
          );
        })}
      </Canvas>
      <Label x={70} y={225} w={940} size={150}>{then ? "1850" : "Today"}</Label>
      <Label x={70} y={400} w={940} size={80} color={accent} opacity={then ? p(cue("50")) : frame < past ? 1 : p(gone)}>
        ≈ {then ? 50 : 20} million tonnes
      </Label>
      <Line at={0} y={1190} size={46} weight={500}>1 icon = 1 million tonnes</Line>
    </>
  );
};

const Together = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const settle = 1 - p(cue("scales"), 30);
  return (
    <>
      <Canvas>
        <circle cx={540} cy={520 + (frame / frames) * 130} r={310} fill={accent} />
        <Seesaw y={1000} angle={Math.sin(frame / 14) * 1.8 * settle}>
          <Elephant x={-245} y={0} s={1.3} trunk={Math.sin(frame / 12) * 6} {...wild} />
          <Dog x={255} y={0} s={1.3} wag={Math.sin(frame / 3.5)} {...wild} flip />
        </Seesaw>
      </Canvas>
      <Label x={70} y={1165} w={440} size={54} opacity={p(cue("weighs"))}>the wild</Label>
      <Label x={570} y={1165} w={440} size={54} color={accent} opacity={p(cue("best"))}>best friend</Label>
    </>
  );
};

export const scenes = [Balance, Everyone, OneSpecies, Weights, Lost, Together];
