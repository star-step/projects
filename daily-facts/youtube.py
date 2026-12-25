"""YouTube for the daily fact video.

  youtube.py list            titles already on the channel, newest first
  youtube.py upload <slug>   publish build/<slug>.mp4

The OAuth client id and secret are never here: they are a network secret for oauth2.googleapis.com
that the environment's proxy puts on the token request. YOUTUBE_REFRESH_TOKEN is useless without them.
"""
import json
import os
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).parent
API = "https://www.googleapis.com/youtube/v3"
SCIENCE_AND_TECHNOLOGY = "28"


def ok(response: requests.Response) -> requests.Response:
    if not response.ok:
        raise RuntimeError(f"{response.status_code} from {response.url.split('?')[0]}: {response.text}")
    return response


def session() -> requests.Session:
    token = ok(requests.post(
        "https://oauth2.googleapis.com/token",
        auth=("set-by-proxy", "set-by-proxy"),
        data={"grant_type": "refresh_token", "refresh_token": os.environ["YOUTUBE_REFRESH_TOKEN"]},
    )).json()["access_token"]
    s = requests.Session()
    s.headers["Authorization"] = f"Bearer {token}"
    return s


def published(s: requests.Session) -> list[dict]:
    channel = ok(s.get(f"{API}/channels", params={"part": "contentDetails", "mine": "true"})).json()["items"][0]
    params = {"part": "snippet", "maxResults": 50,
              "playlistId": channel["contentDetails"]["relatedPlaylists"]["uploads"]}
    videos = []
    while True:
        page = ok(s.get(f"{API}/playlistItems", params=params)).json()
        videos += [item["snippet"] for item in page["items"]]
        if "nextPageToken" not in page:
            return videos
        params["pageToken"] = page["nextPageToken"]


def upload(s: requests.Session, slug: str) -> str:
    script = json.loads((ROOT / "videos" / slug / "script.json").read_text())
    video = (ROOT / "build" / f"{slug}.mp4").read_bytes()
    if script["title"] in {v["title"] for v in published(s)}:
        raise RuntimeError(f"already on the channel: {script['title']!r}")

    sources = "\n".join(f"- {source['url']}" for source in script["sources"])
    start = ok(s.post(
        "https://www.googleapis.com/upload/youtube/v3/videos",
        params={"uploadType": "resumable", "part": "snippet,status"},
        headers={"X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(video))},
        json={
            "snippet": {
                "title": script["title"],
                "description": f"{script['description']}\n\nSources:\n{sources}\n\nNarrated with a synthetic voice.",
                "tags": script["tags"],
                "categoryId": SCIENCE_AND_TECHNOLOGY,
                "defaultLanguage": "en",
            },
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False},
        },
    ))
    result = ok(s.put(start.headers["Location"], data=video, headers={"Content-Type": "video/mp4"})).json()
    return f"https://youtube.com/shorts/{result['id']} ({result['status']['privacyStatus']})"


match sys.argv[1:]:
    case ["list"]:
        for video in published(session()):
            print(video["publishedAt"][:10], video["title"])
    case ["upload", slug]:
        print(upload(session(), slug))
    case _:
        sys.exit(__doc__)
