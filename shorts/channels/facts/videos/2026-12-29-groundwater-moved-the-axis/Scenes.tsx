import { useId } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import script from "./script.json";
import land from "./land.json"; // dots on land, from Natural Earth (public domain)
import { Canvas, Line, useCue, useProgress } from "../../../../src/kit";

const { bg, ink, accent, muted } = script.palette;
const white = "#FFF8E4", sea = "#5FA8F5", green = "#2F7D4F";
const rad = Math.PI / 180;

/** Dotted globe. `turn` spins it, `lean` tips its axis on the page, `view` is the latitude facing us. */
const Globe = ({ x, y, r, turn, lean, view = 22 }: { x: number; y: number; r: number; turn: number; lean: number; view?: number }) => {
  const sv = Math.sin(view * rad), cv = Math.cos(view * rad);
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean})`}>
      <circle r={r} fill={accent} />
      {land.map(([lon, lat], i) => {
        const l = (lon + turn) * rad, p = lat * rad;
        const z = Math.sin(p) * sv + Math.cos(p) * Math.cos(l) * cv;
        if (z < 0.04) return null;
        const px = Math.cos(p) * Math.sin(l), py = Math.sin(p) * cv - Math.cos(p) * Math.cos(l) * sv;
        return <circle key={i} cx={px * r} cy={-py * r} r={r * 0.026 * (0.45 + 0.55 * z)} fill={bg} />;
      })}
    </g>
  );
};

const Axis = ({ x, y, half, lean, color, dashed }: { x: number; y: number; half: number; lean: number; color: string; dashed?: boolean }) => (
  <line x1={0} x2={0} y1={-half} y2={half} transform={`translate(${x} ${y}) rotate(${lean})`} stroke={color} strokeWidth={dashed ? 9 : 18} strokeLinecap="round" strokeDasharray={dashed ? "4 24" : undefined} />
);

/** Village hand pump for water, standing on y = 0, spout to the right. */
const Pump = ({ x, y, s, phase = 0, turn = 0, color = ink }: { x: number; y: number; s: number; phase?: number; turn?: number; color?: string }) => {
  const nod = Math.sin(useCurrentFrame() / 5 + phase) * 16;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <rect x={-46} y={-16} width={92} height={18} rx={5} fill={color} />
      <rect x={-22} y={-150} width={44} height={140} fill={color} />
      <rect x={-32} y={-162} width={64} height={18} rx={6} fill={color} />
      <path d="M10 -112 H62 Q80 -112 80 -92 V-72" fill="none" stroke={color} strokeWidth={22} />
      <rect x={-6} y={-196} width={12} height={40} fill={color} />
      <path d="M22 0 H-60 Q-112 4 -122 74" transform={`translate(0 -192) rotate(${nod})`} fill="none" stroke={color} strokeWidth={15} strokeLinecap="round" />
    </g>
  );
};

const Drop = ({ x, y, s, o = 1, color = accent }: { x: number; y: number; s: number; o?: number; color?: string }) => (
  <path d="M0 -30 C14 -8 22 2 22 14 A22 22 0 0 1 -22 14 C-22 2 -14 -8 0 -30 Z" transform={`translate(${x} ${y}) scale(${s})`} fill={color} opacity={o} />
);

const Note = ({ y = 1240, children = "illustration, not to scale" }: { y?: number; children?: string }) => <Line at={-20} y={y} size={36} weight={500}>{children}</Line>;

const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const move = useProgress()(cue("axis") - 2, 26);
  const cx = 540, cy = 730, r = 330, lean = move * 11;
  return (
    <>
      <Canvas>
        <Axis x={cx} y={cy} half={465} lean={0} color={muted} dashed />
        <Axis x={cx} y={cy} half={465} lean={lean} color={ink} />
        <Globe x={cx} y={cy} r={r} turn={70 + frame * 0.9} lean={lean} />
        {[-128, -92, -56, 50, 86, 122].map((a, i) => {
          const at = (a + lean) * rad, px = cx + Math.sin(at) * (r - 4), py = cy - Math.cos(at) * (r - 4);
          const t = ((frame + i * 9) % 32) / 32, out = r + 70 + t * 75, da = at + 0.17;
          return (
            <g key={a}>
              <Pump x={px} y={py} s={0.62} turn={a + lean} phase={i * 1.3} />
              <Drop x={cx + Math.sin(da) * out} y={cy - Math.cos(da) * out} s={0.75} o={1 - t * t} />
            </g>
          );
        })}
      </Canvas>
      <Note />
    </>
  );
};

/** 2,150 cubic kilometers, poured into tanks of one Lake Erie (484) each: 4.4 of them. */
const Lakes = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const start = cue("fill") - 6, end = cue("times") + 4;
  const total = 2150 / 484;
  const poured = interpolate(frame, [start, end], [0, total], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const p = useProgress();
  const clip = useId();
  const h = 112, gap = 18, top = 540;
  const tanks = p(start - 16, 16);
  return (
    <>
      <Canvas>
        {tanks < 1 && (
          <g opacity={1 - tanks}>
            {/* An aquifer draining: the water in the ground sinks */}
            <rect x={110} y={650} width={860} height={560} rx={24} fill={muted} />
            <rect x={110} y={650} width={860} height={26} fill={green} />
            <clipPath id={`${clip}g`}><rect x={110} y={760} width={860} height={450} rx={24} /></clipPath>
            <g clipPath={`url(#${clip}g)`}>
              <path d={`M110 ${830 + frame * 0.6} ${Array.from({ length: 44 }, (_, i) => `L${110 + i * 20} ${830 + frame * 0.6 + Math.sin(i / 2 + frame / 6) * 9}`).join(" ")} V1210 H110 Z`} fill={accent} />
            </g>
            {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={165 + (i % 10) * 82 + (Math.floor(i / 10) % 2) * 30} cy={870 + Math.floor(i / 10) * 92} r={20} fill={ink} opacity={0.28} />)}
            <rect x={520} y={640} width={20} height={520} fill={ink} />
            <Pump x={530} y={652} s={0.72} />
          </g>
        )}
        {tanks > 0 && (
          <g opacity={tanks}>
            {Array.from({ length: 5 }, (_, i) => {
              const y = top + (4 - i) * (h + gap), level = Math.min(1, Math.max(0, poured - i));
              return (
                <g key={i}>
                  <clipPath id={`${clip}${i}`}><path d={`M250 ${y} H830 L790 ${y + h} H290 Z`} /></clipPath>
                  <g clipPath={`url(#${clip}${i})`}>
                    <rect x={250} y={y} width={580} height={h} fill={white} />
                    <path d={`M250 ${y + h + 20} ${Array.from({ length: 30 }, (_, k) => `L${250 + k * 20} ${y + h * (1 - level) + (level > 0 && level < 1 ? Math.sin(k / 2 + frame / 5) * 4 : 0)}`).join(" ")} V${y + h + 20} Z`} fill={accent} opacity={level > 0 ? 1 : 0} />
                  </g>
                  <path d={`M250 ${y} L290 ${y + h} H790 L830 ${y}`} fill="none" stroke={ink} strokeWidth={10} strokeLinejoin="round" />
                </g>
              );
            })}
          </g>
        )}
      </Canvas>
      <Line at={-20} y={250} size={56} weight={500}>groundwater lost, 1993–2010</Line>
      <Line at={cue("2")} y={365} size={118} color={accent}>2 trillion tons</Line>
      <Line at={cue("estimated")} y={462} size={42} weight={500}>model estimate: 2,150 billion metric tons</Line>
      <div style={{ opacity: 1 - tanks }}><Note /></div>
      <Line at={cue("Lake")} y={1235} size={48}>each tank = one Lake Erie</Line>
    </>
  );
};

