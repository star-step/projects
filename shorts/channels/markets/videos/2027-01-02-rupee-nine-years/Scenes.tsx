import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const INK = "#1D2A1A", PINK = "#A3125F", LEAF = "#B7D196", SAGE = "#6F8560", PAPER = "#FFFCF0", GOLD = "#E9A820", RIM = "#B87A10", GREEN = "#2C6E49", DRUM = "#2E4057", SEA = "#9CCBD0", CORD = "#D0287F";

/** Coastlines only, no borders: Natural Earth (public domain) through world-atlas, Mercator, 900 x 720. */
const LAND = "M900,584L899,583L898,581L894,576L893,575L891,574L887,573L885,572L883,569L882,568L877,564L870,557L869,556L868,554L867,552L864,547L864,546L865,545L865,544L864,543L864,542L865,541L867,541L869,541L871,541L873,542L875,543L878,546L880,547L882,547L886,548L886,548L888,548L892,547L894,547L896,548L898,548L900,548L900,584ZM604,469L605,469L607,469L608,469L610,472L616,476L619,481L619,482L620,483L621,483L621,484L624,489L625,490L625,491L625,491L626,492L627,492L627,493L628,496L628,497L628,498L632,504L633,504L633,505L633,505L633,506L635,509L635,510L636,512L636,517L636,519L635,521L634,524L633,526L632,527L628,530L626,531L621,533L616,535L612,535L609,534L606,532L604,528L603,524L602,520L600,507L600,504L599,499L599,497L600,495L600,499L600,500L601,499L601,495L601,493L603,488L603,487L603,485L603,484L605,481L606,479L606,477L606,475L605,473L607,473L608,474L609,475L610,474L611,474L611,473L608,472L605,471L604,471L603,470L603,469ZM900,348L899,347L898,344L898,341L898,340L896,339L896,338L894,336L892,335L893,336L893,337L892,339L893,342L892,344L891,346L891,347L888,350L886,351L885,351L884,351L882,349L882,348L882,346L881,346L881,346L882,349L882,350L883,352L883,353L880,354L879,354L878,354L878,355L878,355L874,357L873,359L872,360L870,363L867,365L866,365L866,364L866,362L867,360L866,358L866,359L864,362L864,363L862,363L860,363L859,360L859,359L858,358L859,358L859,357L858,358L858,359L857,361L855,362L855,360L855,359L855,358L855,356L856,353L856,352L855,351L855,352L855,354L854,355L853,355L852,357L851,358L848,360L847,360L847,358L848,351L849,350L849,349L850,345L851,343L852,340L852,339L853,337L853,332L853,330L852,327L851,321L848,315L848,313L846,311L848,311L845,309L845,308L844,304L844,301L844,301L843,303L842,304L843,306L843,307L842,308L840,307L838,306L837,303L835,300L835,299L836,299L839,301L840,302L841,301L843,300L843,298L843,297L841,297L841,297L839,295L839,294L839,294L838,293L837,292L838,291L838,290L836,290L834,288L833,287L832,287L831,287L829,287L830,290L830,291L829,291L826,287L827,286L828,285L827,285L827,285L827,281L827,281L827,282L826,283L824,285L823,285L823,284L824,283L824,283L824,282L824,280L823,279L822,278L821,278L822,280L822,283L820,279L816,275L815,274L814,274L813,272L813,270L810,267L809,260L809,257L808,254L807,248L806,247L807,246L807,245L807,245L806,246L805,244L804,242L801,238L800,237L800,235L799,237L797,238L796,240L795,240L791,240L789,238L786,232L786,231L786,228L785,225L785,223L785,222L785,222L785,223L785,224L785,225L782,225L780,224L782,226L784,226L785,228L785,229L785,230L784,231L783,232L783,233L784,235L783,235L782,236L782,237L783,239L784,240L783,241L784,241L785,243L785,245L785,247L784,247L783,248L781,251L780,253L779,255L778,255L777,254L776,253L776,252L777,251L779,248L777,249L776,250L774,251L774,249L773,248L773,246L775,243L773,244L772,246L773,248L772,250L772,252L771,253L769,254L769,255L768,256L768,254L767,252L766,246L766,247L766,251L766,253L766,255L764,257L763,257L762,257L761,255L760,254L759,251L759,250L758,253L757,253L758,254L759,256L759,258L757,258L756,258L755,256L755,258L754,259L753,258L753,258L753,256L753,251L753,251L753,250L752,250L752,249L750,254L751,257L751,258L748,259L746,257L746,256L746,257L745,258L743,258L742,257L742,255L744,251L744,249L742,247L741,247L740,244L740,247L741,247L742,248L743,249L743,251L742,251L740,255L738,256L735,258L727,260L725,261L723,263L721,265L721,268L722,270L723,274L723,275L722,277L721,278L720,280L720,282L719,282L715,285L714,286L713,288L712,287L711,287L712,288L712,289L711,290L710,290L704,292L699,294L698,294L698,293L699,293L699,290L698,290L697,290L694,292L692,295L693,295L693,295L696,294L697,294L697,295L693,297L686,304L685,305L684,307L683,308L680,312L675,317L674,319L666,323L665,324L662,328L659,331L655,334L648,337L644,340L643,343L643,343L643,344L644,345L644,346L644,347L644,348L643,350L641,351L634,354L633,354L628,353L626,354L625,355L623,361L622,362L621,363L621,364L620,364L619,364L618,364L617,362L616,362L615,362L610,364L609,365L606,372L605,376L606,381L607,385L607,387L607,389L606,390L606,392L606,394L608,398L608,399L608,401L609,404L608,404L608,402L607,400L605,402L606,404L609,405L610,407L608,418L606,423L605,425L604,426L602,431L600,436L600,438L600,440L600,442L599,443L601,442L601,443L601,445L601,452L601,460L600,460L598,460L597,460L596,460L594,460L592,461L591,462L591,465L587,471L586,473L585,475L586,476L587,477L589,477L592,478L593,478L594,479L590,478L586,478L577,481L574,483L573,485L572,489L572,491L571,493L566,497L563,498L561,499L558,497L554,495L552,493L546,485L545,484L544,481L544,480L543,479L543,479L542,479L541,475L541,471L540,467L540,467L541,468L542,470L542,473L543,474L543,473L541,467L540,465L539,465L539,464L539,463L539,462L538,460L537,458L534,452L533,447L531,442L529,440L527,436L526,434L524,431L522,430L522,430L517,421L516,416L515,413L514,412L513,404L513,403L513,401L512,398L510,395L509,392L509,392L508,388L508,387L507,385L506,384L505,383L503,379L502,379L500,376L499,372L498,371L500,371L499,369L498,368L497,368L498,366L497,366L496,365L495,362L492,359L492,357L490,352L488,339L487,333L487,331L485,326L484,322L484,320L483,318L483,314L482,313L482,312L482,310L484,308L484,306L484,303L482,306L481,307L481,305L481,302L481,302L481,301L484,301L481,300L480,299L480,298L481,297L480,296L479,292L479,292L479,291L479,287L482,278L482,276L482,273L481,271L481,268L481,268L480,267L479,267L478,263L479,262L480,261L479,261L478,261L479,260L481,258L485,257L486,256L484,257L481,257L476,257L477,254L478,253L479,252L478,252L476,252L477,248L478,248L479,248L481,247L479,247L477,246L475,247L473,246L470,246L471,247L472,248L472,250L471,251L470,252L469,253L468,254L468,255L469,255L470,256L471,256L472,258L471,260L468,266L467,267L460,270L457,272L450,275L448,275L445,275L441,273L435,268L433,267L429,260L425,257L422,254L419,252L416,248L415,246L415,244L417,243L418,244L419,245L420,246L421,246L425,244L427,244L428,243L430,243L433,241L434,241L436,241L439,236L440,233L442,233L442,232L441,231L440,231L440,232L439,233L439,234L437,233L436,234L435,234L430,236L428,237L427,237L420,236L413,232L410,229L408,226L406,222L406,221L409,219L412,217L410,218L407,219L406,220L405,221L403,222L402,219L402,217L401,218L401,219L400,218L399,217L399,217L398,217L396,216L396,217L393,218L393,217L393,216L391,216L390,215L390,214L389,214L389,213L388,213L387,211L387,209L387,207L385,200L383,199L377,198L376,197L377,193L376,191L374,188L374,186L372,185L370,184L368,184L367,185L367,186L371,186L371,186L373,187L371,187L370,187L369,187L362,188L359,189L354,188L348,190L344,190L342,192L340,192L340,191L333,189L332,188L331,188L330,189L329,189L326,188L323,189L322,190L322,191L318,191L316,191L313,191L307,190L306,191L304,192L303,193L301,193L300,192L299,191L299,192L298,193L294,193L292,193L288,192L287,193L286,194L283,193L281,192L273,190L272,189L272,188L271,187L269,190L262,188L260,189L259,188L255,188L253,186L249,187L246,188L241,185L237,184L233,184L231,184L228,183L227,182L224,183L223,182L216,180L215,178L214,176L214,173L212,169L212,164L211,161L210,159L209,157L207,156L206,155L200,154L198,154L195,155L192,157L187,158L186,159L185,161L184,162L181,161L179,163L175,166L172,167L170,167L168,165L163,163L160,163L156,163L154,163L151,160L150,158L148,157L142,155L137,151L136,150L135,148L133,145L128,144L126,142L122,141L119,141L118,141L117,140L113,136L113,134L110,130L110,128L109,124L108,123L106,121L105,120L106,119L106,117L104,116L102,116L102,114L102,112L102,110L100,108L97,105L95,102L94,101L93,98L92,95L91,95L83,98L81,96L75,93L74,92L74,92L75,91L75,91L77,92L78,91L78,90L76,89L74,89L74,90L72,91L72,93L72,94L72,97L71,98L71,98L68,98L67,99L66,100L64,100L63,100L59,98L58,98L56,99L56,99L56,100L57,102L58,105L59,106L59,107L58,107L57,107L56,107L53,109L52,110L52,111L54,111L56,111L57,111L57,112L58,113L58,115L60,119L61,121L62,123L63,125L63,126L64,128L65,129L66,131L67,136L70,139L70,140L71,142L70,143L70,143L72,145L75,147L76,147L78,148L77,149L79,151L81,154L83,154L86,158L91,161L93,164L93,164L92,164L91,163L91,164L91,165L91,166L93,168L94,169L94,171L93,175L93,175L92,174L92,174L91,174L92,177L93,179L94,181L95,184L96,185L99,187L99,190L100,194L102,196L103,198L105,199L105,198L105,198L104,192L104,188L104,187L105,186L106,184L106,182L108,177L110,175L112,174L115,176L117,178L118,181L117,183L116,186L117,187L117,188L118,190L118,193L118,194L118,196L117,197L115,202L115,202L112,203L114,204L115,204L115,204L114,205L113,208L115,208L116,208L117,209L118,209L118,208L119,209L119,210L120,209L121,209L121,213L122,214L123,215L127,215L129,214L134,212L136,211L143,211L148,212L156,213L157,213L162,211L164,209L166,209L167,208L168,206L168,204L169,204L170,203L170,201L172,199L178,195L181,191L182,190L184,188L185,186L192,180L194,178L195,175L195,175L196,173L197,172L197,172L199,172L199,171L200,170L201,170L201,170L201,173L201,174L200,180L199,181L199,182L199,183L200,185L200,195L200,196L202,201L204,205L207,208L209,211L213,215L214,216L221,218L225,219L230,220L233,221L234,221L236,221L238,221L241,223L242,226L243,227L244,229L245,230L248,233L250,237L252,239L254,241L257,241L259,242L259,244L259,246L258,247L256,250L256,252L254,255L251,261L250,262L246,264L243,268L239,273L237,279L236,281L234,281L232,281L231,280L232,279L232,277L231,277L229,278L227,282L225,284L225,286L224,289L223,292L223,294L223,295L224,298L224,302L224,304L224,306L223,307L222,307L218,307L214,308L210,309L208,311L205,314L203,321L200,324L198,325L193,325L187,326L185,327L181,332L180,333L181,334L181,335L181,336L179,339L177,341L172,343L171,342L169,342L166,342L160,342L158,344L155,345L153,346L147,347L144,348L135,352L133,353L131,355L129,357L128,361L129,364L129,366L127,367L124,368L122,370L121,370L120,371L118,372L113,374L108,375L100,377L97,379L94,380L89,381L83,383L80,384L75,387L75,387L74,389L73,391L70,393L68,395L67,395L64,395L61,395L56,395L55,395L54,396L50,398L46,401L44,402L39,403L36,405L34,405L31,406L26,406L21,406L17,407L14,409L12,412L8,413L7,414L6,416L3,417L1,417L0,417L0,0L900,0ZM0,458L4,458L11,454L17,451L19,451L23,452L27,452L30,453L32,452L39,449L43,446L46,445L48,445L52,446L57,446L64,443L66,442L68,442L72,444L73,443L75,443L80,442L85,440L93,439L99,435L100,434L102,432L104,431L111,433L112,433L112,435L112,437L110,439L109,442L110,447L110,454L110,455L110,456L110,457L109,457L108,458L109,458L111,457L111,456L111,456L113,457L114,457L115,458L115,459L113,458L111,458L109,459L107,460L106,461L106,467L105,470L105,475L103,479L102,481L98,485L96,489L96,491L93,497L88,501L87,506L85,509L83,512L80,517L78,521L75,527L75,531L68,543L61,552L56,560L48,569L37,581L23,595L19,598L4,606L0,609L0,458ZM155,419L156,420L158,419L162,419L168,421L167,421L166,422L164,423L161,424L154,425L152,425L151,423L148,421L149,420L149,419L149,419L151,418L153,418ZM148,209L147,210L145,209L148,208L148,207L149,207L150,207L149,208L149,209ZM240,284L239,284L239,284L239,282L241,279L243,276L244,279L242,280L241,283ZM136,209L135,209L135,208L135,208L136,207L136,208ZM197,159L195,161L193,163L192,163L191,163L189,163L188,163L186,165L184,165L182,165L182,165L181,164L181,164L182,164L185,163L189,161L190,160L189,159L189,158L192,159L195,158L197,157L198,158ZM158,211L158,212L156,211L156,212L154,212L153,211L154,210L156,209L157,210ZM101,179L101,180L100,180L99,177L99,175L99,173L99,172L100,172L101,172L100,173L101,174L101,176ZM61,106L60,107L60,107L59,106L58,103L59,102L59,102L59,101L59,101L59,100L60,99L61,100L63,103L63,105L62,105ZM900,617L900,617L896,613L899,613L900,612L900,617ZM900,602L899,600L897,599L897,599L899,599L900,600L900,600L900,602ZM886,597L884,597L883,597L883,596L878,593L877,593L876,592L874,592L873,590L873,589L874,588L874,587L876,588L878,590L879,590L880,591L881,592L885,594L885,595L885,596ZM867,538L866,538L865,538L864,536L865,536L865,536L867,537L867,537ZM842,520L840,522L838,517L838,517L838,515L838,514L840,513L841,514L842,518ZM839,511L837,513L836,512L837,511L837,511L838,510ZM829,496L829,496L828,496L827,495L828,494L828,494ZM834,502L833,502L832,501L832,501L832,500L833,500L834,501L834,502ZM835,499L835,500L834,500L834,499L834,499L834,498L834,497L835,496L835,496L835,497ZM823,480L822,480L821,480L821,479L822,479L822,479L823,479L823,480ZM818,456L817,456L815,456L816,454L815,452L816,452L817,450L818,450L819,451L819,453ZM821,441L820,442L819,441L820,441L820,439L821,440L821,441ZM821,415L821,417L821,414L821,414L821,414L822,414ZM822,439L821,439L821,439L819,435L819,433L818,433L819,432L820,431L820,430L820,429L821,427L821,427L822,427L823,427L823,425L822,425L822,424L822,421L822,420L822,419L822,417L822,416L823,415L823,413L823,412L824,409L824,407L825,404L827,403L827,403L827,405L828,406L827,407L828,409L827,409L827,410L826,411L825,412L825,413L824,414L826,416L826,421L825,423L824,423L824,427L824,427L823,429L823,430L822,431L822,432L823,432L823,433L822,435L822,437ZM857,363L857,364L856,363L856,363L858,361L858,362ZM852,361L850,363L850,360L852,359L853,357L854,356L854,357L853,360ZM838,312L838,312L836,311L835,309L837,308L839,309L839,310L839,311ZM826,289L827,291L826,290L825,288L825,286L826,287ZM839,296L840,298L841,297L842,298L843,299L842,300L842,300L840,301L839,300L839,299L838,298L837,297L838,296ZM807,254L806,256L806,255L806,254L807,253L807,253L807,254ZM808,260L807,261L807,260L807,259L807,257L808,257L808,257L808,257L809,259ZM802,244L801,245L800,244L799,243L800,240L800,240L800,241L801,242L801,244ZM786,234L786,234L785,234L785,233L784,233L785,232ZM788,250L785,250L784,250L787,245L787,243L786,241L785,240L785,239L784,238L784,236L785,235L786,236L787,237L787,238L788,240L790,242L790,244L789,248ZM603,472L602,472L602,471L601,470L602,470L602,470L602,470L602,471ZM602,482L602,483L601,482L600,482L600,481L602,482ZM186,718L186,719L185,719L185,718L183,717L183,716L184,715ZM480,444L480,445L480,444L480,444L481,443L481,443L481,444L481,444ZM485,495L485,496L485,496L485,496L485,495L485,495L485,495L485,495L485,495L486,495L486,495L486,495ZM491,582L491,582L491,582L491,581L491,581L492,581L492,581L492,582ZM493,566L493,566L492,566L492,566L492,566L493,565L493,565L493,565L493,565L493,565L493,565L493,566ZM167,206L167,206L167,206L165,206L165,205L166,205L166,205L167,205Z";

