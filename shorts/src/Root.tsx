import "@fontsource/bricolage-grotesque/500.css";
import "@fontsource/bricolage-grotesque/800.css";
import { AbsoluteFill, Audio, Composition, Sequence, continueRender, delayRender, staticFile } from "remotion";
import { palette, scenes, timing } from "./current";
import { Captions } from "./Captions";
import { FONT, SceneContext } from "./kit";

const fonts = delayRender("fonts");
Promise.all([500, 800].map((w) => document.fonts.load(`${w} 40px "Bricolage Grotesque"`))).then(() => continueRender(fonts));

if (scenes.length !== timing.length) {
  throw new Error(`script.json has ${timing.length} scenes, Scenes.tsx has ${scenes.length}`);
}

const Short = () => (
  <AbsoluteFill style={{ background: palette.bg, color: palette.ink, fontFamily: FONT }}>
    <Audio src={staticFile("audio.wav")} />
    {timing.map((t, i) => {
      const Scene = scenes[i];
      return (
        <Sequence key={i} from={t.from} durationInFrames={t.frames}>
          <SceneContext.Provider value={t}>
            <Scene />
            <Captions />
          </SceneContext.Provider>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

const last = timing[timing.length - 1];

export const Root = () => (
  <Composition id="Short" component={Short} width={1080} height={1920} fps={30} durationInFrames={last.from + last.frames} />
);
