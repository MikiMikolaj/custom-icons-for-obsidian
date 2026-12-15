import { cn } from "@/lib/utils";
import { FAMILIES, type Family, ICON_IDS, familyOf, iconName, previewSrc } from "@/data";

interface IconGridProps {
  folder: string;
  filter: Family | "all";
  /** Badge text per selected icon id, e.g. { "color-1-idle": "Closed" } */
  marks: Record<string, string>;
  onPick: (id: string) => void;
}

const Tile = ({ id, folder, mark, onPick }: { id: string; folder: string; mark?: string; onPick: (id: string) => void }) => (
  <li>
    <button
      aria-label={`${iconName(id)}${mark ? ` (selected: ${mark.toLowerCase()})` : ""}`}
      aria-pressed={Boolean(mark)}
      className={cn(
        "group relative flex w-full flex-col items-center rounded-2xl p-1.5 pb-2.5 outline-none transition-[background-color,transform] duration-150 ease-out",
        "hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-brand active:scale-[0.96] motion-reduce:active:scale-100",
        mark && "bg-brand/[0.09] hover:bg-brand/[0.12]"
      )}
      onClick={() => onPick(id)}
      title={iconName(id)}
      type="button"
    >
      <img alt="" className="aspect-square w-full select-none" draggable={false} loading="lazy" src={previewSrc(folder, id)} />
      {mark ? (
        <span className="-translate-x-1/2 absolute bottom-0 left-1/2 h-5 rounded-full bg-brand px-2 font-medium text-[11px] text-on-brand leading-5 shadow-sm">
          {mark}
        </span>
      ) : null}
    </button>
  </li>
);

export default function IconGrid({ folder, filter, marks, onPick }: IconGridProps) {
  const groups = FAMILIES.filter((f) => filter === "all" || f.id === filter);
  return (
    <div className="space-y-8">
      {groups.map((fam) => (
        <section aria-label={`${fam.label} icons`} key={fam.id}>
          {filter === "all" ? (
            <h3 className="mb-1 font-semibold text-[15px] text-foreground">
              {fam.label} <span className="font-normal text-muted-foreground">{fam.blurb}</span>
            </h3>
          ) : (
            <p className="mb-1 text-[15px] text-muted-foreground">{fam.blurb}</p>
          )}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-1">
            {ICON_IDS.filter((id) => familyOf(id) === fam.id).map((id) => (
              <Tile folder={folder} id={id} key={id} mark={marks[id]} onPick={onPick} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
