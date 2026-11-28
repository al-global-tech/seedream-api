#!/usr/bin/env python3
"""Seedream 4.5: make a picture

    export MARTLLM_API_KEY=...        # make a key at https://martllm.com
    python python/text_to_image.py "A storybook illustration of a red fox sitting in an autumn forest, soft watercolor style"

Saves each picture next to you and prints what it cost.
"""
import argparse
import base64
import os
import sys

import requests

API = os.environ.get("MARTLLM_BASE_URL", "https://api.martllm.com/v1")
MODEL = "bytedance/seedream-4.5"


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




def main():
    p = argparse.ArgumentParser(description="Seedream 4.5: make a picture")
    p.add_argument("prompt", help="what the picture should show")
    p.add_argument("-n", type=int, default=None, help="how many pictures (1-10)")
    p.add_argument("--size", type=str, default="1536x1024", choices=["1024x1024", "1024x768", "768x1024", "1536x1024", "1024x1536"], help="width x height")
    p.add_argument("--out", default="text_to_image.png", help="file name; a number is added when there are several")
    a = p.parse_args()
    s = session()

    body = {"model": MODEL, "prompt": a.prompt}
    if a.n is not None:
        body["n"] = a.n
    if a.size is not None:
        body["size"] = a.size

    res = check(s.post(f"{API}/images/generations", json=body, timeout=300))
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