const Farm = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const flow = p(cue("end") - 4, 26);
  const field = p(cue("farms") - 10, 18);
  const drain = Math.min(1, frame / 200), rise = p(cue("sea"), 60) * 34;
  const table = 900 + drain * 130, shore = 1010 - rise;
  const wave = (x0: number, x1: number, y: number, a: number) => Array.from({ length: 31 }, (_, i) => `L${x0 + ((x1 - x0) * i) / 30} ${y + Math.sin(i / 1.6 + frame / 7) * a}`).join(" ");
  // up the pipe, along the field, down the river, into the sea
  const path = [[214, 1000], [214, 606], [306, 640], [330, 706], [640, 706], [770, 860], [880, 1010]];
  const along = (t: number) => {
    const f = Math.min(0.999, t) * (path.length - 1), i = Math.floor(f), k = f - i;
    return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
  };
  const reach = 0.2 + 0.4 * field + 0.4 * flow;
  return (
    <>
      <Canvas>
        <rect x={0} y={shore} width={1080} height={1280 - shore} fill={sea} />
        <path d={`M640 1280 ${wave(640, 1080, shore, 9)} V1280 Z`} fill={accent} />
        <path d="M0 740 H660 C740 760 760 900 800 990 C830 1080 880 1180 900 1280 H0 Z" fill={muted} />
        <path d="M0 740 H660 C740 760 760 900 800 990" fill="none" stroke={green} strokeWidth={26} />
        <path d={`M0 1180 ${wave(0, 640, table, 6)} L700 1180 Z`} fill={accent} />
        <path d="M0 900 H648" stroke={ink} strokeWidth={6} strokeDasharray="3 18" strokeLinecap="round" />
        <rect x={205} y={730} width={18} height={430} fill={ink} />
        <Pump x={214} y={732} s={1.15} />
        {Array.from({ length: 8 }, (_, i) => {
          const g = Math.min(1, Math.max(0, field * 8 - i)), sway = Math.sin(frame / 9 + i) * 4;
          return (
            <g key={i} transform={`translate(${325 + i * 44} 730) scale(${g}) rotate(${sway})`}>
              <path d="M0 0 V-120" stroke={green} strokeWidth={9} />
              <path d="M0 -35 Q-30 -50 -26 -84 Q-4 -70 0 -35 Q4 -72 26 -86 Q30 -52 0 -35" fill={green} />
              <ellipse cy={-128} rx={12} ry={26} fill={ink} />
            </g>
          );
        })}
        {Array.from({ length: 14 }, (_, i) => {
          const t = (frame / 95 + i / 14) % 1;
          if (t > reach) return null;
          const [x, y] = along(t);
          return <Drop key={i} x={x} y={y} s={0.85} color={white} o={Math.min(1, (reach - t) * 12)} />;
        })}
      </Canvas>
      <Line at={cue("farms")} y={330} size={112} color={accent}>69% to farms</Line>
      <Line at={cue("end")} y={455} size={62}>then, in time, to the sea</Line>
      <Line at={-20} y={1240} size={36} color={white} weight={500}>illustration, not to scale</Line>
    </>
  );
};

