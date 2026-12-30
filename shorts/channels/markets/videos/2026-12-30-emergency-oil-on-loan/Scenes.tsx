import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const SALT = "#F0D8C6", INK = "#1C1613", RUST = "#A82E12", CLAY = "#C99C82", DEEP = "#DDB79F", PAPER = "#FFF8EF", OIL = "#17120F", TEAL = "#1F6F73";

/** State outlines: US Census Bureau (public domain) through us-atlas, Mercator, 900 x 500. */
const STATES = ["M436,-60L436,24L439,25L443,32L449,35L452,43L457,49L457,52L459,57L457,61L458,66L456,68L458,73L461,76L465,77L466,80L464,83L469,86L469,90L471,91L473,96L470,101L475,105L477,105L479,116L485,115L483,125L486,128L487,133L482,135L482,138L486,143L483,145L482,149L483,155L480,158L477,164L476,171L472,174L471,180L466,183L465,187L468,189L469,198L465,203L463,210L468,215L469,220L467,223L470,231L466,238L469,239L465,244L460,248L458,255L454,262L448,267L447,269L450,272L456,281L456,282L440,282L428,286L384,305L374,311L370,316L365,315L373,309L376,304L380,304L384,303L386,298L389,300L393,299L388,294L369,299L367,296L373,288L374,280L374,273L370,273L368,271L362,273L359,277L357,282L352,284L350,280L344,284L343,288L346,291L343,295L346,300L353,302L351,307L355,309L356,316L355,323L352,326L349,325L343,331L335,338L334,335L330,336L329,344L331,347L335,342L344,336L345,335L356,325L362,323L362,319L370,320L364,326L342,340L334,347L333,349L322,358L308,371L303,372L279,386L267,393L249,402L228,412L216,420L212,424L207,431L188,441L180,448L164,462L153,475L149,483L144,489L133,509L125,528L121,539L118,557L117,560L115,560L115,560L119,536L124,519L131,505L135,499L139,491L142,487L141,483L145,475L152,471L155,467L161,455L170,450L173,445L179,445L191,435L199,430L207,428L206,424L209,422L206,420L200,424L193,427L189,431L184,431L181,428L181,422L175,421L173,424L173,432L171,434L174,438L172,441L165,446L159,452L157,452L151,449L149,445L138,451L133,457L140,459L148,454L151,461L148,463L135,484L131,484L129,479L122,480L121,478L110,479L106,478L104,482L108,485L113,485L117,483L115,489L118,494L123,497L129,498L122,512L118,529L114,539L107,541L104,544L101,542L106,540L107,535L104,535L102,537L92,544L93,547L101,549L110,545L113,545L111,556L112,556L112,560L-60,560L-60,-60Z", "M931,241L935,247L937,254L936,263L932,273L931,273L934,265L935,255L935,251ZM886,240L890,236L901,229L902,230L897,236L898,239L902,242L897,247L896,242L893,243L887,242ZM859,298L865,297L862,301ZM787,345L790,342L794,348L791,350ZM770,346L783,349L777,350ZM752,350L760,349L761,350L752,352ZM630,292L634,289L638,290L639,287L646,288L654,293L657,293L659,296L654,299L654,303L649,305L629,294ZM719,-60L722,-59L722,-56L716,-53L713,-50L714,-44L716,-43L723,-46L725,-50L728,-46L725,-43L720,-40L727,-35L729,-32L725,-32L720,-36L718,-36L717,-31L725,-26L728,-28L731,-24L728,-23L728,-17L736,-15L738,-19L740,-17L734,-10L730,-10L731,-5L729,-1L724,-4L722,-2L712,0L712,8L723,9L722,3L727,5L724,12L720,14L718,18L714,14L712,16L719,19L719,24L712,25L710,28L710,32L702,40L704,42L702,45L700,43L699,39L695,40L693,49L703,50L701,52L693,52L690,56L689,66L683,66L680,63L678,67L681,70L687,69L689,72L685,75L678,77L678,84L683,91L683,94L679,95L677,92L675,87L672,91L675,92L675,97L679,100L678,104L673,106L666,106L666,109L670,112L671,116L668,120L668,123L674,128L671,134L667,136L744,136L790,135L847,135L850,139L847,141L847,145L845,147L842,159L840,161L841,165L837,173L840,175L842,184L845,187L846,191L850,192L854,197L854,202L859,209L859,216L860,222L865,227L869,227L863,230L860,229L854,235L854,238L850,240L851,243L841,242L837,246L839,253L845,254L850,251L848,257L851,260L856,262L861,261L863,258L864,248L864,247L872,242L873,238L879,241L884,241L884,243L878,246L878,249L883,251L884,256L889,255L893,247L898,250L897,255L892,255L888,259L896,259L895,262L884,264L889,270L892,268L890,273L887,271L882,270L878,275L878,285L875,285L873,277L869,277L868,283L873,288L868,285L863,285L861,286L855,286L862,290L862,293L854,288L854,290L858,293L854,295L854,298L858,301L865,302L864,304L868,307L868,310L870,314L874,311L875,313L883,314L888,317L889,314L896,323L900,318L908,329L908,334L910,336L917,333L919,337L911,338L910,341L915,342L913,347L909,344L905,353L906,358L898,354L898,349L895,347L884,360L879,364L881,358L885,355L886,351L889,349L889,344L892,342L892,337L889,334L887,340L882,343L878,340L873,333L861,329L858,325L839,322L834,323L818,336L802,347L800,346L801,342L797,341L796,337L798,337L794,327L790,325L787,325L788,328L785,331L786,324L782,319L778,325L773,323L770,325L768,322L766,325L769,331L765,331L763,333L762,338L759,337L757,343L754,342L748,345L746,352L740,350L742,348L737,342L731,337L728,338L719,336L715,333L707,332L701,329L696,324L700,322L702,317L705,318L709,323L711,321L711,327L716,329L715,319L707,313L707,309L703,309L700,312L696,314L696,310L693,310L694,307L697,304L693,300L684,305L680,297L677,298L675,287L666,287L668,284L668,276L657,274L653,275L646,279L643,273L646,270L649,270L648,265L643,265L638,267L635,265L634,269L626,272L621,275L619,272L613,274L613,277L616,280L622,280L619,283L622,289L629,287L630,289L626,290L628,292L617,293L608,297L601,298L573,292L561,288L541,279L533,276L519,272L508,271L503,273L491,272L471,274L465,276L456,281L450,272L447,269L448,267L454,262L458,255L460,248L465,244L469,239L466,238L470,231L467,223L469,220L468,215L463,210L465,203L469,198L468,189L465,187L466,183L471,180L472,174L476,171L477,164L480,158L483,155L482,149L483,145L486,143L482,138L482,135L487,133L486,128L483,125L485,115L479,116L477,105L475,105L470,101L473,96L471,91L469,90L469,86L464,83L466,80L465,77L461,76L458,73L456,68L458,66L457,61L459,57L457,52L457,49L452,43L449,35L443,32L439,25L436,24L436,-60L719,-60Z", "M941,219L946,218L957,221L959,222L951,222ZM920,223L925,222L931,219L929,222L922,224ZM904,220L911,220L914,219L912,223L909,224L903,221ZM960,210L959,210L957,207L951,206L945,209L937,204L936,207L929,203L922,203L911,206L901,210L891,213L892,208L889,205L884,208L887,209L888,213L879,218L876,226L873,225L869,227L865,227L860,222L859,216L859,209L854,202L854,197L850,192L846,191L845,187L842,184L840,175L837,173L841,165L840,161L842,159L845,147L847,145L847,141L850,139L847,135L790,135L744,136L667,136L671,134L674,128L668,123L668,120L671,116L670,112L666,109L666,106L673,106L678,104L679,100L675,97L675,92L672,91L675,87L677,92L679,95L683,94L683,91L678,84L678,77L685,75L689,72L687,69L681,70L678,67L680,63L683,66L689,66L690,56L693,52L701,52L703,50L693,49L695,40L699,39L700,43L702,45L704,42L702,40L710,32L710,28L712,25L719,24L719,19L712,16L714,14L718,18L720,14L724,12L727,5L722,3L723,9L712,8L712,0L722,-2L724,-4L729,-1L731,-5L730,-10L734,-10L740,-17L738,-19L736,-15L728,-17L728,-23L731,-24L728,-28L725,-26L717,-31L718,-36L720,-36L725,-32L729,-32L727,-35L720,-40L725,-43L728,-46L725,-50L723,-46L716,-43L714,-44L713,-50L716,-53L722,-56L722,-59L719,-60L960,-60Z"];
const SITES: [number, number][] = [[308, 365], [417, 275], [497, 248], [698, 211]];