const T = ({ x, y, size, children, fill = INK, anchor = "middle", o = 1, bold = true }: { x: number; y: number; size: number; children: ReactNode; fill?: string; anchor?: "start" | "middle" | "end"; o?: number; bold?: boolean }) =>
  <text x={x} y={y} fontSize={size} fontWeight={bold ? 800 : 500} fill={fill} textAnchor={anchor} opacity={o} letterSpacing={size > 90 ? "-0.03em" : 0}>{children}</text>;

/** A block-printed cloth: rows of one leaf motif, the way a printer stamps it by hand. */
const Cloth = ({ children }: { children: ReactNode }) => (
  <Canvas>
    {Array.from({ length: 104 }, (_, i) => {
      const r = Math.floor(i / 8), x = (i % 8) * 144 + (r % 2 ? 72 : 0) + Math.sin(i * 7) * 3, y = r * 152 + 30 + Math.cos(i * 5) * 3;
      return <g key={i} transform={`translate(${x} ${y})`} fill={LEAF}><path d="M0 -34 C26 -12 24 20 0 30 C-24 20 -26 -12 0 -34 Z" /><circle cx={-32} cy={26} r={6} /><circle cx={32} cy={26} r={6} /><circle cy={46} r={5} /></g>;
    })}
    {children}
  </Canvas>
);
const Pin = ({ x, y }: { x: number; y: number }) => <g><circle cx={x + 5} cy={y + 8} r={15} fill={INK} opacity={0.25} /><circle cx={x} cy={y} r={15} fill={PINK} /><circle cx={x - 4} cy={y - 5} r={5} fill="#fff" opacity={0.6} /></g>;
const String_ = ({ d, p = 1, w = 7 }: { d: string; p?: number; w?: number }) => p <= 0 ? null : <path d={d} fill="none" stroke={CORD} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />;
const Card = ({ x, y, w, h, p = 1, tilt = 0, fill = PAPER, pin = true, children }: { x: number; y: number; w: number; h: number; p?: number; tilt?: number; fill?: string; pin?: boolean; children?: ReactNode }) => p <= 0 ? null : (
  <g opacity={Math.min(1, p * 3)} transform={`translate(${x} ${y - (1 - p) * 70}) rotate(${tilt + (1 - p) * 6} ${w / 2} 0)`}>
    <rect x={7} y={11} width={w} height={h} rx={10} fill={INK} opacity={0.2} /><rect width={w} height={h} rx={10} fill={fill} />{children}{pin && <Pin x={w / 2} y={12} />}
  </g>
);
/** A coin showing the rupee sign (gold) or the dollar sign (green). */
const Coin = ({ x, y, r, kind = "₹", rot = 0 }: { x: number; y: number; r: number; kind?: "₹" | "$"; rot?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <circle cx={r * 0.06} cy={r * 0.1} r={r} fill={INK} opacity={0.25} /><circle r={r} fill={kind === "$" ? "#1E4F34" : RIM} /><circle r={r * 0.86} fill={kind === "$" ? "#4E9A6C" : GOLD} />
    <text y={r * 0.38} fontSize={r * 1.1} fontWeight={800} textAnchor="middle" fill={kind === "$" ? PAPER : "#5A3900"}>{kind}</text>
  </g>
);
/** An oil drum, w wide and h high, standing on (x, y). */
const Drum = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <g transform={`translate(${x - w / 2} ${y - h})`}>
    <rect width={w} height={h} rx={w * 0.06} fill={DRUM} /><rect x={w * 0.1} width={w * 0.12} height={h} fill="#fff" opacity={0.15} />
    {[0, 0.32, 0.64, 0.93].map((k) => <rect key={k} x={-w * 0.03} y={k * h} width={w * 1.06} height={h * 0.07} rx={3} fill="#1B2838" />)}
  </g>
);

