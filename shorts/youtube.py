"""Puts finished videos on YouTube, private until 9 pm in India. Markets and trends stay private until the owner publishes them.

  youtube.py channels                            the YouTube channel behind every saved key
  youtube.py upload <channel>/<slug> "<check>"   upload build/<slug>.mp4, and send its link on Telegram
                                                 with what the owner should check before it goes public

The OAuth client id and secret are never here: they are a network secret for oauth2.googleapis.com
that the environment's proxy puts on the token request. Each channel has its own refresh token, in
YOUTUBE_REFRESH_TOKEN_<CHANNEL>, which is useless without them.
"""
import json
import os
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

import post
import telegram

ROOT = Path(__file__).parent
API = "https://www.googleapis.com/youtube/v3"
KEY = "YOUTUBE_REFRESH_TOKEN_"
CATEGORIES = {"facts": "28", "history": "27", "machines": "28", "markets": "25", "mind": "27",
              "money": "27", "space": "28", "story": "1", "trends": "24"}
OWNER_PUBLISHES = {"markets", "trends"}  # live news, prices and real companies
INDIA = ZoneInfo("Asia/Kolkata")


def ok(response: requests.Response) -> requests.Response:
    if not response.ok:
        raise RuntimeError(f"{response.status_code} from {response.url.split('?')[0]}: {response.text}")
    return response


def session(channel: str) -> requests.Session:
    token = ok(requests.post(
        "https://oauth2.googleapis.com/token",
        auth=("set-by-proxy", "set-by-proxy"),
        data={"grant_type": "refresh_token", "refresh_token": os.environ[KEY + channel.upper()]},
        timeout=60,
    )).json()["access_token"]
    s = requests.Session()
    s.headers["Authorization"] = f"Bearer {token}"
    return s


def own_channel(s: requests.Session) -> dict:
    return ok(s.get(f"{API}/channels", params={"part": "snippet,contentDetails", "mine": "true"}, timeout=60)).json()["items"][0]


def recent_titles(s: requests.Session) -> set[str]:
    playlist = own_channel(s)["contentDetails"]["relatedPlaylists"]["uploads"]
    response = s.get(f"{API}/playlistItems", params={"part": "snippet", "maxResults": 50, "playlistId": playlist}, timeout=60)
    if response.status_code == 404:  # a channel without videos has no uploads playlist yet
        return set()
    return {item["snippet"]["title"] for item in ok(response).json()["items"]}


def publish_time(now: datetime) -> datetime:
    """The next 9 pm in India that leaves the owner at least an hour to stop the video."""
    nine = now.astimezone(INDIA).replace(hour=21, minute=0, second=0, microsecond=0)
    return nine if nine - now >= timedelta(hours=1) else nine + timedelta(days=1)


def upload(channel: str, slug: str, check: str) -> None:
    script = json.loads((ROOT / "channels" / channel / "videos" / slug / "script.json").read_text())
    video = (ROOT / "build" / f"{slug}.mp4").read_bytes()
    s = session(channel)
    if script["title"] in recent_titles(s):
        raise RuntimeError(f"already on the channel: {script['title']!r}")

    status = {"privacyStatus": "private", "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False}
    if channel in OWNER_PUBLISHES:
        plan = "Draft. It stays private until you publish it."
    else:
        goes_public = publish_time(datetime.now(INDIA))
        status["publishAt"] = goes_public.isoformat()
        plan = f"Goes public by itself on {goes_public:%d %B at %H:%M} India time. To stop it, set Visibility to Private."

    start = ok(s.post(
        "https://www.googleapis.com/upload/youtube/v3/videos",
        params={"uploadType": "resumable", "part": "snippet,status"},
        headers={"X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(video))},
        json={
            "snippet": {
                "title": script["title"],
                "description": post.description(script),
                "tags": script["tags"],
                "categoryId": CATEGORIES[channel],
                "defaultLanguage": "en",
            },
            "status": status,
        },
        timeout=60,
    ))
    result = ok(s.put(start.headers["Location"], data=video, headers={"Content-Type": "video/mp4"}, timeout=600)).json()
    link = f"https://studio.youtube.com/video/{result['id']}/edit"
    print(f"{link} ({result['status']['privacyStatus']}, publishAt {result['status'].get('publishAt')})")
    telegram.say(channel, f"{plan}\n{link}\n\nCheck: {check}")


def channels() -> None:
    for name in sorted(k.removeprefix(KEY).lower() for k in os.environ if k.startswith(KEY)):
        found = own_channel(session(name))
        print(f"{name:<9} {found['snippet']['title']}  {found['snippet'].get('customUrl', '')}")


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["channels"]:
            channels()
        case ["upload", video, check]:
            upload(*video.split("/"), check)
        case _:
            sys.exit(__doc__)
