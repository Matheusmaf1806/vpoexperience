"use client";

/**
 * Filtros da lista de casas, fixos abaixo do topo. Cada mudança troca a URL sem recarregar
 * (a lista vem do servidor); enquanto isso a digital da VPO pulsa ao lado da contagem.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { LayoutGrid, Map as MapIcon, Waves, X } from "lucide-react";
import { VpoPrint } from "@/components/brand";
import { filtersQuery, type HouseFilters as Filters } from "../_lib/houses";
import { OptionList, PillMenu, type Opt } from "./option-menu";
import { countOptions, HouseOptionsPanel, type HouseOptions } from "./house-options";

const CLEAR: Partial<Filters> = { condominio: "", quartos: 0, banheiros: 0, hospedes: 0, piscina: false, jogos: false, spa: false, precoMin: 0, precoMax: 0, tipo: "", regiao: "", casa: "" };

export function HouseFilters({
  base,
  store,
  keep,
  state,
  communities,
  types,
  regions,
  allTypes,
  total,
  note,
}: {
  base: string;
  /** Início da loja (a busca por número da casa vai sempre para a lista completa). */
  store: string;
  /** Parâmetros que ficam (datas, hóspedes). */
  keep: Record<string, string>;
  state: Filters;
  communities: Opt[];
  types: Opt[];
  regions: Opt[];
  allTypes: string[];
  total: number;
  note?: ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const go = (patch: Partial<Filters>) => {
    const q = new URLSearchParams({ ...keep, ...filtersQuery({ ...state, ...patch, pagina: 1 }) }).toString();
    start(() => router.push(`${base}${q ? `?${q}` : ""}`, { scroll: false }));
  };

  const active = Object.keys(CLEAR).some((k) => state[k as keyof Filters]);
  const pill = (on: boolean) =>
    `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition duration-300 ${on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-inset ring-black/[0.08] hover:ring-black/25"}`;
  const menu = (label: string, key: "condominio" | "tipo" | "regiao", options: Opt[], empty: string) => (
    <PillMenu label={state[key] || label} title={label} on={!!state[key]}>
      {(close) => (
        <OptionList
          options={options}
          value={state[key]}
          empty={empty}
          onPick={(v) => {
            close();
            go({ [key]: v });
          }}
        />
      )}
    </PillMenu>
  );
  const orders: Opt[] = [
    { value: "preco", label: "Menor preço" },
    { value: "preco-desc", label: "Maior preço" },
    { value: "quartos", label: "Mais quartos" },
  ];
  // tipo, quartos e piscina já têm botão próprio na barra: aqui conta só o resto
  const more = [state.banheiros, state.precoMin || state.precoMax, state.jogos, state.spa].filter(Boolean).length;

  return (
    <div className="sticky top-[var(--store-top,76px)] z-30 -mx-5 border-b border-black/[0.05] bg-[#f6f4f1]/85 px-5 py-3 backdrop-blur-xl sm:-mx-10 sm:px-10">
      <div className="flex items-center gap-3">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,#000_92%,transparent)]">
          {state.casa && (
            <button type="button" onClick={() => go({ casa: "" })} className={pill(true)} aria-label={`Tirar a busca por ${state.casa}`}>
              “{state.casa}” <X className="h-3.5 w-3.5" />
            </button>
          )}
          {menu("Condomínio", "condominio", communities, "Todos os condomínios")}

          <div className="flex shrink-0 items-center rounded-full bg-white p-1 ring-1 ring-inset ring-black/[0.08]">
            {[...new Set([0, 3, 4, 5, 6, 8, 10, state.quartos])].sort((a, b) => a - b).map((q) => (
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

          <PillMenu label={more ? `Mais filtros (${more})` : "Mais filtros"} title="Filtros" on={more > 0}>
            {(close) => (
              <Draft
                state={state}
                types={allTypes}
                base={store}
                keep={keep}
                onApply={(o) => {
                  close();
                  go(o);
                }}
              />
            )}
          </PillMenu>

          {(types.length > 1 || state.tipo) && menu("Tipo", "tipo", types, "Todos os tipos")}
          {(regions.length > 1 || state.regiao) && menu("Região", "regiao", regions, "Todas as regiões")}

          <PillMenu label={orders.find((o) => o.value === state.ordem)?.label ?? "Recomendadas"} title="Ordenar" on={state.ordem !== "relevancia"}>
            {(close) => (
              <OptionList
                options={orders}
                value={state.ordem === "relevancia" ? "" : state.ordem}
                empty="Recomendadas"
                onPick={(v) => {
                  close();
                  go({ ordem: (v || "relevancia") as Filters["ordem"] });
                }}
              />
            )}
          </PillMenu>

          {active && (
            <button type="button" onClick={() => go(CLEAR)} className="inline-flex h-10 shrink-0 items-center gap-1 px-2 pr-8 text-[13px] font-medium text-muted transition hover:text-ink">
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

/** Painel completo de opções: a lista só muda quando a pessoa termina de escolher. */
function Draft({ state, types, base, keep, onApply }: { state: HouseOptions; types: string[]; base: string; keep: Record<string, string>; onApply: (o: HouseOptions) => void }) {
  const [o, setO] = useState<HouseOptions>({ quartos: state.quartos, banheiros: state.banheiros, tipo: state.tipo, precoMin: state.precoMin, precoMax: state.precoMax, piscina: state.piscina, jogos: state.jogos, spa: state.spa });
  const n = countOptions(o);
  return <HouseOptionsPanel value={o} types={types} base={base} dates={() => keep} onChange={setO} onDone={() => onApply(o)} doneLabel={n ? `Aplicar (${n})` : "Aplicar"} />;
}