/** One leaf for each year of falls; they land in turn, and the coin sinks past them. */
const Nine = () => {
  const f = useCurrentFrame(), p = useProgress(), cue = useCue(), end = cue("row"), dip = p(cue("lost"), 20) * 42 + Math.sin(f / 14) * 7;
  return (
    <Cloth>
      <path d={`M280 ${362 + dip} L800 ${362 - dip}`} stroke={INK} strokeWidth={18} strokeLinecap="round" />
      <Coin x={280} y={350 + dip} r={112} rot={-dip / 4} />
      <Coin x={800} y={350 - dip} r={112} kind="$" />
      <path d="M540 372 L500 455 H580 Z" fill={SAGE} /><circle cx={540} cy={362} r={16} fill={PINK} />
      {Array.from({ length: 9 }, (_, i) => {
        const at = (i * end) / 9, q = p(at, 9), a = p(at + 5, 8), x = 110 + (i % 3) * 300, y = 550 + Math.floor(i / 3) * 240;
        return <g key={i}><Card x={x} y={y} w={260} h={205} p={i ? q : 1} tilt={Math.sin(i * 4) * 2}>
          <T x={92} y={130} size={60}>{2018 + i}</T>
          <path d={`M205 65 V${65 + 85 * a} M180 ${40 + 85 * a} L205 ${65 + 85 * a} L230 ${40 + 85 * a}`} fill="none" stroke={PINK} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={a} />
        </Card></g>;
      })}
    </Cloth>
  );
};

