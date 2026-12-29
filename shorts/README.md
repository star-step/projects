# Shorts

Makes two narrated, captioned videos a day for each channel and delivers it on Telegram and YouTube. Videos go public by themselves, one in the morning and one in the evening in India, at hours that alternate until `youtube.py slots` shows which work best; markets and trends wait for the owner. A scheduled Claude session per channel follows
[the daily-short skill](../.claude/skills/daily-short/SKILL.md): it researches, writes and draws; the scripts here do the rest.

| File | Job |
|---|---|
| `setup.sh` | Install dependencies, the Kokoro voice model, and pinned copies of the skills used |
| `channels/<channel>/channel.md` | What the channel covers, its look, voice and rules |
| `channels/<channel>/videos/<slug>/` | One video: `script.json` (words, sources, sounds) and `Scenes.tsx` (drawings) |
| `youtube-rules.md` | What every subject and finished video is checked against |
| `voice.py` | Narration, sound effects, and the timing of every word |
| `make.sh` | Voice, render, loudness, contact sheet |
| `post.py` | Description and keywords, within YouTube's limits |
| `youtube.py` | Upload a video as private, schedule it, and send its link on Telegram |
| `telegram.py` | Send the video, title, description and keywords to the channel's topic |

The `videos` folders are the record of what has been covered.

## Telegram

1. In Telegram, message **@BotFather**, send `/newbot`, and copy the token.
2. Create a group, turn on **Topics** in its settings, and add the bot as an admin that may **Manage topics**.
3. Save the token in the cloud environment's settings as the environment variable `TELEGRAM_BOT_TOKEN`.
4. Within 24 hours, run `.venv/bin/python telegram.py setup`. It creates one topic per channel and writes `topics.json`, to be committed.

## YouTube

Once:

1. In [Google Cloud](https://console.cloud.google.com), create a project and enable **YouTube Data API v3**.
2. Set up the OAuth consent screen as **External**, then set its publishing status to **In production**. In "Testing", access ends after 7 days.
3. Create an OAuth client of type **Web application** with the redirect URI `https://developers.google.com/oauthplayground`.
4. Save the client in the cloud environment as a network secret for `oauth2.googleapis.com`, type username and password: the client ID is the username, the client secret is the password.

For each channel:

5. In the [OAuth Playground](https://developers.google.com/oauthplayground), open the settings, tick **Use your own OAuth credentials** and enter the client. Authorise these scopes, choosing the channel when Google asks, then exchange the code for tokens:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly`
6. Save the refresh token in the cloud environment's settings as `YOUTUBE_REFRESH_TOKEN_<CHANNEL>`, for example `YOUTUBE_REFRESH_TOKEN_FACTS`.

Then, in a new session, `.venv/bin/python youtube.py channels` shows which YouTube channel each key opens.

## Licences

Remotion is free for individuals and companies of up to 3 people. Larger companies need a licence.

The style guides in `lemo-opuscar` are CC BY-NC and are fetched, not copied here. Its licence says that films made with them are yours, commercial ones included, with no credit needed. The other skills are MIT.
