import { useCurrentFrame } from "remotion";
import { palette } from "./current";
import { useTiming, type Timing } from "./kit";

const MAX_CHARS = 20;

/** Short groups of words that also break wherever the narrator pauses. */
const group = (words: Timing["words"]) => {
  const groups: Timing["words"][] = [[]];
  for (const word of words) {
    const current = groups[groups.length - 1];
    const length = [...current, word].map((w) => w.text).join(" ").length;
    const paused = current.length > 0 && /[.,!?:;]$/.test(current[current.length - 1].text);
    if (current.length > 0 && (paused || length > MAX_CHARS)) groups.push([word]);
    else current.push(word);
  }
  return groups;
};

/** Sits above the area that the Shorts buttons and title cover. */
export const Captions = () => {
  const frame = useCurrentFrame();
  const current = group(useTiming().words).filter((g) => g[0].frame <= frame).pop();
  if (!current) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 1330, textAlign: "center", fontSize: 76, fontWeight: 800, lineHeight: 1.1 }}>
      {current.map((w, i) => (
        <span key={i} style={{ color: w.frame <= frame ? palette.accent : palette.ink }}>{w.text} </span>
      ))}
    </div>
  );
};