/** Rupees for one dollar at each year's end. The axis runs downward, because a bigger number is a weaker rupee. */
const RATES = [63.87, 69.58, 71.36, 73.01, 74.39, 82.72, 83.19, 85.55, 89.84, 93.45];
const Chart = () => {
  const p = useProgress(), cue = useCue(), a = p(cue("64") - 6, 10), run = p(cue("rupees") + 8, Math.max(20, cue("93.45") - cue("rupees") - 8)), z = p(cue("93.45") - 2, 12);
  const X = (i: number) => 260 + i * 72, Y = (v: number) => 450 + (v - 60) * 20, k = run * 9, i = Math.min(8, Math.floor(k)), t = k - i;
  const pts = RATES.map((v, j) => [X(j), Y(v)]), cx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, cy = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
  return (
    <Cloth>
      <Card x={75} y={225} w={930} h={1030}>{null}</Card>
      <T x={540} y={325} size={50}>Rupees for one US dollar</T>
      <T x={540} y={375} size={34} fill={SAGE} bold={false}>year-end closes; lower = weaker; 2026: PTI</T>
      {[60, 70, 80, 90].map((v) => <g key={v}><line x1={215} x2={960} y1={Y(v)} y2={Y(v)} stroke="#D9DFC8" strokeWidth={4} /><T x={195} y={Y(v) + 12} size={38} anchor="end" bold={false}>{v}</T></g>)}
      <String_ d={"M" + [...pts.slice(0, i + 1), [cx, cy]].map((q) => q.join(" ")).join(" L")} w={12} />
      {pts.map(([x, y], j) => j <= k && <circle key={j} cx={x} cy={y} r={11} fill={INK} />)}
      <Coin x={cx} y={cy} r={36} rot={run * 720} />
      {[0, 3, 6, 9].map((j) => <T key={j} x={X(j)} y={1215} size={38} bold={false}>{2017 + j}</T>)}
      <T x={330} y={Y(63.87) - 10} size={70} anchor="start" fill={PINK} o={a}>63.87</T>
      <T x={820} y={Y(93.45) + 32} size={92} anchor="end" fill={PINK} o={z}>93.45</T>
    </Cloth>
  );
};

