import JSZip from "jszip";
import { type Corners, fileSrc, iconName as displayName, type Platform, PLATFORM_LABEL, SETUP, assetFolder } from "./data";
import { VERSION, config } from "./config";

/** File-name safe: "Color 3, idle" → "Color 3 idle" */
const iconName = (id: string) => displayName(id).replace(",", "");

const fetchBlob = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load ${url} (${res.status})`);
  return res.blob();
};

const setupText = (platform: Platform, files: string[]) => {
  const { steps, note } = SETUP[platform];
  return [
    `Custom Icons for Obsidian ${VERSION}: how to set up on ${PLATFORM_LABEL[platform]}`,
    "",
    "In this folder:",
    ...files.map((f) => `  ${f}`),
    "",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    note,
    "",
    `Icons by ${config.authorName}. If you enjoy them, you can leave a tip here: ${config.gumroadUrl}`,
    "",
    "The Obsidian name and crystal logo belong to Obsidian and are their trademarks. These icons are a fan-made",
    "customisation, not affiliated with or endorsed by Obsidian. Free for personal use. Please don't sell them.",
    "",
  ].join("\r\n");
};

export interface Selection {
  platform: Platform;
  corners: Corners;
  closed: string;
  running: string;
}

export async function downloadSelection(sel: Selection) {
  const folder = assetFolder(sel.platform, sel.corners);
  const zip = new JSZip();
  const files: string[] = [];

  if (sel.platform === "macos") {
    const closedName = `When closed - ${iconName(sel.closed)}.icns`;
    const runningName = `When running - ${iconName(sel.running)}.png`;
    const [a, b] = await Promise.all([
      fetchBlob(fileSrc(folder, sel.closed, "icns")),
      fetchBlob(fileSrc(folder, sel.running, "png")),
    ]);
    zip.file(closedName, a);
    zip.file(runningName, b);
    files.push(closedName, runningName);
  } else {
    const ext = sel.platform === "windows" ? "ico" : "png";
    const name = `Obsidian icon - ${iconName(sel.closed)}.${ext}`;
    zip.file(name, await fetchBlob(fileSrc(folder, sel.closed, ext)));
    files.push(name);
  }
  zip.file(`How to set up.txt`, setupText(sel.platform, files));

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Custom Icons for Obsidian ${VERSION} - ${PLATFORM_LABEL[sel.platform]}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