const T = ({ x, y, size, fill = INK, bold = true, anchor = "middle", o = 1, children }: {
  x: number; y: number; size: number; fill?: string; bold?: boolean; anchor?: "start" | "middle" | "end"; o?: number; children: ReactNode;
}) => (
  <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 800 : 500} textAnchor={anchor} opacity={o} letterSpacing={size > 90 ? "-0.03em" : 0}>{children}</text>
);

const Ink = ({ d, p, color = RUST, w = 8 }: { d: string; p: number; color?: string; w?: number }) =>
  p > 0 ? <path d={d} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - p} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /> : null;

const Pin = ({ x, y, color = RUST, s = 1 }: { x: number; y: number; color?: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={8} cy={12} rx={17} ry={10} fill="#000" opacity={0.25} />
    <circle r={17} fill={color} /><circle cx={-5} cy={-6} r={5} fill="#fff" opacity={0.6} />
  </g>
);

const Slip = ({ x, y, w, h, p = 1, tilt = 0, children }: { x: number; y: number; w: number; h: number; p?: number; tilt?: number; children?: ReactNode }) => p <= 0 ? null : (
  <g opacity={Math.min(1, p * 2)} transform={`translate(${x + w / 2} ${y - (1 - p) * 80}) rotate(${tilt + (1 - p) * 4})`}>
    <rect x={-w / 2 + 8} y={12} width={w} height={h} fill="#5b3320" opacity={0.22} filter="url(#soft)" />
    <rect x={-w / 2} width={w} height={h} fill={PAPER} />
    <g transform={`translate(${-w / 2} 0)`}>{children}</g>
    <Pin x={0} y={8} />
  </g>
);

/** A survey board of pressed salt: beds of rock run across it, crystals catch the light. */
const Board = ({ children }: { children: ReactNode }) => {
  const f = useCurrentFrame(), { frames } = useTiming();
  return (
    <Canvas>
      <defs>
        <filter id="soft" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="9" /></filter>
        <linearGradient id="salt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F8E8DA" /><stop offset="1" stopColor={SALT} /></linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#salt)" />
      <g fill="none" stroke={DEEP} strokeWidth={3} opacity={0.6}>
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M0 ${90 + i * 150} Q270 ${60 + i * 150 + (i % 3) * 22} 540 ${96 + i * 150} T1080 ${80 + i * 150}`} />)}
      </g>
      {Array.from({ length: 46 }, (_, i) => {
        const x = (i * 397) % 1080, y = (i * 611) % 1900, r = 6 + (i * 7) % 9;
        return <path key={i} d={`M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z`} fill="#fff" opacity={0.3 + 0.25 * Math.sin(f / 16 + i)} />;
      })}
      <g transform={`translate(540 740) scale(${1 + 0.015 * f / frames}) translate(-540 -740)`}>{children}</g>
    </Canvas>
  );
};

/** Oil filling a clipped space below `y`, with a slow swell on top. */
const Oil = ({ x, w, y, bottom, amp = 5 }: { x: number; w: number; y: number; bottom: number; amp?: number }) => {
  const f = useCurrentFrame();
  const top = Array.from({ length: 33 }, (_, i) => `L${x + (w * i) / 32} ${y + Math.sin(i / 3 + f / 9) * amp}`).join(" ");
  return (
    <g>
      <path d={`M${x} ${bottom} ${top} L${x + w} ${bottom} Z`} fill={OIL} />
      <path d={`M${top.slice(1)}`} fill="none" stroke="#6B5140" strokeWidth={amp + 1} />
    </g>
  );
};

const VESSEL = "M250 345 Q250 300 330 300 H690 Q770 300 770 345 L790 620 L765 900 L785 1130 Q780 1235 690 1235 H330 Q240 1235 235 1130 L255 900 L230 620 Z";

/** One cavern standing for the whole reserve. Level against 714 million barrels, linear, 0 at the floor. */
const Low = () => {
  const cue = useCue(), p = useProgress();
  const k = 935 / 714, lvl = (v: number) => 1235 - v * k;
  const v = 415.4 - (415.4 - 255.7) * p(4, cue("low") - 2), hit = p(cue("low") - 2, 9);
  return (
    <Board>
      <T x={540} y={262} size={62}>US emergency oil reserve</T>
      <clipPath id="ves"><path d={VESSEL} /></clipPath>
      <path d={VESSEL} fill={PAPER} />
      <g clipPath="url(#ves)"><Oil x={220} w={580} y={lvl(v)} bottom={1240} /></g>
      <path d={VESSEL} fill="none" stroke={CLAY} strokeWidth={16} strokeLinejoin="round" />
      {[0, 200, 400, 600].map((n) => (
        <g key={n}><line x1={196} x2={222} y1={lvl(n)} y2={lvl(n)} stroke={INK} strokeWidth={5} /><T x={182} y={lvl(n) + 13} size={38} anchor="end">{n}</T></g>
      ))}
      <T x={900} y={336} size={32} bold={false}>full: 714</T>
      <T x={510} y={360} size={34} bold={false}>million barrels</T>
      <Ink d={`M808 ${lvl(255.7)} H1000`} p={hit} w={8} />
      <T x={905} y={lvl(255.7) - 20} size={76} fill={RUST} o={hit}>255.7</T>
      {hit > 0 && (
        <g transform={`translate(510 590) rotate(-5) scale(${1.6 - 0.6 * hit})`} opacity={hit}>
          <rect x={-240} y={-105} width={480} height={210} rx={12} fill={PAPER} stroke={RUST} strokeWidth={11} />
          <T x={0} y={-8} size={80} fill={RUST}>LOWEST</T><T x={0} y={72} size={64} fill={RUST}>since 1982</T>
        </g>
      )}
    </Board>
  );
};

const Where = () => {
  const cue = useCue(), p = useProgress();
  const cav = p(cue("salt") - 8, 20), dim = p(cue("half") - 8, 20);
  const top = 885, H = 357, W = 28; // 200 by 2,550 feet, one scale both ways
  return (
    <Board>
      <Slip x={80} y={215} w={920} h={560} p={0.6 + 0.4 * p(0, 12)}>
        <svg x={10} y={30} width={900} height={500} viewBox="0 0 900 500">
          <rect width={900} height={500} fill="#BFD6D6" />
          {STATES.map((d, i) => <path key={i} d={d} fill={i < 2 ? SALT : "#E9DDD2"} stroke={CLAY} strokeWidth={3} />)}
          <T x={150} y={250} size={50} o={p(cue("Texas") - 5, 10)}>Texas</T>
          <T x={583} y={120} size={38} o={p(cue("Louisiana") - 5, 10)}>Louisiana</T>
          {SITES.map(([x, y], i) => { const q = p(cue(i < 2 ? "Texas" : "Louisiana") + (i % 2) * 6, 10); return q > 0 && <g key={i} opacity={q}><Pin x={x} y={y - (1 - q) * 60} s={1.15} /></g>; })}
          <T x={600} y={420} size={34} bold={false} fill={TEAL}>four storage sites</T>
        </svg>
      </Slip>
      <g opacity={1 - cav}>
        <T x={540} y={1010} size={190} fill={RUST} o={p(cue("2557") - 4, 8)}>255.7</T>
        <T x={540} y={1090} size={52} o={p(cue("million") - 4, 8)}>million barrels</T>
        <T x={540} y={1160} size={40} bold={false} o={p(cue("Department") - 6, 10)}>US Department of Energy, 28 December 2026</T>
      </g>
      <g opacity={cav}>
        <rect x={80} y={835} width={920} height={435} fill={DEEP} />
        <rect x={80} y={835} width={920} height={26} fill="#8A5A40" />
        {Array.from({ length: 8 }, (_, i) => {
          const x = 140 + i * 56;
          return (
            <g key={i}>
              <rect x={x} y={top} width={W} height={H * cav} rx={11} fill={PAPER} />
              <clipPath id={`c${i}`}><rect x={x} y={top} width={W} height={H} rx={11} /></clipPath>
              <g clipPath={`url(#c${i})`}><Oil x={x} w={W} y={top + H * (0.55 + ((i * 5) % 4) * 0.08)} bottom={top + H * cav} amp={1} /></g>
              <line x1={x + W / 2} x2={x + W / 2} y1={835} y2={top} stroke={INK} strokeWidth={4} />
            </g>
          );
        })}
        <Ink d={`M620 ${top} V${top + H} M600 ${top} H640 M600 ${top + H} H640`} p={dim} />
        <T x={665} y={1035} size={74} fill={RUST} anchor="start" o={dim}>½ mile</T>
        <T x={665} y={1088} size={36} anchor="start" bold={false} o={dim}>2,550 feet tall,</T>
        <T x={665} y={1130} size={36} anchor="start" bold={false} o={dim}>200 feet wide</T>
        <T x={665} y={1235} size={28} anchor="start" bold={false}>oil levels: illustration</T>
      </g>
    </Board>
  );
};