const Sea = () => {
  const f = useCurrentFrame(), p = useProgress(), cue = useCue(), go = 0.78 * Math.min(1, f / (cue("dollars") + 20)), n = p(cue("88") - 4, 14), d = p(cue("dollars") - 8, 12);
  // From the mouth of the Gulf to India's west coast, along one curve.
  const A = [215, 182], B = [330, 300], C = [424, 262], u = go, sx = (1 - u) ** 2 * A[0] + 2 * u * (1 - u) * B[0] + u * u * C[0], sy = (1 - u) ** 2 * A[1] + 2 * u * (1 - u) * B[1] + u * u * C[1];
  return (
    <Cloth>
      <defs><clipPath id="map"><rect width={900} height={610} rx={6} /></clipPath></defs>
      <Card x={75} y={225} w={930} h={650} pin={false}>
        <g transform="translate(15 20)" clipPath="url(#map)">
          <rect width={900} height={610} fill={SEA} /><path d={LAND} fill="#F1E3B8" stroke={SAGE} strokeWidth={3} />
          <T x={555} y={250} size={56}>India</T><T x={330} y={450} size={38} fill="#2F6A70" bold={false}>Arabian Sea</T>
          <path d="M215 182 Q330 300 424 262" fill="none" stroke={CORD} strokeWidth={7} strokeDasharray="4 15" strokeLinecap="round" />
          <g transform={`translate(${sx} ${sy + Math.sin(f / 8) * 3})`}>
            <path d="M-62 0 H62 L46 28 H-50 Z" fill={INK} /><rect x={-50} y={-10} width={72} height={12} fill={PINK} /><rect x={28} y={-32} width={24} height={32} fill={PAPER} stroke={INK} strokeWidth={4} />
          </g>
          <Pin x={440} y={250} />
        </g>
      </Card>
      <Card x={75} y={915} w={560} h={345} tilt={-1}>
        <T x={280} y={165} size={130} fill={PINK}>{n > 0 ? `${Math.round(88 * n)}%` : "?"}</T>
        <T x={280} y={222} size={38} bold={false}>of its crude is imported</T>
        <rect x={50} y={258} width={460} height={42} fill="#DDE3CC" /><rect x={50} y={258} width={460 * 0.88 * n} height={42} fill={DRUM} />
      </Card>
      <Card x={675} y={915} w={330} h={345} tilt={1.5}>
        <Drum x={165} y={275} w={150} h={195} />
        <g opacity={d}><Coin x={165} y={185 - (1 - d) * 60} r={58} kind="$" /></g>
        <T x={165} y={322} size={34} o={d}>paid in dollars</T>
      </Card>
    </Cloth>
  );
};

