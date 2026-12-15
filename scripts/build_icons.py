"""Build every icon file from the 1024px Figma exports.

Usage: python3 build_icons.py <export_dir> <out_dir>

Output layout (used by both the website and the full pack):
  site/icons/<platform>/<id>.<ext>     files the picker downloads
  site/previews/<platform>/<id>.webp   256px thumbnails for the grid
"""
import json
import sys
from pathlib import Path

from PIL import Image

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])

# platform key -> (filename prefix in the export, folder name in the export)
PLATFORMS = {
    "macos": ("macos-", "macOS"),
    "windows-rounded": ("win-", "Windows & Linux"),
    "windows-squarer": ("win-sq-", "Windows - squarer corners"),
    "linux": ("win-", "Windows & Linux"),
}

ICO_SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]


def find_sources():
    files = {p.name: p for p in SRC.rglob("*.png")}
    ids = sorted(n[len("macos-"):-4] for n in files if n.startswith("macos-"))
    return files, ids


def resized(img, size):
    return img.resize((size, size), Image.Resampling.LANCZOS)


def main():
    files, ids = find_sources()
    assert len(ids) == 34, len(ids)
    icons = OUT / "icons"
    previews = OUT / "previews"
    for key, (prefix, _) in PLATFORMS.items():
        (icons / key).mkdir(parents=True, exist_ok=True)
        (previews / key).mkdir(parents=True, exist_ok=True)
        for icon_id in ids:
            src = files[f"{prefix}{icon_id}.png"]
            img = Image.open(src).convert("RGBA")
            assert img.size == (1024, 1024)
            resized(img, 256).save(previews / key / f"{icon_id}.webp", quality=88, method=4)
            if key == "macos":
                # .icns for Finder (idle), 512 PNG for Obsidian's own setting (running)
                img.save(icons / key / f"{icon_id}.icns")
                resized(img, 512).save(icons / key / f"{icon_id}.png")
            elif key.startswith("windows"):
                img.save(icons / key / f"{icon_id}.ico", sizes=[(s, s) for s in ICO_SIZES])
                resized(img, 512).save(icons / key / f"{icon_id}.png")
            else:  # linux
                resized(img, 512).save(icons / key / f"{icon_id}.png")

    families = {}
    for icon_id in ids:
        fam = icon_id.split("-")[0]
        families.setdefault(fam, []).append(icon_id)
    (OUT / "icons.json").write_text(json.dumps({"ids": ids, "families": families}, indent=1))
    print("built", len(ids), "icons x", len(PLATFORMS), "platforms")


if __name__ == "__main__":
    main()