const Top = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const moved = p(cue("weight") - 4, 26);
  const wobble = Math.sin(frame / 7) * (1 + moved * 5);
  const lean = moved * 9 + wobble;
  const blob = 60 + moved * 125;
  return (
    <>
      <Canvas>
        <ellipse cx={540} cy={1172} rx={190} ry={20} fill={muted} />
        <Axis x={540} y={800} half={350} lean={0} color={muted} dashed />
        <g transform={`translate(540 1165) rotate(${lean})`}>
          <rect x={-16} y={-715} width={32} height={170} rx={16} fill={ink} />
          <path d="M-330 -455 C-330 -590 330 -590 330 -455 C300 -300 100 -170 0 0 C-100 -170 -300 -300 -330 -455 Z" fill={accent} />
          <path d="M-318 -400 C-200 -330 200 -330 318 -400 C306 -360 285 -322 255 -285 C150 -235 -150 -235 -255 -285 C-285 -322 -306 -360 -318 -400 Z" fill={white} />
          {Array.from({ length: 7 }, (_, i) => {
            const a = ((frame * 0.09 + i / 7 * Math.PI * 2) % (Math.PI * 2));
            return Math.cos(a) > 0 && <ellipse key={i} cx={Math.sin(a) * 285} cy={-338 + Math.cos(a) * 32} rx={30 * Math.cos(a) + 3} ry={26} fill={accent} />;
          })}
          <Drop x={blob} y={-480} s={2.3} color={white} />
        </g>
      </Canvas>
      <Line at={cue("weight")} y={260} size={76} color={accent}>move the weight,</Line>
      <Line at={cue("differently") - 6} y={345} size={76}>change the spin</Line>
      <Note />
    </>
  );
};

