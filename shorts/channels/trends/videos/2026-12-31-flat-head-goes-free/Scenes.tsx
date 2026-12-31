import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const DARK = "#1C0408";
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Big type, slammed in slightly too big at frame `at`. Its left edge is `x`, its baseline `y`. */
const Slam = ({ at = 0, to = Infinity, x = 66, y, size, color = palette.ink, children }: {
  at?: number; to?: number; x?: number; y: number; size: number; color?: string; children: ReactNode;
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f >= to - at) return null;
  return (
    <text transform={`translate(${x} ${y}) scale(${[1.08, 1.03][f] ?? 1})`} fontSize={size} fontWeight={800}
      letterSpacing={size > 90 ? "-0.04em" : "-0.01em"} fill={color}>{children}</text>
  );
};

/** Padlock centred on its body. `open` lifts the shackle and swings it aside. */
const Lock = ({ x, y, s, open = 0, fill = palette.accent }: { x: number; y: number; s: number; open?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g transform={`translate(0 ${-40 * open}) rotate(${24 * open} 62 -60)`}>
      <path d="M-62 -50 V-120 A62 62 0 0 1 62 -120 V-50" fill="none" stroke={fill} strokeWidth={30} />
    </g>
    <rect x={-105} y={-70} width={210} height={170} rx={16} fill={fill} />
    <circle cy={0} r={24} fill={DARK} /><path d="M-10 0 H10 L16 55 H-16 Z" fill={DARK} />
  </g>
);

/** A hinged wooden crate, standing in for the idea of a flat top. `lid` runs from 0 (shut) to 1 (open). */
const Box = ({ x, y, w, h, lid = 0 }: { x: number; y: number; w: number; h: number; lid?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} fill={palette.ink} />
    {[1, 2].map((i) => <rect key={i} y={(h * i) / 3} width={w} height={8} fill={palette.muted} />)}
    <g transform={`rotate(${68 * lid} ${w} 0)`}>
      <rect x={-22} y={-62} width={w + 44} height={56} fill={palette.accent} />
    </g>
    <circle cx={w} cy={-4} r={24} fill={palette.muted} stroke={DARK} strokeWidth={8} />
  </g>
);

/** A bolt lying on its side, head to the left. */
const Bolt = ({ x, y, s, flip = 1 }: { x: number; y: number; s: number; flip?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
    <rect x={-150} y={-85} width={80} height={170} rx={10} fill={palette.accent} />
    <rect x={-150} y={-28} width={80} height={8} fill={DARK} /><rect x={-150} y={24} width={80} height={8} fill={DARK} />
    <rect x={-70} y={-40} width={220} height={80} fill={palette.ink} />
    {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${-50 + i * 30} -40 L${-62 + i * 30} 40`} stroke={palette.muted} strokeWidth={9} />)}
  </g>
);

const Reel = ({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r={r} fill={palette.ink} />
    {Array.from({ length: 5 }, (_, i) => <circle key={i} cx={r * 0.58} r={r * 0.24} fill={DARK} transform={`rotate(${i * 72})`} />)}
    <circle r={r * 0.12} fill={DARK} />
  </g>
);

const Strands = ({ x, y, w, len, grow }: { x: number; y: number; w: number; len: number; grow: number }) => {
  const frame = useCurrentFrame(), n = 13;
  return <g fill="none" stroke={DARK} strokeWidth={(w / n) * 0.82} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => {
      const X = x + (i + 0.5) * (w / n), L = len * (0.82 + 0.18 * Math.sin(i * 2.1));
      const pts = Array.from({ length: 26 }, (_, j) => {
        const k = j / 25;
        return `${j ? "L" : "M"}${X + Math.sin(k * 7 + frame / 11 + i * 0.25) * 34 * k} ${y + L * k * grow}`;
      });
      return <path key={i} d={pts.join(" ")} stroke={DARK} />;
    })}
  </g>;
};

const Opening = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const but = cue("but"), flat = cue("flat"), not = cue("not");
  const drop = p(not, 6);
  return (
    <Canvas>
      {frame < but ? <>
        <Slam y={350} size={112}>THE MONSTER</Slam>
        <Slam at={cue("free")} x={50} y={610} size={330} color={palette.accent}>FREE</Slam>
        <Lock x={540} y={1110} s={1.45 + frame / 400} open={p(cue("free"), 8)} fill={palette.ink} />
      </> : <>
        <Slam at={but} to={flat} x={50} y={480} size={330}>BUT</Slam>
        <Slam at={flat} x={50} y={430} size={330}>FLAT</Slam>
        <Slam at={cue("head")} x={50} y={690} size={330}>HEAD</Slam>
        <Box x={190} y={920 + Math.sin(frame / 9) * 3} w={700} h={350} />
        {frame >= not && <Lock x={lerp(1300, 540, drop)} y={1120} s={1.3} fill={DARK} />}
        {frame >= not && <g transform={`translate(${lerp(1300, 540, drop)} 1120)`}><path d="M-15 0 H15 L25 85 H-25 Z" fill={palette.accent} /><circle r={38} fill={palette.accent} /></g>}
      </>}
    </Canvas>
  );
};

const Book = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const year = cue("1818"), any = cue("anyone's"), but = cue("But"), hair = cue("flowing"), black = cue("black");
  const open = p(any, 16);
  return (
    <Canvas>
      {frame < but ? <>
        <Slam to={year} y={370} size={150}>THE BOOK</Slam>
        <Slam at={year} x={54} y={450} size={400} color={palette.accent}>1818</Slam>
        <g transform={`translate(${lerp(300, 540, open)} ${900 + Math.sin(frame / 12) * 8})`}>
          <rect x={0} y={-310} width={440} height={620} fill={palette.ink} />
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={55} y={-240 + i * 46} width={i % 4 === 3 ? 210 : 330} height={12} fill={palette.muted} />)}
          <g transform={`scale(${lerp(1, -1, open)} 1)`}>
            <rect x={0} y={-325} width={455} height={650} fill={open > 0.5 ? palette.muted : DARK} stroke={palette.ink} strokeWidth={8} />
            {open < 0.5 && <text x={228} y={-30} textAnchor="middle" fontSize={54} fontWeight={800} fill={palette.ink}><tspan x={228}>FRANKEN-</tspan><tspan x={228} dy={62}>STEIN</tspan></text>}
          </g>
        </g>
      </> : <>
        <rect x={0} y={530} width={1080} height={750} fill={palette.accent} />
        <Strands x={120} y={575} w={840} len={600} grow={p(but, Math.max(20, hair - but))} />
        <rect x={90} y={530} width={900} height={60} fill={DARK} />
        <Slam at={but} to={hair} y={420} size={136}>HER MONSTER</Slam>
        <Slam at={hair} to={black} y={440} size={205}>FLOWING</Slam>
        <Slam at={black} y={440} size={168}>BLACK HAIR</Slam>
      </>}
    </Canvas>
  );
};

const Film = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const neck = cue("neck"), film = cue("1931"), and = cue("that"), owner = cue("owner");
  return (
    <Canvas>
      {frame < neck && <>
        <Slam x={50} y={480} size={330}>FLAT</Slam>
        <Box x={240} y={lerp(880, 800, p(0, 10))} w={600} h={470} />
      </>}
      {frame >= neck && frame < film && <>
        <Slam at={neck} x={50} y={480} size={300}>BOLTS</Slam>
        <Bolt x={lerp(-200, 285, p(neck, 8))} y={880} s={1.35} />
        <Bolt x={lerp(1280, 795, p(neck, 8))} y={880} s={1.35} flip={-1} />
      </>}
      {frame >= film && <>
        <Slam at={film} to={owner} x={54} y={480} size={400} color={palette.accent}>1931</Slam>
        <Reel x={540} y={900} r={350} turn={frame < owner ? frame * 2.4 : owner * 2.4} />
        {frame >= owner && <>
          <Slam at={owner} x={56} y={470} size={250} color={palette.accent}>OWNED</Slam>
          <Lock x={540} y={lerp(860, 960, p(owner, 6))} s={1.7} />
        </>}
        {frame >= and && frame < owner && <rect x={70} y={530} width={lerp(0, 940, p(and, Math.max(8, owner - and)))} height={14} fill={palette.accent} />}
      </>}
    </Canvas>
  );
};

const Lid = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const make = cue("Makeup"), said = cue("said"), simple = cue("He'd"), way = cue("simplest"), hinge = cue("hinged"), lid = cue("lid");
  return (
    <Canvas>
      <Slam to={make} x={50} y={470} size={330}>FLAT?</Slam>
      {frame >= make && frame < said && <>
        <Slam at={make} y={330} size={80}>makeup artist</Slam>
        <Slam at={make} y={490} size={156} color={palette.accent}>JACK PIERCE</Slam>
      </>}
      {frame >= said && frame < simple && <><Slam at={said} y={350} size={130}>SCIENTIST</Slam><Slam at={cue("no")} y={500} size={136} color={palette.accent}>NOT SURGEON</Slam></>}
      {frame >= simple && frame < hinge && <><Slam at={simple} y={350} size={150}>SIMPLEST</Slam><Slam at={way} y={510} size={150} color={palette.accent}>WAY IN</Slam></>}
      <Slam at={hinge} to={lid} x={60} y={450} size={240}>HINGED</Slam>
      {frame < simple && frame >= make
        ? <Brush />
        : <Box x={170} y={940} w={640} h={330} lid={frame >= lid ? p(lid, 12) : 0.06 * p(hinge, 8) + (frame < make ? 0 : 0.015 * (1 + Math.sin(frame / 5)))} />}
      <Slam at={lid} x={60} y={450} size={330} color={palette.accent}>LID</Slam>
    </Canvas>
  );
};

/** A makeup brush laying down a stripe. */
const Brush = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const make = cue("Makeup"), simple = cue("He'd");
  const k = Math.min(1, Math.max(0, (frame - make) / (simple - make)));
  const x = lerp(170, 800, k), y = 1080 + Math.sin(frame / 6) * 14;
  return <g>
    <path d={`M150 1120 H${x}`} stroke={palette.accent} strokeWidth={120} strokeLinecap="round" />
    <g transform={`translate(${x} ${y}) rotate(28)`}>
      <path d="M-55 -130 H55 C70 -40 30 30 0 60 C-30 30 -70 -40 -55 -130 Z" fill={DARK} />
      <rect x={-60} y={-215} width={120} height={90} fill={palette.muted} />
      <path d="M-45 -215 L-22 -480 H22 L45 -215 Z" fill={palette.ink} />
    </g>
  </g>;
};

const Years = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const old = cue("75"), law = cue("1998"), add = cue("20"), so = cue("So"), jan = cue("January");
  const u = 940 / 95; // one year
  return (
    <Canvas>
      {frame < jan ? <>
        <Slam to={old} y={420} size={150}>COPYRIGHT</Slam>
        <Slam at={old} to={law} x={50} y={500} size={430}>75</Slam>
        <Slam at={law} to={add} x={54} y={480} size={390}>1998</Slam>
        <Slam at={add} to={so} x={50} y={500} size={430} color={palette.accent}>+20</Slam>
        <Slam at={so} x={50} y={500} size={430} color={palette.accent}>95</Slam>
        <rect x={70} y={720} width={940} height={260} fill={DARK} />
        <rect x={70} y={720} width={75 * u * p(0, Math.max(20, old))} height={260} fill={palette.ink} />
        {frame >= add && <rect x={70 + 75 * u} y={720} width={20 * u * p(add, 14)} height={260} fill={palette.accent} />}
        {Array.from({ length: 94 }, (_, i) => <rect key={i} x={70 + (i + 1) * u - 1.5} y={(i + 1) % 10 ? 940 : 890} width={3} height={(i + 1) % 10 ? 40 : 90} fill={palette.bg} />)}
        {frame >= old && <text x={90} y={1070} fontSize={76} fontWeight={800} fill={palette.ink}>75 years</text>}
        {frame >= add && <text x={1010} y={1070} textAnchor="end" fontSize={76} fontWeight={800} fill={palette.accent}>+20</text>}
      </> : <>
        <g transform={`translate(540 ${lerp(700, 740, p(jan, 8))})`}>
          <rect x={-400} y={-480} width={800} height={960} fill={palette.ink} />
          <rect x={-400} y={-480} width={800} height={220} fill={palette.accent} />
          {[-220, 220].map((x) => <rect key={x} x={x - 18} y={-530} width={36} height={110} rx={18} fill={DARK} />)}
          <text y={-295} textAnchor="middle" fontSize={120} fontWeight={800} fill={DARK}>JANUARY</text>
          <text y={250} textAnchor="middle" fontSize={560} fontWeight={800} fill={DARK}>1</text>
          {<text y={420} textAnchor="middle" fontSize={150} fontWeight={800} fill={palette.bg}>2027</text>}
        </g>
      </>}
    </Canvas>
  );
};

/** A film can lying flat, with its year on the side. */
const Can = ({ y, label, fill, at = 0 }: { y: number; label: string; fill: string; at?: number }) => {
  const k = useProgress()(at, 8);
  return <g transform={`translate(${lerp(-900, 70, k)} ${y})`}>
    <rect y={-90} width={650} height={190} rx={20} fill={fill} /><rect x={-14} y={-112} width={678} height={46} rx={14} fill={fill} stroke={palette.bg} strokeWidth={8} />
    <text x={325} y={68} textAnchor="middle" fontSize={130} fontWeight={800} letterSpacing="-0.03em" fill={DARK}>{label}</text>
  </g>;
};

const Limits = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const bride = cue("Bride"), year = cue("1935"), wait = cue("wait");
  return (
    <Canvas>
      <>
        <Slam to={bride} y={430} size={190}>ONLY THIS</Slam>
        <Slam at={bride} to={wait} y={430} size={190}>THE BRIDE</Slam>
        <Slam at={wait} x={56} y={450} size={300} color={palette.accent}>WAITS</Slam>
        <Can y={740} label="1931" fill={palette.accent} />
        <Lock x={880} y={740 + Math.sin(frame / 8) * 6} s={0.95} open={p(4, 10)} />
        {frame >= bride && <><Can y={1080} label={frame >= year ? "1935" : "BRIDE"} fill={palette.ink} at={bride} />
          <Lock x={880 + (frame >= wait ? Math.sin((frame - wait) * 1.3) * 14 * Math.max(0, 1 - (frame - wait) / 18) : 0)} y={1090} s={0.95} fill={palette.ink} /></>}
      </>
    </Canvas>
  );
};

/** Open scissors pointing right, pivot at the origin. */
const Scissors = ({ x, y, s, gap }: { x: number; y: number; s: number; gap: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[1, -1].map((k) => <g key={k} transform={`scale(1 ${k}) rotate(${-gap})`}>
      <path d="M-40 -16 L330 -4 L60 30 L-40 22 Z" fill={palette.ink} />
      <path d="M-30 0 L-190 60" stroke={palette.accent} strokeWidth={34} />
      <ellipse cx={-265} cy={90} rx={88} ry={62} fill="none" stroke={palette.accent} strokeWidth={34} transform="rotate(-20 -265 90)" />
    </g>)}
    <circle r={17} fill={DARK} />
  </g>
);

const End = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const cut = cue("haircut"), num = cue("95"), free = cue("free"), sub = cue("Subscribe"), owns = cue("owns"), things = cue("things");
  const fall = frame < cut ? 0 : ((frame - cut) / 16) ** 2 * 260;
  return (
    <Canvas>
      {frame < sub ? <>
        <Slam to={cut} x={52} y={460} size={350}>200+</Slam>
        <Slam at={cut} to={num} y={440} size={210}>HAIRCUT</Slam>
        <Slam at={num} to={free} x={52} y={480} size={400} color={palette.accent}>95</Slam>
        <Slam at={free} x={52} y={460} size={330} color={palette.accent}>FREE</Slam>
        <rect x={0} y={530} width={1080} height={750} fill={palette.muted} />
        <clipPath id="field"><rect x={0} y={530} width={1080} height={750} /></clipPath>
        <g clipPath="url(#field)">
          {Array.from({ length: 11 }, (_, i) => {
            const X = 470 + i * 52;
            return <g key={i} stroke={DARK} strokeWidth={42} fill="none">
              <path d={`M${X} 530 V880`} />
              <path d={`M${X} ${880 + fall} q${Math.sin(frame / 10 + i / 3) * 24} 160 0 320`} transform={`rotate(${Math.min(24, fall / 30) * (i % 2 ? 1 : -1)} ${X} ${1000 + fall})`} />
            </g>;
          })}
          <Scissors x={lerp(330, 480, p(cut - 8, 12))} y={880} s={1.25} gap={lerp(15 + Math.sin(frame / 5) * 5, 1, p(cut - 6, 8))} />
        </g>
      </> : <>
        <Slam at={sub} x={56} y={430} size={196} color={palette.accent}>Subscribe</Slam>
        {Array.from({ length: 6 }, (_, i) => {
          const at = owns + i * 4;
          return <Lock key={i} x={210 + (i % 3) * 330} y={720 + Math.floor(i / 3) * 330 + Math.sin(frame / 9 + i) * 5} s={0.85} open={p(at, 8)} fill={frame >= at ? palette.accent : palette.ink} />;
        })}
        {frame >= things ? <Slam at={things} y={1250} size={74}>Who owns what we know?</Slam> : null}
      </>}
    </Canvas>
  );
};

export const scenes = [Opening, Book, Film, Lid, Years, Limits, End];
