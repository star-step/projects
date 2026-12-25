"""videos/<slug>/script.json -> public/voice.wav + src/current.ts (scene and word timings, in frames)."""
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).parent
FPS = 30
SCENE_GAP_S = 0.3
TAIL_S = 0.8
MIN_S, MAX_S = 20, 58
PAUSES = ".,!?:;"


def check_script(script: dict) -> None:
    if not 1 <= len(script["title"]) <= 100:
        raise ValueError("title must be 1-100 characters")
    if len({s["url"].split("/")[2] for s in script["sources"]}) < 2:
        raise ValueError("a fact needs sources from at least 2 different sites")
    for scene in script["scenes"]:
        if bad := re.findall(r"[^\w\s.,!?'’:;-]", scene["narration"]):
            raise ValueError(f"spell out {bad} in: {scene['narration']!r}")


def clauses(items: list, ends_clause) -> list[list]:
    groups, current = [], []
    for item in items:
        current.append(item)
        if ends_clause(item):
            groups.append(current)
            current = []
    return groups + [current] if current else groups


def word_starts(kokoro: Kokoro, text: str, phonemes: list) -> list[tuple[str, float]]:
    """Start time of every written word.

    The voice model times phonemes, and may join or expand words ("of the", "1977"). So within
    each clause, a word takes the share of the phonemes that it has when spoken alone. Going clause
    by clause keeps a one-phoneme error from putting a word on the wrong side of a pause.
    """
    count = lambda s: sum(c.isalpha() for c in s)
    written = clauses(text.split(), lambda w: w[-1] in PAUSES)
    spoken = clauses(phonemes, lambda p: p.phoneme in PAUSES)
    if len(written) != len(spoken):
        raise ValueError(f"write abbreviations without full stops (US, not U.S.) in: {text!r}")

    starts = []
    for words, sounds in zip(written, spoken):
        sounds = [p for p in sounds if p.phoneme.isalpha()]
        sizes = [count(kokoro.tokenizer.phonemize(w)) for w in words]
        firsts = np.concatenate([[0], np.cumsum(sizes)[:-1]]) / sum(sizes) * len(sounds)
        starts += [(w, sounds[round(i)].start) for w, i in zip(words, firsts)]
    return starts


def main(slug: str) -> None:
    script = json.loads((ROOT / "videos" / slug / "script.json").read_text())
    check_script(script)
    kokoro = Kokoro(str(ROOT / "models/kokoro.onnx"), str(ROOT / "models/voices.bin"))

    audio, scenes, now = [], [], 0.0
    for scene in script["scenes"]:
        samples, rate, phonemes = kokoro.create_timed(scene["narration"], script["voice"], speed=1.05)
        words = word_starts(kokoro, scene["narration"], phonemes)
        gap = TAIL_S if scene is script["scenes"][-1] else SCENE_GAP_S
        length = len(samples) / rate + gap
        scenes.append({
            "from": round(now * FPS),
            "frames": round((now + length) * FPS) - round(now * FPS),
            "words": [{"text": w, "frame": round(t * FPS)} for w, t in words],
        })
        audio += [samples, np.zeros(int(gap * rate), dtype=samples.dtype)]
        now += length

    if not MIN_S <= now <= MAX_S:
        raise ValueError(f"video is {now:.1f}s, must be {MIN_S}-{MAX_S}s")

    (ROOT / "public").mkdir(exist_ok=True)
    sf.write(ROOT / "public/voice.wav", np.concatenate(audio), rate)
    (ROOT / "src/current.ts").write_text(
        f'export {{ scenes }} from "../videos/{slug}/Scenes";\n'
        f"export const palette = {json.dumps(script['palette'])};\n"
        f"export const timing = {json.dumps(scenes)};\n"
    )
    for s in scenes:
        print(f"{s['from'] / FPS:5.1f}s  +{s['frames'] / FPS:4.1f}s  " + " ".join(w["text"] for w in s["words"]))


main(sys.argv[1])
