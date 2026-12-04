"use client";

/**
 * Filtros da lista de casas, fixos abaixo do topo. Cada mudança troca a URL sem recarregar
 * (a lista vem do servidor); enquanto isso a digital da VPO pulsa ao lado da contagem.
 */
import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { ChevronDown, LayoutGrid, Map as MapIcon, Waves, X } from "lucide-react";
import { VpoPrint } from "@/components/brand";

type Opt = { value: string; label: string; count?: number };

export type FilterState = { condominio: string; quartos: number; piscina: boolean; tipo: string; regiao: string; ordem: string; view: "grade" | "mapa" };

export function HouseFilters({
  base,
  keep,
  state,
  communities,
  types,
  regions,
  total,
  note,
}: {
  base: string;
  /** Parâmetros que ficam (datas, hóspedes). */
  keep: Record<string, string>;
  state: FilterState;
  communities: Opt[];
  types: Opt[];
  regions: Opt[];
  total: number;
  note?: ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const go = (patch: Partial<FilterState>) => {
    const f = { ...state, ...patch };
    const q = new URLSearchParams(keep);
    if (f.condominio) q.set("condominio", f.condominio);
    if (f.quartos) q.set("quartos_min", String(f.quartos));
    if (f.piscina) q.set("piscina", "1");
    if (f.tipo) q.set("tipo", f.tipo);
    if (f.regiao) q.set("regiao", f.regiao);
    if (f.ordem && f.ordem !== "relevancia") q.set("ordem", f.ordem);
    if (f.view === "mapa") q.set("view", "mapa");
    const qs = q.toString();
    start(() => router.push(`${base}${qs ? `?${qs}` : ""}`, { scroll: false }));
  };

  const active = !!(state.condominio || state.quartos || state.piscina || state.tipo || state.regiao);
  const pill = (on: boolean) =>
    `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition duration-300 ${on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-inset ring-black/[0.08] hover:ring-black/25"}`;

  return (
    <div className="sticky top-[var(--store-top,76px)] z-30 -mx-5 border-b border-black/[0.05] bg-[#f6f4f1]/85 px-5 py-3 backdrop-blur-xl sm:-mx-10 sm:px-10">
      <div className="flex items-center gap-3">
      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,#000_92%,transparent)]">

        <Select label="Condomínio" value={state.condominio} options={communities} onChange={(v) => go({ condominio: v })} wide />

        <div className="flex shrink-0 items-center rounded-full bg-white p-1 ring-1 ring-inset ring-black/[0.08]">
          {[0, 3, 4, 5, 6, 8, 10].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => go({ quartos: q })}
              className={`h-8 rounded-full px-3 text-[13px] font-medium transition duration-300 ${state.quartos === q ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
              aria-pressed={state.quartos === q}
            >
              {q ? `${q}+` : "Quartos"}
            </button>
          ))}
        </div>

        <button type="button" onClick={() => go({ piscina: !state.piscina })} className={pill(state.piscina)} aria-pressed={state.piscina}>
          <Waves className="h-4 w-4" /> Piscina privativa
        </button>

        {types.length > 1 && <Select label="Tipo" value={state.tipo} options={types} onChange={(v) => go({ tipo: v })} />}
        {regions.length > 1 && <Select label="Região" value={state.regiao} options={regions} onChange={(v) => go({ regiao: v })} />}

        <Select
          label="Ordenar"
          value={state.ordem === "relevancia" ? "" : state.ordem}
          options={[
            { value: "preco", label: "Menor preço" },
            { value: "preco-desc", label: "Maior preço" },
            { value: "quartos", label: "Mais quartos" },
          ]}
          onChange={(v) => go({ ordem: v || "relevancia" })}
          emptyLabel="Recomendadas"
        />

        {active && (
          <button type="button" onClick={() => go({ condominio: "", quartos: 0, piscina: false, tipo: "", regiao: "" })} className="inline-flex h-10 shrink-0 items-center gap-1 px-2 text-[13px] font-medium text-muted transition hover:text-ink">
            <X className="h-3.5 w-3.5" /> Limpar
          </button>
        )}

      </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden items-center gap-2 text-[13px] text-muted tabular lg:inline-flex">
            {pending && <VpoPrint animate="pulse" className="h-5 w-auto" />}
            {total} {total === 1 ? "casa" : "casas"}
          </span>
          <div className="flex rounded-full bg-white p-1 ring-1 ring-inset ring-black/[0.08]">
            <button type="button" onClick={() => go({ view: "grade" })} className={`grid h-8 w-10 place-items-center rounded-full transition ${state.view === "grade" ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`} aria-label="Ver em grade" aria-pressed={state.view === "grade"}>
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => go({ view: "mapa" })} className={`grid h-8 w-10 place-items-center rounded-full transition ${state.view === "mapa" ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`} aria-label="Ver no mapa" aria-pressed={state.view === "mapa"}>
              <MapIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      {note && <div className="mt-2 text-[12px] text-muted">{note}</div>}
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent transition-transform duration-700 ${pending ? "scale-x-100" : "scale-x-0"}`} />
    </div>
  );
}

function Select({ label, value, options, onChange, wide, emptyLabel }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void; wide?: boolean; emptyLabel?: string }) {
  const on = !!value;
  return (
    <label className={`relative inline-flex h-10 shrink-0 items-center rounded-full transition duration-300 ${on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-inset ring-black/[0.08] hover:ring-black/25"}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-10 cursor-pointer appearance-none rounded-full bg-transparent pl-4 pr-9 text-[13px] font-medium outline-none [&_option]:text-ink ${wide ? "max-w-[220px]" : "max-w-[170px]"}`}
      >
        <option value="">{emptyLabel ?? label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
            {o.count !== undefined ? ` (${o.count})` : ""}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 opacity-60" />
    </label>
  );
}