/** Three published levels on one axis from zero. */
const Drawdown = () => {
  const cue = useCue(), p = useProgress();
  const base = 1130, k = 1.72;
  const bars: [number, string, string, number][] = [[415.4, "415", "End Feb", p(0, 22)], [283.4, "283", "End Sep", p(cue("disrupted") - 6, 18)], [255.7, "256", "25 Dec", p(cue("supplies") - 4, 18)]];
  const rel = p(cue("172") - 6, 14);
  return (
    <Board>
      <Slip x={80} y={215} w={920} h={1050}>
        <T x={460} y={90} size={52}>Oil in the US reserve, 2026</T>
        <T x={460} y={140} size={36} bold={false}>million barrels</T>
        <g transform="translate(-80 -215)">
          {[0, 100, 200, 300, 400].map((v) => (
            <g key={v}><line x1={210} x2={960} y1={base - v * k} y2={base - v * k} stroke={v ? DEEP : INK} strokeWidth={v ? 3 : 6} /><T x={195} y={base - v * k + 12} size={36} bold={false} anchor="end">{v}</T></g>
          ))}
          {bars.map(([v, n, d, q], i) => {
            const x = 240 + i * 245;
            return (
              <g key={d}>
                <rect x={x} y={base - v * k * q} width={200} height={v * k * q} fill={i === 2 ? RUST : OIL} />
                <T x={x + 100} y={base - v * k + 100} size={92} fill="#fff" o={i ? q : p(14, 8)}>{n}</T>
                <T x={x + 100} y={1182} size={42}>{d}</T>
              </g>
            );
          })}
          <T x={705} y={490} size={36} bold={false} o={p(cue("March") - 5, 10)}>agreed in March:</T>
          <T x={705} y={592} size={104} fill={RUST} o={rel}>−172</T>
          <Ink d="M455 470 C495 435 540 490 558 545" p={rel} />
          <T x={540} y={1235} size={32} bold={false}>source: US Energy Department</T>
        </g>
      </Slip>
    </Board>
  );
};

