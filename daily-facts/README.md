# Daily facts

Makes one narrated, captioned fact video a day and publishes it to YouTube. A scheduled Claude session follows
[the daily-fact-video skill](../.claude/skills/daily-fact-video/SKILL.md): it researches, writes and draws; the scripts here do the rest.

| File | Job |
|---|---|
| `setup.sh` | Install dependencies and the Kokoro voice model |
| `videos/<slug>/` | One video: `script.json` (words, sources) and `Scenes.tsx` (drawings) |
| `voice.py` | Narration, and the timing of every word |
| `make.sh` | Voice, render, loudness, contact sheet |
| `youtube.py` | List and upload |

The channel is the record of what has been published, so nothing needs to be saved between runs.

## YouTube access

1. In [Google Cloud](https://console.cloud.google.com), create a project and enable **YouTube Data API v3**.
2. Set up the OAuth consent screen as **External**, then set its publishing status to **In production**. In "Testing", access ends after 7 days.
3. Create an OAuth client of type **Web application** with the redirect URI `https://developers.google.com/oauthplayground`.
4. Save the client in the cloud environment as a network secret for `oauth2.googleapis.com`, type username and password: the client ID is the username, the client secret is the password.
5. In the [OAuth Playground](https://developers.google.com/oauthplayground), open the settings, tick **Use your own OAuth credentials** and enter the client. Authorise these scopes with the account that owns the channel, then exchange the code for tokens:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly`
6. Save the refresh token as the environment variable `YOUTUBE_REFRESH_TOKEN` in the cloud environment's settings.

## Licences

Remotion is free for individuals and companies of up to 3 people. Larger companies need a licence.
