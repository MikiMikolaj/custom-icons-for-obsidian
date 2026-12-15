import { Download, Heart, Moon, Play, Shuffle, Square, Sun } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import IconGrid from "@/components/IconGrid";
import Stage, { type Wallpaper } from "@/components/Stage";
import { VERSION, config } from "@/config";
import {
  type Corners,
  FAMILIES,
  type Family,
  ICON_IDS,
  type Platform,
  PLATFORM_LABEL,
  SETUP,
  assetFolder,
  detectPlatform,
  iconName,
  partnerOf,
  previewSrc,
} from "@/data";
import { downloadSelection } from "@/download";
import { cn } from "@/lib/utils";
import SmoothButton from "@/smoothui/components/smooth-button";
import { TabsIndicator, TabsList, TabsRoot, TabsTab } from "@/smoothui/components/tabs";
import { ToggleGroupItem, ToggleGroupRoot } from "@/smoothui/components/toggle-group";

type Slot = "closed" | "running";

const pickOne = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export default function App() {
  const [platform, setPlatform] = useState<Platform>(detectPlatform);
  const [corners, setCorners] = useState<Corners>("rounded");
  const [filter, setFilter] = useState<Family | "all">("all");
  const [wallpaper, setWallpaper] = useState<Wallpaper>("light");
  const [closed, setClosed] = useState("nebula-1-idle");
  const [running, setRunning] = useState("nebula-1-running");
  const [activeSlot, setActiveSlot] = useState<Slot>("closed");
  /** A slot the person filled by hand is never overwritten by auto-pairing. */
  const [touched, setTouched] = useState<Record<Slot, boolean>>({ closed: false, running: false });
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const launchRef = useRef<(() => void) | null>(null);
  const reduce = useReducedMotion();

  const isMac = platform === "macos";
  const folder = assetFolder(platform, corners);

  const pick = (id: string) => {
    setDownloaded(false);
    if (!isMac) {
      setClosed(id);
      return;
    }
    const other: Slot = activeSlot === "closed" ? "running" : "closed";
    const partner = partnerOf(id);
    if (activeSlot === "closed") setClosed(id);
    else setRunning(id);
    // Paired designs fill in their partner until the person picks that slot themselves.
    if (partner && !touched[other]) {
      const fitting = other === "running" ? partner.endsWith("-running") : partner.endsWith("-idle");
      if (fitting) (other === "running" ? setRunning : setClosed)(partner);
    }
    setTouched((t) => ({ ...t, [activeSlot]: true }));
    setActiveSlot(other);
  };

  const surprise = () => {
    setDownloaded(false);
    const id = pickOne(ICON_IDS.filter((i) => !i.endsWith("-running")));
    setClosed(id);
    const partner = partnerOf(id);
    setRunning(partner ?? pickOne(ICON_IDS.filter((i) => i !== id && !/-(idle|running)$/.test(i))) ?? id);
    setTouched({ closed: false, running: false });
  };

  const marks = useMemo(() => {
    if (!isMac) return { [closed]: "Selected" } as Record<string, string>;
    if (closed === running) return { [closed]: "Both" } as Record<string, string>;
    return { [closed]: "Closed", [running]: "Running" } as Record<string, string>;
  }, [isMac, closed, running]);

  const onDownload = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadSelection({ platform, corners, closed, running });
      setDownloaded(true);
    } catch (e) {
      setError(`The download didn't start: ${(e as Error).message}. Try again, or get the full pack on Gumroad.`);
    } finally {
      setBusy(false);
    }
  };

  const slotHint = activeSlot === "closed" ? "Now choose the icon for when Obsidian is closed." : "Now choose the icon for when Obsidian is running.";

  return (
    <div className="mx-auto max-w-[1180px] px-5 pb-16 sm:px-8">
      <header className="flex items-center justify-end py-5 text-sm sm:justify-between">
        <a className="hidden font-semibold text-foreground sm:inline" href="./">
          Custom Icons for Obsidian
        </a>
        <nav className="flex items-center gap-1">
          <SmoothButton asChild size="sm" variant="ghost">
            <a href={config.repoUrl} rel="noreferrer" target="_blank">
              GitHub
            </a>
          </SmoothButton>
          <SmoothButton asChild size="sm" variant="ghost">
            <a href={config.gumroadUrl} rel="noreferrer" target="_blank">
              <Heart /> Tip the author
            </a>
          </SmoothButton>
        </nav>
      </header>

      <section className="pt-4 pb-9 sm:pt-8">
        <h1 className="display max-w-[16ch] text-foreground">Custom Icons for Obsidian</h1>
        <p className="mt-5 max-w-[58ch] text-[17px] text-muted-foreground leading-relaxed">
          34 icons in four styles, designed in the style of macOS app icons and adapted for Windows and Linux. Free to
          download. On a Mac you can pick two: one for when Obsidian is closed, and one for while it's running.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="text-[15px] text-foreground">Icons for</span>
          <ToggleGroupRoot
            aria-label="Your system"
            onValueChange={(v) => {
              if (v[0]) {
                setPlatform(v[0] as Platform);
                setIsOpen(false);
                setDownloaded(false);
                setActiveSlot("closed");
              }
            }}
            value={[platform]}
          >
            {(["macos", "windows", "linux"] as Platform[]).map((p) => (
              <ToggleGroupItem className="px-3.5" key={p} value={p}>
                {PLATFORM_LABEL[p]}
              </ToggleGroupItem>
            ))}
          </ToggleGroupRoot>
          {platform === "windows" ? (
            <ToggleGroupRoot
              aria-label="Corner style"
              onValueChange={(v) => v[0] && setCorners(v[0] as Corners)}
              value={[corners]}
            >
              <ToggleGroupItem value="rounded">Rounded corners</ToggleGroupItem>
              <ToggleGroupItem value="squarer">Squarer corners</ToggleGroupItem>
            </ToggleGroupRoot>
          ) : null}
        </div>
      </section>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        {/* Preview and download */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <Stage
            closed={closed}
            corners={corners}
            isOpen={isOpen}
            launchRef={launchRef}
            onOpenChange={setIsOpen}
            platform={platform}
            running={running}
            wallpaper={wallpaper}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <SmoothButton onClick={() => launchRef.current?.()} prefix={isOpen ? <Square /> : <Play />} size="sm" variant="outline">
              {isOpen ? "Quit Obsidian" : "Open Obsidian"}
            </SmoothButton>
            <ToggleGroupRoot
              aria-label="Wallpaper"
              onValueChange={(v) => v[0] && setWallpaper(v[0] as Wallpaper)}
              value={[wallpaper]}
            >
              <ToggleGroupItem aria-label="Light wallpaper" value="light">
                <Sun className="size-4" />
              </ToggleGroupItem>
              <ToggleGroupItem aria-label="Dark wallpaper" value="dark">
                <Moon className="size-4" />
              </ToggleGroupItem>
            </ToggleGroupRoot>
          </div>

          <div className="mt-8 rounded-[20px] bg-card p-5 ring-1 ring-foreground/[0.08] sm:p-6">
            {isMac ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {(["closed", "running"] as Slot[]).map((slot) => {
                    const id = slot === "closed" ? closed : running;
                    const active = activeSlot === slot;
                    return (
                      <button
                        aria-pressed={active}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl p-2.5 text-left outline-none ring-1 transition-[box-shadow,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-brand",
                          active ? "bg-brand/[0.07] ring-2 ring-brand" : "ring-foreground/10 hover:bg-foreground/[0.03]"
                        )}
                        key={slot}
                        onClick={() => setActiveSlot(slot)}
                        type="button"
                      >
                        <img alt="" className="size-14 shrink-0" src={previewSrc(folder, id)} />
                        <span className="min-w-0">
                          <span className="block font-semibold text-[15px] text-foreground">
                            {slot === "closed" ? "When closed" : "When running"}
                          </span>
                          <span className="block truncate text-[13px] text-muted-foreground">{iconName(id)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p aria-live="polite" className="mt-3 text-[14px] text-muted-foreground">
                  {slotHint} Paired icons fill in their partner for you.
                </p>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <img alt="" className="size-14" src={previewSrc(folder, closed)} />
                <span>
                  <span className="block font-semibold text-[15px] text-foreground">Your icon</span>
                  <span className="block text-[13px] text-muted-foreground">{iconName(closed)}</span>
                </span>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <SmoothButton color="accent" loading={busy} onClick={onDownload} prefix={<Download />} size="lg" variant="candy">
                {isMac ? "Download my 2 icons" : "Download my icon"}
              </SmoothButton>
              <span className="text-[13px] text-muted-foreground">
                {isMac ? ".icns and .png" : platform === "windows" ? ".ico" : ".png"}, with setup steps
              </span>
            </div>
            {error ? <p className="mt-3 text-[14px] text-destructive-ink" role="alert">{error}</p> : null}

            <AnimatePresence initial={false}>
              {downloaded ? (
                <motion.div
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={{ height: 0, opacity: reduce ? 1 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.3, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div className="mt-5 flex items-start gap-3 rounded-2xl bg-brand/[0.07] p-4" role="status">
                    <Heart className="mt-0.5 size-5 shrink-0 text-brand-ink" />
                    <div className="text-[14px] text-foreground leading-relaxed">
                      Your icons are downloading. If they make your desktop a little nicer, you can leave a tip on
                      Gumroad. Any amount helps, and nothing is required.
                      <div className="mt-2.5">
                        <SmoothButton asChild color="accent" size="sm" variant="soft">
                          <a href={config.gumroadUrl} rel="noreferrer" target="_blank">
                            Leave a tip
                          </a>
                        </SmoothButton>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <p className="mt-4 text-[14px] text-muted-foreground leading-relaxed">
            Want every icon for every system in one folder?{" "}
            <a className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground" href={config.gumroadUrl} rel="noreferrer" target="_blank">
              Get the full pack on Gumroad
            </a>
            , free or pay what you want.
          </p>
        </div>

        {/* Picker */}
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <TabsRoot onValueChange={(v) => setFilter(v as Family | "all")} value={filter}>
              <TabsList aria-label="Icon style" variant="pill">
                <TabsTab value="all">All</TabsTab>
                {FAMILIES.map((f) => (
                  <TabsTab key={f.id} value={f.id}>
                    {f.label}
                  </TabsTab>
                ))}
                <TabsIndicator />
              </TabsList>
            </TabsRoot>
            <SmoothButton onClick={surprise} prefix={<Shuffle />} size="sm" variant="ghost">
              Surprise me
            </SmoothButton>
          </div>
          <IconGrid filter={filter} folder={folder} marks={marks} onPick={pick} />
        </div>
      </div>

      <section aria-labelledby="setup" className="mt-20 border-foreground/10 border-t pt-12">
        <h2 className="font-semibold text-[28px] text-foreground tracking-[-0.02em]" id="setup">
          Setting them up on {PLATFORM_LABEL[platform]}
        </h2>
        <p className="mt-2 max-w-[60ch] text-[15px] text-muted-foreground">
          These steps also come in the zip. Switch systems at the top of the page to see the others.
        </p>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {SETUP[platform].steps.map((step, i) => (
            <li className="flex gap-4" key={step}>
              <span className="step-num">{i + 1}</span>
              <p className="max-w-[46ch] text-[15px] text-foreground/85 leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-[70ch] text-[14px] text-muted-foreground">{SETUP[platform].note}</p>
      </section>

      <footer className="mt-20 border-foreground/15 border-t pt-6 text-[13px] text-muted-foreground leading-relaxed">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <span>
            Icons by{" "}
            <a className="text-foreground underline decoration-foreground/30 underline-offset-4" href={config.authorUrl} rel="noreferrer" target="_blank">
              {config.authorName}
            </a>
            . Version {VERSION}.
          </span>
          <span>
            Interface built with{" "}
            <a className="underline decoration-foreground/30 underline-offset-4" href="https://smoothui.dev" rel="noreferrer" target="_blank">
              SmoothUI
            </a>
          </span>
        </div>
        <p className="mt-3 max-w-[78ch]">
          The Obsidian name and crystal logo belong to Obsidian and are their trademarks. I didn't design the logo: these
          icons are a fan-made customisation of it, and this project isn't affiliated with or endorsed by Obsidian. The
          icons are free for personal use. Please don't sell them.
        </p>
      </footer>
    </div>
  );
}
