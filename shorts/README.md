# Shorts

Makes one narrated, captioned video a day for each channel and delivers it on Telegram, ready to upload to YouTube. A scheduled Claude session per channel follows
[the daily-short skill](../.claude/skills/daily-short/SKILL.md): it researches, writes and draws; the scripts here do the rest.

| File | Job |
|---|---|
| `setup.sh` | Install dependencies, the Kokoro voice model, and pinned copies of the skills used |
| `channels/<channel>/channel.md` | What the channel covers, its look, voice and rules |
| `channels/<channel>/videos/<slug>/` | One video: `script.json` (words, sources, sounds) and `Scenes.tsx` (drawings) |
| `voice.py` | Narration, sound effects, and the timing of every word |
| `make.sh` | Voice, render, loudness, contact sheet |
| `telegram.py` | Send the video, title, description and keywords to the channel's topic |

The `videos` folders are the record of what has been covered.

## Telegram

1. In Telegram, message **@BotFather**, send `/newbot`, and copy the token.
2. Create a group, turn on **Topics** in its settings, and add the bot as an admin that may **Manage topics**.
3. Save the token in the cloud environment's settings as the environment variable `TELEGRAM_BOT_TOKEN`.
4. Within 24 hours, run `.venv/bin/python telegram.py setup`. It creates one topic per channel and writes `topics.json`, to be committed.

## Licences

Remotion is free for individuals and companies of up to 3 people. Larger companies need a licence.

The style guides in `lemo-opuscar` are CC BY-NC and are fetched, not copied here. Its licence says that films made with them are yours, commercial ones included, with no credit needed. The other skills are MIT.
