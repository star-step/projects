"""Hands finished videos over on Telegram, one topic per channel.

  telegram.py setup                   create a topic for every channel, in the group the bot was just added to
  telegram.py send <channel>/<slug>   send build/<slug>.mp4 with its title, description and keywords

Needs TELEGRAM_BOT_TOKEN. Topic ids are kept in topics.json.
"""
import html
import json
import os
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).parent
TOPICS = ROOT / "topics.json"


def call(method: str, **request) -> dict | list:
    url = f"https://api.telegram.org/bot{os.environ['TELEGRAM_BOT_TOKEN']}/{method}"
    try:
        response = requests.post(url, timeout=120, **request)
    except requests.RequestException as error:
        # The original message holds the URL, and so the token.
        raise RuntimeError(f"{method}: {type(error).__name__}") from None
    body = response.json()
    if not body["ok"]:
        raise RuntimeError(f"{method}: {body['description']}")
    return body["result"]


def setup() -> None:
    if TOPICS.exists():
        raise RuntimeError("topics.json exists: the topics are already set up")
    chats = [u["my_chat_member"]["chat"] for u in call("getUpdates") if "my_chat_member" in u]
    groups = {c["id"]: c["title"] for c in chats if c.get("is_forum")}
    if len(groups) != 1:
        raise RuntimeError(f"expected the bot in exactly one group with topics, found {list(groups.values())}")
    [(chat, title)] = groups.items()
    channels = sorted(p.parent.name for p in ROOT.glob("channels/*/channel.md"))
    topics = {c: call("createForumTopic", json={"chat_id": chat, "name": c})["message_thread_id"] for c in channels}
    TOPICS.write_text(json.dumps({"chat": chat, "topics": topics}, indent=2) + "\n")
    print(f"{len(topics)} topics in {title!r}")


def messages(script: dict) -> list[str]:
    """Title, description and keywords, each in its own message, so that one tap copies it."""
    links = "\n".join(source["url"] for source in script["sources"])
    description = "\n\n".join(filter(None, [
        script["description"],
        f"Sources:\n{links}" if links else "",
        "Narrated with a synthetic voice.",
        " ".join(script["hashtags"]),
    ]))
    parts = [("Title", script["title"]), ("Description", description), ("Keywords", ", ".join(script["tags"]))]
    return [f"<b>{name}</b>\n<pre>{html.escape(text)}</pre>" for name, text in parts]


def send(channel: str, slug: str) -> None:
    script = json.loads((ROOT / "channels" / channel / "videos" / slug / "script.json").read_text())
    config = json.loads(TOPICS.read_text())
    target = {"chat_id": config["chat"], "message_thread_id": config["topics"][channel]}
    with open(ROOT / "build" / f"{slug}.mp4", "rb") as video:
        call("sendVideo", data={**target, "width": 1080, "height": 1920, "supports_streaming": "true"},
             files={"video": (f"{slug}.mp4", video, "video/mp4")})
    for text in messages(script):
        call("sendMessage", json={**target, "text": text, "parse_mode": "HTML", "link_preview_options": {"is_disabled": True}})
    print(f"sent {slug} to {channel}")


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["setup"]:
            setup()
        case ["send", video]:
            send(*video.split("/"))
        case _:
            sys.exit(__doc__)
