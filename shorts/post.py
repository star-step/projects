"""What goes with a video when it is posted: its description and keywords, within YouTube's limits."""


def keywords(script: dict) -> str:
    return ", ".join(script["tags"])


def description(script: dict) -> str:
    links = "\n".join(source["url"] for source in script["sources"])
    text = "\n\n".join(filter(None, [
        script["description"],
        f"Sources:\n{links}" if links else "",
        "Narrated with a synthetic voice.",
        " ".join(script["hashtags"]),
    ]))
    # YouTube counts bytes, not characters. The owner wants the keywords inside the same limit.
    if (size := len(f"{text}\n\n{keywords(script)}".encode())) >= 5000:
        raise ValueError(f"description and keywords must be under 5000 bytes together, not {size}")
    if len(text) > 4000:
        raise ValueError("Telegram cannot send a description over 4000 characters")
    if len(keywords(script)) > 400:
        raise ValueError("keywords must be at most 400 characters")
    if set("<>") & set(script["title"] + text + keywords(script)):
        raise ValueError("YouTube rejects < and > in the title, description and keywords")
    return text
