"""YouTube for the daily videos.

  youtube.py list <channel>            what the channel has published, newest first, with views and likes
  youtube.py upload <channel>/<slug>   publish build/<slug>.mp4

The OAuth client id and secret are never here: they are a network secret for oauth2.googleapis.com
that the environment's proxy puts on the token request. Each channel has its own refresh token, in
YOUTUBE_REFRESH_TOKEN_<CHANNEL>, which is useless without them.
"""
import json
import os
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).parent
API = "https://www.googleapis.com/youtube/v3"


def ok(response: requests.Response) -> requests.Response:
    if not response.ok:
        raise RuntimeError(f"{response.status_code} from {response.url.split('?')[0]}: {response.text}")
    return response


def session(channel: str) -> requests.Session:
    token = ok(requests.post(
        "https://oauth2.googleapis.com/token",
        auth=("set-by-proxy", "set-by-proxy"),
        data={"grant_type": "refresh_token", "refresh_token": os.environ[f"YOUTUBE_REFRESH_TOKEN_{channel.upper()}"]},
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
        ids = ",".join(item["snippet"]["resourceId"]["videoId"] for item in page["items"])
        videos += ok(s.get(f"{API}/videos", params={"part": "snippet,statistics", "id": ids})).json()["items"]
        if "nextPageToken" not in page:
            return videos
        params["pageToken"] = page["nextPageToken"]


def upload(channel: str, slug: str) -> str:
    s = session(channel)
    script = json.loads((ROOT / "channels" / channel / "videos" / slug / "script.json").read_text())
    video = (ROOT / "build" / f"{slug}.mp4").read_bytes()
    if script["title"] in {v["snippet"]["title"] for v in published(s)}:
        raise RuntimeError(f"already on the channel: {script['title']!r}")

    links = "\n".join(f"- {source['url']}" for source in script["sources"])
    sources = f"\n\nSources:\n{links}" if links else ""
    start = ok(s.post(
        "https://www.googleapis.com/upload/youtube/v3/videos",
        params={"uploadType": "resumable", "part": "snippet,status"},
        headers={"X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(video))},
        json={
            "snippet": {
                "title": script["title"],
                "description": f"{script['description']}{sources}\n\nNarrated with a synthetic voice.",
                "tags": script["tags"],
                "categoryId": script["category"],
                "defaultLanguage": "en",
            },
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False},
        },
    ))
    result = ok(s.put(start.headers["Location"], data=video, headers={"Content-Type": "video/mp4"})).json()
    return f"https://youtube.com/shorts/{result['id']} ({result['status']['privacyStatus']})"


match sys.argv[1:]:
    case ["list", channel]:
        for video in published(session(channel)):
            info, stats = video["snippet"], video["statistics"]
            print(f"{info['publishedAt'][:10]}  {stats.get('viewCount', 0):>7} views  {stats.get('likeCount', 0):>5} likes  {info['title']}")
            print("    " + info["description"].split("\n")[0])
    case ["upload", video]:
        print(upload(*video.split("/")))
    case _:
        sys.exit(__doc__)