const Barrel = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-31 -38 Q0 -50 31 -38 V38 Q0 50 -31 38 Z" fill={color} />
    <path d="M-31 -38 Q0 -26 31 -38 M-31 -12 Q0 0 31 -12 M-31 14 Q0 26 31 14" fill="none" stroke={PAPER} strokeWidth={4} opacity={0.55} />
  </g>
);

/** One drum is 4 million barrels: 43 lent (172), 11 extra (44), 54 owed back (216). */
const Loan = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const sold = p(cue("sold") - 6, 12), lent = p(cue("lent") - 6, 12), owed = p(cue("216") - 5, 10), extra = cue("extra");
  return (
    <Board>
      <T x={90} y={290} size={78} anchor="start" fill={CLAY}>Sold</T>
      <Ink d="M80 266 H275" p={sold} w={12} />
      <T x={320} y={290} size={78} anchor="start" fill={RUST} o={lent}>Lent</T>
      <T x={990} y={290} size={78} anchor="end" o={lent}>172 million</T>
      <Slip x={80} y={330} w={920} h={705}>
        {Array.from({ length: 54 }, (_, i) => {
          const more = i >= 43, q = more ? p(extra - 6 + (i - 43) * 2, 12) : p(i * 0.4 - 10, 14);
          const back = Math.sin(f / 13 + i * 0.7) * 2;
          return q > 0 && <g key={i} opacity={q}><Barrel x={92 + (i % 9) * 92} y={92 + Math.floor(i / 9) * 104 + (more ? (q - 1) * 20 : 0) + back} color={more ? RUST : OIL} /></g>;
        })}
        <T x={460} y={690} size={30} bold={false}>one drum = 4 million barrels</T>
      </Slip>
      <T x={90} y={1190} size={60} anchor="start" o={owed}>Owed back</T>
      <T x={990} y={1205} size={180} anchor="end" fill={RUST} o={owed}>216</T>
      <T x={990} y={1262} size={40} anchor="end" bold={false} o={owed}>million barrels</T>
      <T x={90} y={1112} size={44} anchor="start" fill={RUST} o={p(extra - 3, 10) * (1 - owed)}>+44 million extra</T>
    </Board>
  );
};

