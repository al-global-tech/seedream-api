#!/usr/bin/env python3
"""Seedream v4 — Edit (Venice): change a picture

    export MARTLLM_API_KEY=...        # make a key at https://martllm.com
    python python/edit_image.py "Give the fox a small green scarf and add falling leaves" --image photo.png

Saves each picture next to you and prints what it cost.
"""
import argparse
import base64
import os
import sys

import requests

API = os.environ.get("MARTLLM_BASE_URL", "https://api.martllm.com/v1")
MODEL = "bytedance/seedream-v4-edit"


def session():
    key = os.environ.get("MARTLLM_API_KEY")
    if not key:
        sys.exit("Set MARTLLM_API_KEY first (make a key at https://martllm.com).")
    s = requests.Session()
    s.headers["Authorization"] = f"Bearer {key}"
    return s


def check(r):
    """The JSON body, or exit with the API's own error message."""
    if r.status_code >= 400:
        try:
            msg = r.json()["error"]["message"]
        except (ValueError, KeyError, TypeError):
            msg = r.text
        sys.exit(f"HTTP {r.status_code}: {msg}")
    return r.json()


def picture(s, image):
    """A public https link (or a data: URI) is sent as it is. A local file is
    uploaded once to /v1/files (kept 24 hours) and its id is sent instead."""
    if image.startswith(("https://", "data:", "file_")):
        return image
    with open(image, "rb") as f:
        return check(s.post(f"{API}/files", files={"file": f}, timeout=120))["id"]


def main():
    p = argparse.ArgumentParser(description="Seedream v4 — Edit (Venice): change a picture")
    p.add_argument("prompt", help="the change to make")
    p.add_argument("--image", action="append", required=True, help="the picture to change (a public https link or a local file); repeat it to add reference pictures")
    p.add_argument("--aspect-ratio", type=str, default=None, choices=["1:1", "3:2", "16:9", "21:9", "9:16", "2:3", "3:4", "4:5"], help="shape")
    p.add_argument("-n", type=int, default=None, help="how many pictures (1-10)")
    p.add_argument("--size", type=str, default=None, choices=["1024x1024", "1024x768", "768x1024", "1536x1024", "1024x1536"], help="width x height")
    p.add_argument("--out", default="edit_image.png", help="file name; a number is added when there are several")
    a = p.parse_args()
    s = session()

    body = {"model": MODEL, "prompt": a.prompt}
    body["input_images"] = [picture(s, i) for i in a.image]  # the first one is changed
    if a.aspect_ratio is not None:
        body["aspect_ratio"] = a.aspect_ratio
    if a.n is not None:
        body["n"] = a.n
    if a.size is not None:
        body["size"] = a.size

    res = check(s.post(f"{API}/images/edits", json=body, timeout=300))
    stem, ext = os.path.splitext(a.out)
    for i, item in enumerate(res["data"]):
        name = a.out if len(res["data"]) == 1 else f"{stem}-{i + 1}{ext}"
        if item.get("b64_json"):
            data = base64.b64decode(item["b64_json"])
        else:  # a link on api.martllm.com: download it with the same key
            r = s.get(item["url"], timeout=120)
            r.raise_for_status()
            data = r.content
        with open(name, "wb") as f:
            f.write(data)
        print(f"Saved {name}")
    cost = (res.get("usage") or {}).get("cost_usd")
    if cost is not None:
        print(f"Billed ${cost:.4f}")


if __name__ == "__main__":
    main()