/** Both pairs are drawn to one index: last year's amount is 100, which is 380 px. */
const Bill = () => {
  const f = useCurrentFrame(), p = useProgress(), cue = useCue(), v = p(cue("1.6") - 4, 14), j = p(cue("jumped") - 2, 16), n = p(cue("126") - 4, 12), base = 1060, h = 380;
  const notes = (x: number, top: number) => (
    <g>
      <rect x={x - 88} y={base - top} width={176} height={top} fill={GREEN} />
      {Array.from({ length: Math.floor(top / 19) }, (_, i) => <line key={i} x1={x - 88} x2={x + 88} y1={base - (i + 1) * 19} y2={base - (i + 1) * 19} stroke="#CDE8D3" strokeWidth={4} />)}
      <rect x={x - 26} y={base - top} width={52} height={top} fill={PAPER} opacity={0.85} />
    </g>
  );
  return (
    <Cloth>
      <Card x={60} y={225} w={465} h={1035} tilt={-0.5}>{null}</Card><Card x={555} y={225} w={465} h={1035} tilt={0.5}>{null}</Card>
      <T x={292} y={325} size={50}>Crude bought</T><T x={788} y={325} size={50}>The bill</T>
      <Drum x={185} y={base} w={170} h={h} /><Drum x={400} y={base} w={170} h={h * (1 + 0.016 * v)} />
      {notes(680, h)}{notes(895, h * (1 + 0.536 * j))}
      <T x={292} y={430 + Math.sin(f / 12) * 4} size={84} fill={DRUM} o={v}>+1.6%</T>
      <T x={680} y={610 - j * 130 + Math.sin(f / 12) * 4} size={84} fill={PINK} o={j}>+54%</T>
      {[[185, "2025"], [400, "2026"], [680, "2025"], [895, "2026"]].map(([x, s]) => <T key={x} x={Number(x)} y={base + 52} size={40} bold={false}>{s}</T>)}
      <T x={292} y={1175} size={29} bold={false}>April to November, by weight</T>
      <T x={680} y={1175} size={44}>$82 bn</T><T x={895} y={1175} size={44} fill={PINK} o={n}>$126 bn</T>
      <line x1={90} x2={495} y1={base} y2={base} stroke={INK} strokeWidth={6} /><line x1={585} x2={990} y1={base} y2={base} stroke={INK} strokeWidth={6} />
    </Cloth>
  );
};