/** A 36 inch yardstick, with 80 cm (31.5 in) marked on it, to scale. */
const Yardstick = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const go = p(cue("80") - 6, 26), stick = p(cue("yardstick") - 10, 14);
  const x0 = 90, inch = 25, x1 = x0 + 31.5 * inch * go;
  const y = 860;
  return (
    <>
      <Canvas>
        <path d="M0 860 H1080 V1290 H0 Z" fill={white} />
        <path d="M0 860 L140 895 L300 862 L470 900 L640 866 L820 902 L960 865 L1080 890 V850 H0 Z" fill={sea} />
        {/* where the pole was */}
        <line x1={x0} x2={x0} y1={560} y2={y} stroke={muted} strokeWidth={14} strokeDasharray="4 24" strokeLinecap="round" />
        {/* where it is: planet turning round it */}
        <g transform={`translate(${x1} ${y})`}>
          <rect x={-12} y={-320} width={24} height={330} rx={12} fill={ink} />
          <circle cy={-330} r={36} fill={accent} />
          <ellipse cy={-190} rx={76} ry={22} fill="none" stroke={ink} strokeWidth={11} strokeDasharray="110 60" strokeDashoffset={-frame * 7} />
        </g>
        <g opacity={go > 0.02 ? 1 : 0}>
          <rect x={x0} y={958} width={x1 - x0} height={14} fill={accent} />
          <rect x={x0} y={935} width={12} height={60} fill={accent} /><rect x={x1 - 12} y={935} width={12} height={60} fill={accent} />
        </g>
        <g opacity={stick} transform={`translate(0 ${(1 - stick) * 60})`}>
          <rect x={x0} y={1030} width={36 * inch} height={130} rx={8} fill={muted} />
          {Array.from({ length: 35 }, (_, i) => <rect key={i} x={x0 + (i + 1) * inch - 2} y={1030} width={5} height={(i + 1) % 6 ? 32 : 62} fill={ink} />)}
        </g>
      </Canvas>
      <Line at={cue("80")} y={300} size={150} color={accent}>80 cm</Line>
      <Line at={cue("centimeters")} y={425} size={54} weight={500}>1993 to 2010, about 31.5 inches</Line>
      <Line at={cue("yardstick")} y={1215} size={46}>yardstick: 36 inches</Line>
    </>
  );
};

