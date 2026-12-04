/** Marcador de parque/ponto no mapa: ícone genérico (castelo, globo, onda…) no círculo branco e o nome embaixo. */
import { Castle, Clapperboard, Fish, FerrisWheel, Globe, Orbit, Plane, ShoppingBag, TreePalm, Blocks, Tag } from "lucide-react";
import type { LandmarkGroup, LandmarkIcon } from "@/lib/landmarks";

const COLOR: Record<LandmarkGroup, string> = {
  disney: "#3157D5",
  universal: "#0B0B0C",
  seaworld: "#0E7C86",
  other: "#6C6C72",
};

/** Esfera geodésica (EPCOT): círculo com a malha de triângulos. */
function Sphere({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="11" r="7.5" />
      <path d="M6 7.5h12M4.6 12.5h14.8M7.5 17h9M12 3.5 8 11l4 7.5 4-7.5-4-7.5M8 11h8" />
      <path d="M9 21h6M12 18.5V21" />
    </svg>
  );
}

const ICON: Record<LandmarkIcon, (p: { className?: string }) => React.ReactNode> = {
  castle: (p) => <Castle {...p} strokeWidth={1.7} />,
  sphere: Sphere,
  clapper: (p) => <Clapperboard {...p} strokeWidth={1.7} />,
  tree: (p) => <TreePalm {...p} strokeWidth={1.7} />,
  shopping: (p) => <ShoppingBag {...p} strokeWidth={1.7} />,
  globe: (p) => <Globe {...p} strokeWidth={1.7} />,
  orbit: (p) => <Orbit {...p} strokeWidth={1.7} />,
  fish: (p) => <Fish {...p} strokeWidth={1.7} />,
  wheel: (p) => <FerrisWheel {...p} strokeWidth={1.7} />,
  blocks: (p) => <Blocks {...p} strokeWidth={1.7} />,
  plane: (p) => <Plane {...p} strokeWidth={1.7} />,
  outlet: (p) => <Tag {...p} strokeWidth={1.7} />,
};

export function LandmarkMarker({ icon, group, label, showLabel }: { icon: LandmarkIcon; group: LandmarkGroup; label: string; showLabel: boolean }) {
  const I = ICON[icon];
  const color = COLOR[group];
  return (
    <span className="group/lm flex flex-col items-center" title={label}>
      <span className="relative grid h-10 w-10 place-items-center rounded-full bg-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)] ring-2 transition duration-300 group-hover/lm:scale-110" style={{ color, ["--tw-ring-color" as string]: color }}>
        <I className="h-5 w-5" />
        <span aria-hidden className="absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-white" style={{ boxShadow: `1px 1px 0 1px ${color}` }} />
      </span>
      <span
        className={`mt-2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-md transition duration-300 ${showLabel ? "opacity-100" : "pointer-events-none opacity-0 group-hover/lm:opacity-100"}`}
        style={{ backgroundColor: color }}
      >
        {label}
      </span>
    </span>
  );
}
