"""Puts finished videos on YouTube, private until their publishing slot. Markets and trends stay private until the owner publishes them.

  youtube.py channels                            the YouTube channel behind every saved key
  youtube.py upload <channel>/<slug> "<check>"   upload build/<slug>.mp4, and send its link on Telegram
                                                 with what the owner should check before it goes public
  youtube.py slots                               how videos did in each publishing slot

The OAuth client id and secret are never here: they are a network secret for oauth2.googleapis.com
that the environment's proxy puts on the token request. Each channel has its own refresh token, in
YOUTUBE_REFRESH_TOKEN_<CHANNEL>, which is useless without them.
"""
import json
import os
import sys
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from statistics import median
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
US = ZoneInfo("America/New_York")
# Studies of Shorts favour late afternoon and evening where the viewers are. Which viewers is what the rotation finds out.
SLOTS = [(21, INDIA), (16, US), (19, US)]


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


def publish_time(channel: str, now: datetime) -> datetime:
    """Today's slot for the channel: the next time it comes round that leaves the owner an hour to stop the video.

    The slots rotate, so that every channel uses each one equally often, on every day of the week.
    """
    turn = now.astimezone(INDIA).toordinal() + sorted(CATEGORIES).index(channel)
    hour, zone = SLOTS[turn % len(SLOTS)]
    at = now.astimezone(zone).replace(hour=hour, minute=0, second=0, microsecond=0)
    while at.timestamp() - now.timestamp() < 3600:
        at += timedelta(days=1)
    return at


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
        goes_public = publish_time(channel, datetime.now(INDIA))
        status["publishAt"] = goes_public.isoformat()
        plan = f"Goes public by itself on {goes_public.astimezone(INDIA):%d %B at %H:%M} India time. To stop it, set Visibility to Private."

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


def slots() -> None:
    """Views after at least a week, as a multiple of the channel's own median, so that big channels do not decide."""
    scores = defaultdict(list)
    for channel in sorted(CATEGORIES.keys() - OWNER_PUBLISHES):
        s = session(channel)
        playlist = own_channel(s)["contentDetails"]["relatedPlaylists"]["uploads"]
        items = ok(s.get(f"{API}/playlistItems", params={"part": "contentDetails", "maxResults": 50, "playlistId": playlist}, timeout=60)).json()["items"]
        ids = ",".join(item["contentDetails"]["videoId"] for item in items)
        videos = ok(s.get(f"{API}/videos", params={"part": "snippet,statistics,status", "id": ids}, timeout=60)).json()["items"]
        found = []
        for video in videos:
            at = datetime.fromisoformat(video["snippet"]["publishedAt"])
            slot = next((x for x in SLOTS if (at.astimezone(x[1]).hour, at.minute % 30) == (x[0], 0)), None)
            if slot and video["status"]["privacyStatus"] == "public" and datetime.now(INDIA) - at >= timedelta(days=7):
                found.append((slot, int(video["statistics"]["viewCount"])))
        typical = median([views for _, views in found]) if found else 0
        for slot, views in found:
            if typical:
                scores[slot].append(views / typical)
    for hour, zone in SLOTS:
        ratios = scores[hour, zone]
        print(f"{hour}:00 {zone.key:<17} {len(ratios):>4} videos   " + (f"{median(ratios):.2f} x the channel's usual views" if ratios else "no data yet"))


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["channels"]:
            channels()
        case ["slots"]:
            slots()
        case ["upload", video, check]:
            upload(*video.split("/"), check)
        case _:
            sys.exit(__doc__)