/** The pole's yearly wander; then the drift, which adds up only with groundwater. */
const Drift = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const gone = p(cue("But") - 14, 9), swap = p(cue("But") - 5, 12), real = p(cue("But"), 30), arrow = p(cue("drifting") - 14, 20), fix = p(cue("counted"), 24);
  const n = 700, shown = Math.min(n, 60 + frame * 2.2);
  const loop = (i: number) => { const a = i / 15, r = 300 - 150 * Math.abs(Math.sin(i / 95)); return [540 + Math.cos(a) * r, 760 + Math.sin(a) * r]; };
  const pts = Array.from({ length: Math.floor(shown) }, (_, i) => loop(i));
  const last = pts[pts.length - 1];
  const O = [250, 1080], M = [330, 620], R = [820, 560];
  const at = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const m = at(O, M, arrow), o = at(O, R, real), g = at(M, R, fix);
  return (
    <>
      <Canvas>
        <g opacity={1 - gone}>
          <path d={pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ")} fill="none" stroke={muted} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={last[0]} cy={last[1]} r={36} fill={accent} />
        </g>
        <g opacity={swap}>
          <line x1={O[0]} y1={O[1]} x2={o[0]} y2={o[1]} stroke={ink} strokeWidth={22} strokeLinecap="round" />
          <line x1={O[0]} y1={O[1]} x2={m[0]} y2={m[1]} stroke={muted} strokeWidth={22} strokeLinecap="round" />
          {fix > 0 && <line x1={M[0]} y1={M[1]} x2={g[0]} y2={g[1]} stroke={accent} strokeWidth={22} strokeLinecap="round" />}
          <circle cx={R[0]} cy={R[1]} r={52 + Math.sin(frame / 6) * 5} fill="none" stroke={ink} strokeWidth={10} opacity={real} />
          <circle cx={o[0]} cy={o[1]} r={26} fill={ink} />
          <circle cx={fix > 0 ? g[0] : m[0]} cy={fix > 0 ? g[1] : m[1]} r={30} fill={fix > 0 ? accent : muted} />
          <circle cx={O[0]} cy={O[1]} r={24} fill={ink} />
        </g>
      </Canvas>
      <div style={{ opacity: 1 - gone }}>
        <Line at={-20} y={270} size={64}>the pole always wanders</Line>
        <Line at={cue("several")} y={370} size={84} color={accent}>several meters a year</Line>
      </div>
      <div style={{ opacity: swap }}>
        <Line at={cue("But")} y={270} size={64}>where the pole drifted</Line>
        <Line at={cue("counted")} y={375} size={84} color={accent}>+ groundwater</Line>
        <div style={{ position: "absolute", left: 580, top: 850, width: 420, fontSize: 48, fontWeight: 800, lineHeight: 1.05, opacity: real }}>measured drift</div>
        <div style={{ position: "absolute", left: 90, top: 485, width: 560, fontSize: 44, fontWeight: 800, lineHeight: 1.05, opacity: arrow }}>model, no groundwater</div>
      </div>
      <Note>illustration</Note>
    </>
  );
};

/** One well, and then the camera pulls back to the planet. */
const Ending = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const back = interpolate(frame, [cue("Together") - 14, cue("Together") + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t * (3 - 2 * t) });
  const nudge = useProgress()(cue("nudged") - 2, 16);
  const r = 2600 * Math.pow(300 / 2600, back);
  const cy = 1050 - 330 * back + (r - 300);
  const lean = nudge * 11;
  const well = 1.6 * Math.pow(0.3 / 1.6, back);
  return (
    <>
      <Canvas>
        <clipPath id="end"><rect x={0} y={0} width={1080} height={1290} /></clipPath>
        <g clipPath="url(#end)">
          {back > 0.6 && <g opacity={(back - 0.6) / 0.4}><Axis x={540} y={cy} half={400} lean={0} color={muted} dashed /><Axis x={540} y={cy} half={400} lean={lean} color={ink} /></g>}
          {back > 0.15 ? <Globe x={540} y={cy} r={r} turn={95 + frame * 0.6} lean={lean} /> : <circle cx={540} cy={cy} r={r} fill={accent} />}
          <circle cx={540} cy={cy} r={r} fill={green} opacity={Math.max(0, 1 - back * 2.2)} />
          {Array.from({ length: 20 }, (_, i) => {
            const a = i * 18 + 9, show = i === 0 ? 1 : Math.max(0, back * 2 - 1);
            const t = (a - 9 * (1 - back) + lean) * rad;
            return show > 0 && <g key={a} opacity={show}><Pump x={540 + Math.sin(t) * (r - 3)} y={cy - Math.cos(t) * (r - 3)} s={well} turn={t / rad} phase={i} /></g>;
          })}
        </g>
      </Canvas>
      <div style={{ opacity: 1 - Math.min(1, back * 2) }}><Line at={-20} y={270} size={104}>one small hole</Line></div>
      <Line at={cue("Together")} y={235} size={36} weight={500}>illustration, not to scale</Line>
      <Line at={cue("nudged")} y={1225} size={92} color={accent}>one nudged planet</Line>
    </>
  );
};

export const scenes = [Opening, Lakes, Farm, Top, Yardstick, Drift, Ending];
