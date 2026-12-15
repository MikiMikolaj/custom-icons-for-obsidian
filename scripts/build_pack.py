"""Build the full download pack (every icon, every system) from public/icons.

Usage: python3 scripts/build_pack.py <author name> <tip url> [output folder]
The zip is named with the version from package.json.
"""
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "public" / "icons"
SETUP = json.loads((ROOT / "src" / "setup.json").read_text(encoding="utf-8"))
IDS = json.loads((ROOT / "src" / "icons.json").read_text())["ids"]
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
TOP = "Custom Icons for Obsidian"

author, tip_url = sys.argv[1], sys.argv[2]
out = Path(sys.argv[3] if len(sys.argv) > 3 else ".") / f"{TOP} {VERSION}.zip"


def name(icon_id: str) -> str:
    fam, num, *state = icon_id.split("-")
    return " ".join([fam.capitalize(), num, *state])


def setup_txt(platform: str, label: str, contents: str) -> str:
    s = SETUP[platform]
    lines = [f"{TOP} {VERSION}: how to set up on {label}", "", contents, ""]
    lines += [f"{i}. {step}" for i, step in enumerate(s["steps"], 1)]
    lines += ["", s["note"], ""]
    return "\r\n".join(lines)


readme = "\r\n".join([
    f"{TOP} {VERSION}",
    "",
    "34 icons in four styles (Color, Black, Nebula, White), designed in the style of macOS app icons",
    "and adapted for Windows and Linux.",
    "Open the folder for your system. Each one has its own setup steps.",
    "",
    "macOS: pick one icon for when Obsidian is closed (.icns) and one for while it's running (.png).",
    "The Color and Nebula icons come in designed pairs (idle and running). Black and White icons work in either role.",
    "",
    "Windows: choose Rounded corners or Squarer corners.",
    "",
    f"Icons by {author}. If you enjoy them, you can leave a tip: {tip_url}",
    "",
    "About the logo",
    "The Obsidian name, crystal logo and app icon belong to Obsidian and are their trademarks.",
    "I didn't design the logo: these icons are a fan-made customisation of it, and this project",
    "isn't affiliated with or endorsed by Obsidian. Obsidian's brand guidance: https://obsidian.md/brand",
    "",
    "Terms of use",
    "Free to use on your own devices, share for free and change for your own use.",
    "Please don't sell the icons or include them in anything you sell.",
    "",
])

with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    z.writestr(f"{TOP}/Read me first.txt", readme)
    for i in IDS:
        z.write(ICONS / "macos" / f"{i}.icns", f"{TOP}/macOS/When closed (icns)/{name(i)}.icns")
        z.write(ICONS / "macos" / f"{i}.png", f"{TOP}/macOS/When running (png)/{name(i)}.png")
        z.write(ICONS / "windows-rounded" / f"{i}.ico", f"{TOP}/Windows/Rounded corners/{name(i)}.ico")
        z.write(ICONS / "windows-squarer" / f"{i}.ico", f"{TOP}/Windows/Squarer corners/{name(i)}.ico")
        z.write(ICONS / "linux" / f"{i}.png", f"{TOP}/Linux/{name(i)}.png")
    z.writestr(f"{TOP}/macOS/How to set up.txt", setup_txt("macos", "macOS",
        "Use a file from 'When closed (icns)' for step 1 and one from 'When running (png)' for step 2."))
    z.writestr(f"{TOP}/Windows/How to set up.txt", setup_txt("windows", "Windows",
        "Pick one .ico file from 'Rounded corners' or 'Squarer corners'."))
    z.writestr(f"{TOP}/Linux/How to set up.txt", setup_txt("linux", "Linux", "Pick one .png file."))

print(out, round(out.stat().st_size / 1e6, 1), "MB")