const Price = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const less = p(cue("less") - 6, 14), pump = p(0, 16), split = p(cue("crude") - 8, 16), half = p(cue("half") - 8, 18);
  const drip = (f % 40) / 40;
  return (
    <Board>
      <Slip x={80} y={225} w={440} h={290} p={0.6 + 0.4 * p(0, 12)} tilt={-1.5}>
        <T x={220} y={105} size={50}>Oil returns</T>
        <T x={220} y={180} size={56} fill={RUST}>early 2027</T>
        <g transform={`translate(${f * 0.7 % 60 - 30} 0)`}><Ink d="M150 238 H290 M264 214 L290 238 L264 262" p={1} /></g>
      </Slip>
      <Ink d="M520 370 C600 370 640 420 740 480" p={less} />
      <Slip x={560} y={475} w={440} h={290} p={less} tilt={1.5}>
        <T x={220} y={100} size={50}>Until then</T>
        <T x={220} y={170} size={50} fill={RUST}>thinner cushion</T>
        <T x={220} y={232} size={36} bold={false} o={p(cue("shortage") - 5, 10)}>for a new shortage</T>
      </Slip>
      <Ink d="M568 660 C530 650 500 670 468 690" p={split} />
      <g opacity={pump} transform={`translate(0 ${(1 - pump) * 60})`}>
        <rect x={130} y={620} width={330} height={610} rx={26} fill={INK} />
        <rect x={95} y={1215} width={400} height={42} rx={8} fill={CLAY} />
        <rect x={165} y={660} width={260} height={500} rx={10} fill={PAPER} />
        <rect x={165} y={1160 - 250 * half} width={260} height={250 * half} fill={RUST} />
        <T x={295} y={795} size={36} o={split}>refining,</T><T x={295} y={840} size={36} o={split}>delivery, tax</T>
        <T x={295} y={1055} size={52} fill="#fff" o={half}>crude oil</T>
        <path d="M460 760 H500 Q530 760 530 800 V1060 Q530 1110 565 1110 Q600 1110 600 1060 V960" fill="none" stroke={INK} strokeWidth={18} />
        <path d="M578 970 V905 H650 L690 935" fill="none" stroke={INK} strokeWidth={30} strokeLinejoin="round" />
        <path d={`M694 ${955 + drip * 90} q-14 24 0 32 q14 -8 0 -32`} fill={RUST} opacity={1 - drip} />
        <T x={825} y={1125} size={86} fill={RUST} o={half}>about ½</T>
        <T x={825} y={1178} size={38} bold={false} o={half}>of the pump price</T>
        <T x={825} y={1220} size={38} bold={false} o={half}>in the US</T>
      </g>
    </Board>
  );
};

