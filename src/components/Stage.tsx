import { Folder, Globe, Mail, Music2, Search, Settings, CalendarDays } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import Dock from "@/smoothui/components/dock";
import { cn } from "@/lib/utils";
import { type Corners, type Platform, assetFolder, previewSrc } from "@/data";

export type Wallpaper = "light" | "dark";

/** One flat colour per system, so the icons are the only thing that stands out. */
const WALLPAPER: Record<Platform, string> = {
  macos: "#4D80B4",
  windows: "#334D81",
  linux: "#D06B4C",
};

interface StageProps {
  platform: Platform;
  corners: Corners;
  closed: string;
  running: string;
  isOpen: boolean;
  wallpaper: Wallpaper;
  onOpenChange: (open: boolean) => void;
  /** Lets the "Open Obsidian" button outside the stage trigger the same launch. */
  launchRef: React.RefObject<(() => void) | null>;
}

const GENERIC_APPS = [
  { id: "files", label: "Files", Glyph: Folder, tint: "from-sky-400 to-sky-600" },
  { id: "browser", label: "Browser", Glyph: Globe, tint: "from-teal-400 to-emerald-600" },
  { id: "mail", label: "Mail", Glyph: Mail, tint: "from-indigo-400 to-indigo-600" },
  { id: "calendar", label: "Calendar", Glyph: CalendarDays, tint: "from-rose-400 to-rose-600" },
  { id: "music", label: "Music", Glyph: Music2, tint: "from-amber-300 to-orange-500" },
  { id: "settings", label: "Settings", Glyph: Settings, tint: "from-zinc-400 to-zinc-600" },
];

/** A neutral stand-in app, padded like the real icon set so sizes line up. */
const AppTile = ({ Glyph, inset }: { Glyph: typeof Folder; tint?: string; inset: number }) => (
  <span className="flex size-full items-center justify-center">
    <span
      className="flex items-center justify-center rounded-[23%] bg-white text-[#1e1b26] opacity-45"
      style={{ width: `${inset * 100}%`, height: `${inset * 100}%` }}
    >
      <Glyph className="size-[48%]" strokeWidth={1.75} />
    </span>
  </span>
);

const CrossfadeIcon = ({ src, alt }: { src: string; alt: string }) => (
  <span className="relative block size-full">
    <AnimatePresence initial={false}>
      <motion.img
        alt={alt}
        animate={{ opacity: 1 }}
        className="absolute inset-0 size-full select-none"
        draggable={false}
        exit={{ opacity: 0 }}
        initial={{ opacity: 0 }}
        key={src}
        src={src}
        transition={{ duration: 0.35 }}
      />
    </AnimatePresence>
  </span>
);

const useNarrow = () => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
};

const useClock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

