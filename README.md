# Custom Icons for Obsidian

34 free app icons for Obsidian in four styles (Color, Black, Nebula, White), designed in the style of macOS app icons and adapted for Windows and Linux. On a Mac you can use two: one for when Obsidian is closed and one for while it's running.

This repository is the icon picker website. Visitors choose their system, browse the styles, preview icons on a mock desktop and download only the files they need, with setup steps included.

Live site: https://mikimikolaj.github.io/custom-icons-for-obsidian/

## Links and version

Name, profile, Gumroad and repository links are in `src/config.ts`.

The version number is the `version` field in `package.json`. Raise it whenever you publish an update (1.0.0 → 1.1.0 for new icons, → 1.0.1 for small fixes) and add a line to `CHANGELOG.md`. The footer, the download names and the setup notes all read it from there.

## Publish on GitHub Pages

1. Push this folder to a new public repository on GitHub, on the `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push to `main`. The first run takes a minute or two. The address appears in the Actions run and in Settings → Pages.

## Work on it locally

You need Node.js 22 or newer.

```sh
npm install
npm run dev
```

## Where things live

| Path | What it is |
| --- | --- |
| `public/icons/` | The files people download: `.icns` and `.png` for macOS, `.ico` for both Windows corner styles, `.png` for Linux |
| `public/previews/` | 256 px thumbnails used on the page |
| `src/setup.json` | Setup steps for each system, used on the page and in every zip |
| `src/smoothui/` | SmoothUI components (Dock, Tabs, Toggle Group, Button), copied in from [SmoothUI](https://smoothui.dev) under its MIT licence |
| `scripts/build_icons.py` | Rebuilds `public/icons` and `public/previews` from 1024 px PNG exports |
| `scripts/build_pack.py` | Builds the full pack zip for Gumroad |

## Adding or changing icons

Export the frames from Figma as 1024 px PNGs, named `macos-…`, `win-…` and `win-sq-…`, then run:

```sh
pip install pillow
python3 scripts/build_icons.py path/to/export build
cp -r build/icons build/previews public/
cp build/icons.json src/icons.json
python3 scripts/build_pack.py "Mikołaj Mikołajczak" "https://mikiverse0.gumroad.com/l/Custom-Icons-for-Obsidian"
```

## Licence

- Website code: MIT, see `LICENSE`.
- Icons: free to use and share, not for sale, see `ICONS-LICENSE.md`.
- The Obsidian name, crystal logo and app icon belong to Obsidian and are their trademarks. I didn't design the logo, and this fan project isn't affiliated with or endorsed by Obsidian.