/** The loop, as a string run around four pins with coins travelling along it. */
const Loop = () => {
  const f = useCurrentFrame(), p = useProgress(), cue = useCue();
  const at = [0, cue("swap"), cue("lifts"), cue("barrel")], q = at.map((a, i) => i ? p(a - 6, 14) : 1);
  const box = [[90, 240], [590, 240], [590, 790], [90, 790]], arrow = [["M490 425 H590", 1], ["M870 660 V790", 2], ["M590 1000 H490", 3], ["M370 790 V660", 3]] as const;
  const heads = ["M562 400 L590 425 L562 450", "M845 762 L870 790 L895 762", "M518 975 L490 1000 L518 1025", "M345 688 L370 660 L395 688"];
  const up = q[2] * 50;
  return (
    <Cloth>
      {box.map(([x, y], i) => <Card key={i} x={x} y={y} w={400} h={420} p={q[i]} tilt={[-1, 1, -1, 1][i]}>
        {i === 0 && <><Drum x={200} y={300} w={150} h={200} /><T x={200} y={375} size={46}>The oil bill</T></>}
        {i === 1 && <><Coin x={120 + Math.sin(f / 10) * 8} y={200} r={72} /><Coin x={280 - Math.sin(f / 10) * 8} y={200} r={72} kind="$" /><T x={200} y={375} size={46}>Rupees out</T></>}
        {i === 2 && <><path d="M200 300 V120 M150 170 L200 115 L250 170" fill="none" stroke={PINK} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} /><Coin x={200} y={250 - up} r={74} kind="$" /><T x={200} y={375} size={46}>Dollar up</T></>}
        {i === 3 && <><Drum x={110} y={300} w={120} h={170} />{[0, 1, 2, 3].map((n) => <Coin key={n} x={275} y={275 - n * 44 - (1 - p(at[3] + n * 6, 10)) * 60} r={44} />)}<T x={200} y={375} size={38}>Costs more rupees</T></>}
      </Card>)}
      {arrow.map(([d, k], i) => <g key={i} opacity={i === 3 ? p(at[3] + 22, 10) : q[k]}><path d={d} stroke={CORD} strokeWidth={14} fill="none" /><path d={heads[i]} stroke={CORD} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>)}
      <T x={540} y={1268} size={34} bold={false}>illustration</T>
    </Cloth>
  );
};