/** A plain note window that appears while Obsidian is "running". */
const AppWindow = ({ platform, open, origin }: { platform: Platform; open: boolean; origin: string }) => {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          animate={{ opacity: 1, scale: 1, y: 0 }}
          aria-hidden="true"
          className="absolute top-[13%] left-1/2 h-[54%] w-[min(78%,560px)] -translate-x-1/2 overflow-hidden rounded-xl border border-foreground/10 bg-card shadow-2xl shadow-black/25"
          exit={{ opacity: 0, scale: reduce ? 1 : 0.92, y: reduce ? 0 : 24 }}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.6, y: reduce ? 0 : 90 }}
          style={{ transformOrigin: origin }}
          transition={{ type: "spring", bounce: 0.12, duration: reduce ? 0 : 0.5 }}
        >
          <div className="flex h-7 items-center gap-1.5 border-foreground/10 border-b px-3">
            {platform === "macos" ? (
              <>
                <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                <span className="size-2.5 rounded-full bg-[#febc2e]" />
                <span className="size-2.5 rounded-full bg-[#28c840]" />
              </>
            ) : (
              <span className="ml-auto flex gap-3 text-[10px] text-foreground/50">
                <span>—</span>
                <span>▢</span>
                <span>✕</span>
              </span>
            )}
          </div>
          <div className="flex h-full">
            <div className="hidden w-1/4 space-y-2 border-foreground/10 border-r p-3 sm:block">
              {[70, 55, 80, 45, 62].map((w, i) => (
                <div className="h-1.5 rounded-full bg-foreground/10" key={i} style={{ width: `${w}%` }} />
              ))}
            </div>
            <div className="flex-1 space-y-2.5 p-4">
              <div className="h-3 w-2/5 rounded-full bg-foreground/20" />
              {[92, 84, 88, 60, 0, 90, 76].map((w, i) => (
                <div className="h-1.5 rounded-full bg-foreground/10" key={i} style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default function Stage({ platform, corners, closed, running, isOpen, wallpaper, onOpenChange, launchRef }: StageProps) {
  const narrow = useNarrow();
  const clock = useClock();
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const folder = assetFolder(platform, corners);
  const reduce = useReducedMotion();

  // macOS: the Dock bounces while the app launches, then the app swaps in its running icon.
  const toggleMac = () => {
    window.clearTimeout(timer.current);
    if (isOpen) {
      onOpenChange(false);
    } else {
      timer.current = window.setTimeout(() => onOpenChange(true), reduce ? 0 : 620);
    }
  };

  launchRef.current = () => {
    if (platform === "macos") {
      // Click the real Dock tile so the launch bounce plays.
      const tile = rootRef.current?.querySelector<HTMLButtonElement>('nav button[aria-label^="Obsidian"]');
      if (tile) tile.click();
      else toggleMac();
    } else {
      onOpenChange(!isOpen);
    }
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const macIcon = isOpen ? running : closed;
  const obsidianItem = (src: string, inset = false): ReactNode => (
    <span className={cn("block size-full", inset && "p-[3%]")}>
      <CrossfadeIcon alt="" src={src} />
    </span>
  );

  let body: ReactNode;
  if (platform === "macos") {
    const base = narrow ? 34 : 50;
    const items = [
      ...GENERIC_APPS.slice(0, 3).map((a) => ({ id: a.id, label: a.label, icon: <AppTile Glyph={a.Glyph} inset={0.805} tint={a.tint} />, active: a.id === "files" })),
      { id: "obsidian", label: "Obsidian", icon: obsidianItem(previewSrc(folder, macIcon)), active: isOpen, onSelect: toggleMac },
      ...GENERIC_APPS.slice(3).map((a) => ({ id: a.id, label: a.label, icon: <AppTile Glyph={a.Glyph} inset={0.805} tint={a.tint} /> })),
    ];
    body = (
      <>
        <div className="absolute inset-x-0 top-0 flex h-6 items-center justify-between bg-white/25 px-4 text-[11px] text-foreground/85 backdrop-blur-md dark:bg-black/25">
          <span className="font-semibold">{isOpen ? "Obsidian" : "Finder"}</span>
          <span className="tabular-nums">{clock}</span>
        </div>
        <AppWindow open={isOpen} origin="50% 140%" platform="macos" />
        <div className="absolute inset-x-0 bottom-1 flex justify-center">
          <Dock baseSize={base} distance={base * 3.4} gap={narrow ? 6 : 9} items={items} magnification={narrow ? 1.3 : 1.55} />
        </div>
      </>
    );
  } else if (platform === "windows") {
    const tile = narrow ? 30 : 36;
    body = (
      <>
        <button
          className="absolute top-5 left-5 flex w-20 flex-col items-center gap-1 rounded-md p-1.5 text-center text-[11px] text-white outline-none [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
          onDoubleClick={() => onOpenChange(true)}
          type="button"
        >
          <img alt="" className="size-11" draggable={false} src={previewSrc(folder, closed)} />
          Obsidian
        </button>
        <AppWindow open={isOpen} origin="50% 150%" platform="windows" />
        <div className="absolute inset-x-0 bottom-0 flex h-12 items-center justify-center gap-1 border-white/40 border-t bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-[#1c1c1c]/80">
          <span className="mr-1 hidden h-8 items-center gap-2 rounded-full bg-foreground/[0.06] px-3 text-[11px] text-foreground/60 sm:flex">
            <Search className="size-3.5" /> Search
          </span>
          {GENERIC_APPS.slice(0, 3).map((a) => (
            <span className="flex size-10 items-center justify-center" key={a.id}>
              <span style={{ width: tile, height: tile }}>
                <AppTile Glyph={a.Glyph} inset={0.92} tint={a.tint} />
              </span>
            </span>
          ))}
          <button
            aria-label={isOpen ? "Obsidian (running)" : "Obsidian"}
            className="relative flex size-10 items-center justify-center rounded-md outline-none hover:bg-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-brand"
            onClick={() => onOpenChange(!isOpen)}
            type="button"
          >
            <span style={{ width: tile, height: tile }}>
              <CrossfadeIcon alt="" src={previewSrc(folder, closed)} />
            </span>
            <motion.span
              animate={{ width: isOpen ? 16 : 0, opacity: isOpen ? 1 : 0 }}
              className="absolute bottom-0.5 h-[3px] rounded-full bg-brand"
              initial={false}
            />
          </button>
          {GENERIC_APPS.slice(3, 5).map((a) => (
            <span className="flex size-10 items-center justify-center" key={a.id}>
              <span style={{ width: tile, height: tile }}>
                <AppTile Glyph={a.Glyph} inset={0.92} tint={a.tint} />
              </span>
            </span>
          ))}
          <span className="absolute right-4 hidden text-[11px] text-foreground/70 tabular-nums sm:block">{clock}</span>
        </div>
      </>
    );
  } else {
    const base = narrow ? 30 : 40;
    const items = [
      { id: "obsidian", label: "Obsidian", icon: obsidianItem(previewSrc(folder, closed)), active: isOpen, onSelect: () => onOpenChange(!isOpen) },
      ...GENERIC_APPS.slice(0, 4).map((a) => ({ id: a.id, label: a.label, icon: <AppTile Glyph={a.Glyph} inset={0.92} tint={a.tint} />, active: a.id === "files" })),
    ];
    body = (
      <>
        <div className="absolute inset-x-0 top-0 flex h-6 items-center justify-center bg-black/80 text-[11px] text-white/90 tabular-nums">{clock}</div>
        <AppWindow open={isOpen} origin="0% 30%" platform="linux" />
        <div className="absolute top-8 bottom-2 left-1 flex items-center">
          <Dock baseSize={base} distance={base * 3} gap={6} items={items} magnification={1} orientation="vertical" />
        </div>
      </>
    );
  }

  return (
    <div
      className="relative isolate aspect-[4/3] w-full overflow-hidden rounded-[18px] ring-1 ring-foreground/10 sm:aspect-[16/10]"
      data-wallpaper={wallpaper}
      style={{ background: WALLPAPER[platform] }}
      ref={rootRef}
    >
      {body}
    </div>
  );
}
