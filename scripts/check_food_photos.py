#!/usr/bin/env python3
"""
Strict verification script for Tal.Food menu photos.
Fails (exit 1) if:
  - any menu item has an empty imageUrl
  - any referenced image file does not exist on disk
  - any two menu items share the same imageUrl
  - any two menu items have the same SHA-256 file hash
"""
import hashlib
import os
import re
import sys

MENU_FILE = "src/data/foodMenu.ts"
PUBLIC_DIR = "public"

def main() -> int:
    with open(MENU_FILE, "r", encoding="utf-8") as f:
        txt = f.read()

    block = txt[txt.index("export const FOOD_MENU"):]
    pattern = re.compile(
        r'id:\s*"([^"]+)"[\s\S]*?shopId:\s*"([^"]+)"[\s\S]*?name:\s*"([^"]+)"[\s\S]*?imageUrl:\s*"([^"]*)"'
    )
    items = [
        {"id": m.group(1), "shopId": m.group(2), "name": m.group(3), "imageUrl": m.group(4)}
        for m in pattern.finditer(block)
    ]

    errors = []
    seen_urls = {}
    seen_hashes = {}

    for it in items:
        url = it["imageUrl"].strip()
        if not url:
            errors.append(f"MISSING_URL: {it['shopId']} / {it['id']} ({it['name']})")
            continue

        if url in seen_urls:
            errors.append(f"DUP_URL: {it['id']} shares '{url}' with {seen_urls[url]}")
        else:
            seen_urls[url] = it["id"]

        disk_path = os.path.join(PUBLIC_DIR, url.lstrip("/").replace("/", os.sep))
        if not os.path.isfile(disk_path):
            errors.append(f"FILE_NOT_FOUND: {it['id']} -> {disk_path}")
            continue

        with open(disk_path, "rb") as imgf:
            digest = hashlib.sha256(imgf.read()).hexdigest()

        if digest in seen_hashes:
            errors.append(f"DUP_HASH: {it['id']} ({url}) has same hash as {seen_hashes[digest]}")
        else:
            seen_hashes[digest] = f"{it['id']} ({url})"

    print(f"Checked {len(items)} menu items.")
    print(f"Unique URLs: {len(seen_urls)} | Unique SHA-256 hashes: {len(seen_hashes)}")

    if errors:
        print(f"FAILED with {len(errors)} error(s):")
        for e in errors[:40]:
            print("  -", e)
        if len(errors) > 40:
            print(f"  ... and {len(errors) - 40} more")
        return 1

    print("PASSED: All menu items have unique, existing, non-empty photos with unique hashes.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