/** Oil still held (255.7) and oil owed (216), stacked at one scale. */
const Promise_ = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pr = p(cue("promise") - 8, 14), sub = p(cue("Subscribe") - 6, 14);
  const k = 1.25, base = 850, a = 255.7 * k, b = 216 * k;
  return (
    <Board>
      <clipPath id="tank"><rect x={150} y={base - a - 10} width={430} height={a + 10} rx={20} /></clipPath>
      <g clipPath="url(#tank)"><Oil x={150} w={430} y={base - a} bottom={base} /></g>
      <rect x={150} y={base - a - b - 12} width={430} height={b} rx={20} fill={PAPER} opacity={0.35 + 0.65 * pr} />
      <rect x={150} y={base - a - b - 12} width={430} height={b} rx={20} fill="none" stroke={RUST} strokeWidth={9} strokeDasharray="26 18" strokeDashoffset={-f} />
      <T x={365} y={base - a - b / 2 + 8} size={74} fill={RUST} o={pr}>promise</T>
      <T x={365} y={base - a / 2 + 24} size={74} fill="#fff" o={p(cue("oil") - 5, 10)}>oil</T>
      <T x={625} y={base - a / 2} size={104} anchor="start" o={p(cue("oil") - 5, 10)}>255.7</T>
      <T x={625} y={base - a / 2 + 52} size={38} anchor="start" bold={false} o={p(cue("oil") - 5, 10)}>million still there</T>
      <T x={625} y={base - a - b / 2} size={104} anchor="start" fill={RUST} o={pr}>216</T>
      <T x={625} y={base - a - b / 2 + 52} size={38} anchor="start" bold={false} o={pr}>million owed back</T>
      <Slip x={110} y={920} w={860} h={330} p={sub} tilt={-1.5}>
        <T x={430} y={180} size={154} fill={RUST}>Subscribe</T>
        <T x={430} y={268} size={44} o={p(cue("wallet") - 14, 10)}>from world event to wallet</T>
      </Slip>
    </Board>
  );
};

export const scenes = [Low, Where, Drawdown, Loan, Price, Promise_];