const Kitchen = () => {
  const f = useCurrentFrame(), p = useProgress(), cue = useCue(), fill = p(cue("half") - 10, 24), a = p(cue("5") - 6, 16), b = p(cue("0.4") - 6, 14);
  const body = "M70 120 C70 90 120 80 120 40 V0 H200 V40 C200 80 250 90 250 120 V480 Q250 510 220 510 H100 Q70 510 70 480 Z", top = 510 - 510 * 0.56 * fill;
  return (
    <Cloth>
      <defs><clipPath id="bottle"><path d={body} /></clipPath></defs>
      <Card x={75} y={225} w={930} h={600}>{null}</Card>
      <g transform="translate(110 285)">
        <rect x={112} y={-32} width={96} height={36} rx={8} fill={PINK} />
        <path d={body} fill="#EAF0DB" />
        <g clipPath="url(#bottle)"><path d={`M0 ${top} Q80 ${top - 10 * Math.sin(f / 9)} 160 ${top} T320 ${top} V520 H0 Z`} fill={GOLD} /></g>
        <path d={body} fill="none" stroke={INK} strokeWidth={8} />
      </g>
      <T x={690} y={345} size={50}>India's cooking oil</T>
      <T x={690} y={545} size={180} fill={PINK}>{Math.round(56 * fill)}%</T>
      <T x={690} y={620} size={50}>imported</T>
      <T x={690} y={755} size={34} fill={SAGE} bold={false}>government figure, 2023-24</T>
      <Card x={75} y={865} w={930} h={395} p={p(cue("Reserve") - 6, 14)}>
        <T x={50} y={95} size={42} anchor="start">If the rupee is 5% weaker than expected</T>
        <rect x={50} y={120} width={800 * a} height={56} fill={GOLD} />
        <T x={50} y={258} size={42} anchor="start" o={b}>Inflation: about 0.4 points more</T>
        <rect x={50} y={283} width={64 * b} height={56} fill={PINK} />
        <T x={850} y={326} size={32} anchor="end" bold={false} fill={SAGE}>Reserve Bank scenario, bars to one scale</T>
      </Card>
    </Cloth>
  );
};

/** One tag, strings to the goods. On "Subscribe" it turns over, and the string is pulled. */
const Tag = () => {
  const f = useCurrentFrame(), p = useProgress(), cue = useCue(), t = p(cue("tag") - 6, 20), s = p(cue("Subscribe") - 5, 16), back = s > 0.5, sway = Math.sin(f / 16) * 2.5, pull = Math.sin(f / 7) * 10 * s;
  return (
    <Cloth>
      <String_ d={`M540 640 Q380 ${820 + pull} 235 930`} p={t} /><String_ d={`M540 640 Q540 ${800 - pull} 540 930`} p={t} /><String_ d={`M540 640 Q700 ${820 + pull} 845 930`} p={t} />
      <g transform={`translate(540 240) rotate(${sway})`}>
        <path d="M0 -60 V60" stroke={CORD} strokeWidth={8} />
        <g transform={`scale(${Math.max(0.03, Math.abs(1 - 2 * s))} 1)`}>
          <path d="M-330 110 L-250 20 H250 L330 110 V420 H-330 Z" fill={INK} opacity={0.2} transform="translate(8 14)" /><path d="M-330 110 L-250 20 H250 L330 110 V420 H-330 Z" fill={back ? PINK : PAPER} />
          <circle cy={66} r={20} fill={back ? "#CFE3B4" : INK} />
          {back ? <><T x={0} y={275} size={122} fill={PAPER}>Subscribe</T><T x={0} y={350} size={44} fill={PAPER} bold={false}>a new headline every day</T></>
            : <><T x={0} y={255} size={150} fill={PINK}>₹93.45</T><T x={0} y={345} size={50} bold={false}>for one dollar</T></>}
        </g>
      </g>
      {[90, 395, 700].map((x, i) => <Card key={x} x={x} y={920} w={290} h={335} tilt={[-1.5, 0, 1.5][i]}>
        {i === 0 && <><Drum x={145} y={250} w={125} h={170} /><T x={145} y={308} size={40}>crude oil</T></>}
        {i === 1 && <><g transform="translate(85 78) scale(0.38 0.34)"><rect x={112} y={-32} width={96} height={36} fill={PINK} /><path d="M70 120 C70 90 120 80 120 40 V0 H200 V40 C200 80 250 90 250 120 V510 H70 Z" fill={GOLD} stroke={INK} strokeWidth={14} /></g><T x={145} y={308} size={40}>cooking oil</T></>}
        {i === 2 && <><rect x={95} y={70} width={100} height={180} rx={16} fill={INK} /><rect x={105} y={88} width={80} height={138} fill={SEA} /><circle cx={145} cy={238} r={6} fill={PAPER} /><T x={145} y={308} size={40}>electronics</T></>}
      </Card>)}
    </Cloth>
  );
};

export const scenes = [Nine, Chart, Sea, Bill, Loop, Kitchen, Tag];
