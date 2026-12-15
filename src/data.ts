import manifest from "./icons.json";
import setup from "./setup.json";

export type Platform = "macos" | "windows" | "linux";
export type Corners = "rounded" | "squarer";
export type Family = "color" | "black" | "nebula" | "white";

export const FAMILIES: { id: Family; label: string; blurb: string }[] = [
  { id: "color", label: "Color", blurb: "Seven paired colourways, each with a closed and a running look" },
  { id: "black", label: "Black", blurb: "Eight crystals on a black plate" },
  { id: "white", label: "White", blurb: "Eight crystals on a white plate" },
  { id: "nebula", label: "Nebula", blurb: "Deep and light violet, in pairs" },
];

export const ICON_IDS: string[] = manifest.ids;

export const familyOf = (id: string) => id.split("-")[0] as Family;

/** "color-3-running" → "Color 3, running"; "black-5" → "Black 5" */
export const iconName = (id: string) => {
  const [fam, num, state] = id.split("-");
  const base = `${fam[0].toUpperCase()}${fam.slice(1)} ${num}`;
  return state ? `${base}, ${state}` : base;
};

/** The designed partner of a paired icon, if it has one. */
export const partnerOf = (id: string) => {
  if (id.endsWith("-idle")) return id.replace(/-idle$/, "-running");
  if (id.endsWith("-running")) return id.replace(/-running$/, "-idle");
  return null;
};

export const assetFolder = (platform: Platform, corners: Corners) =>
  platform === "macos" ? "macos" : platform === "linux" ? "linux" : `windows-${corners}`;

export const previewSrc = (folder: string, id: string) => `./previews/${folder}/${id}.webp`;
export const fileSrc = (folder: string, id: string, ext: string) => `./icons/${folder}/${id}.${ext}`;

export const PLATFORM_LABEL: Record<Platform, string> = {
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
};

export const detectPlatform = (): Platform => {
  if (typeof navigator === "undefined") return "macos";
  const ua = `${navigator.userAgent} ${(navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? ""}`;
  if (/Win/i.test(ua)) return "windows";
  if (/Linux|X11|CrOS/i.test(ua) && !/Android/i.test(ua)) return "linux";
  return "macos";
};

/** Setup steps, shown on the page and written into every zip. Edit src/setup.json. */
export const SETUP: Record<Platform, { steps: string[]; note: string }> = setup;
