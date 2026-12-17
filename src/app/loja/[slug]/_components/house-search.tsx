"use client";

/**
 * Barra de busca de casas (home, lista e Luxury): localização, condomínio, datas, hóspedes e opções.
 * É um formulário GET: tudo vai para a URL e volta preenchido na página de resultados.
 */
import { useRef, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { DateRange, Popover } from "@/components/date-picker";
import { PaxStepper } from "./pax-stepper";
import { OptionList } from "./option-menu";
import { countOptions, HouseOptionsPanel, type HouseOptions } from "./house-options";

const cell = "relative block w-full rounded-[1.25rem] px-5 py-3 text-left transition hover:bg-surface max-lg:bg-surface/70 max-sm:px-4 max-sm:py-2.5";
const line = "lg:after:absolute lg:after:inset-y-3 lg:after:right-0 lg:after:w-px lg:after:bg-line";

function Cell({ label, value, title, className = "", children }: { label: string; value: string; title: string; className?: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <div className={className}>
      <button type="button" ref={setAnchor} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open} className={`${cell} ${line} ${open ? "bg-surface" : ""}`}>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</span>
        <span className="mt-0.5 block truncate text-[15px] font-semibold text-ink">{value}</span>
      </button>
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} label={title}>
        {children(() => setOpen(false))}
      </Popover>
    </div>
  );
}

export type HouseSearchValue = { checkin?: string; checkout?: string; adultos: number; criancas: number; regiao: string; condominio: string } & HouseOptions;

export function HouseSearch({
  action,
  base,
  value,
  minDate,
  communities,
  types,
  keep = {},
}: {
  action: string;
  base: string;
  value: HouseSearchValue;
  minDate: string;
  communities: { name: string; place: string }[];
  types: string[];
  /** Ordem e visualização da lista. */
  keep?: Record<string, string>;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [regiao, setRegiao] = useState(value.regiao);
  const [condominio, setCondominio] = useState(value.condominio);
  const [pax, setPax] = useState({ adultos: value.adultos, criancas: value.criancas });
  const [opts, setOpts] = useState<HouseOptions>({ quartos: value.quartos, banheiros: value.banheiros, tipo: value.tipo, precoMin: value.precoMin, precoMax: value.precoMax, piscina: value.piscina, jogos: value.jogos, spa: value.spa });
  const places = [...new Set(communities.map((c) => c.place).filter(Boolean))];
  const guests = pax.adultos + pax.criancas;
  const n = countOptions(opts);

  const hidden: Record<string, string | number | false> = {
    ...keep,
    regiao,
    condominio,
    adultos: pax.adultos,
    criancas: pax.criancas,
    quartos_min: opts.quartos,
    banheiros_min: opts.banheiros,
    tipo: opts.tipo,
    preco_min: opts.precoMin,
    preco_max: opts.precoMax,
    piscina: opts.piscina && "1",
    jogos: opts.jogos && "1",
    spa: opts.spa && "1",
  };
  const dates = () => {
    const fd = form.current ? new FormData(form.current) : new FormData();
    const out: Record<string, string> = { adultos: String(pax.adultos), criancas: String(pax.criancas) };
    for (const k of ["checkin", "checkout"]) if (fd.get(k)) out[k] = String(fd.get(k));
    return out;
  };

  return (
    <form
      ref={form}
      action={action}
      // datas em branco não vão para a URL
      onSubmit={(e) => e.currentTarget.querySelectorAll<HTMLInputElement>('input[type="hidden"]').forEach((i) => (i.disabled = !i.value))}
      className="grid grid-cols-2 gap-1.5 rounded-[1.75rem] bg-white p-2 text-ink shadow-[0_30px_80px_-40px_rgba(10,10,11,0.45)] ring-1 ring-inset ring-black/[0.06] lg:grid-cols-[1fr_1.15fr_1.05fr_1.05fr_0.95fr_0.9fr_auto] lg:items-center lg:gap-0.5"
    >
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={String(v)} /> : null))}
      <Cell label="Localização" title="Localização" value={regiao || "Qualquer lugar"}>
        {(close) => (
          <OptionList
            empty="Qualquer lugar"
            value={regiao}
            options={places.map((p) => ({ value: p, label: p }))}
            onPick={(v) => {
              setRegiao(v);
              if (v && condominio && communities.find((c) => c.name === condominio)?.place !== v) setCondominio("");
              close();
            }}
          />
        )}
      </Cell>
      <Cell label="Condomínio" title="Condomínio" value={condominio || "Todos"}>
        {(close) => (
          <OptionList
            empty="Todos"
            value={condominio}
            options={communities.filter((c) => !regiao || c.place === regiao).map((c) => ({ value: c.name, label: c.name }))}
            onPick={(v) => {
              setCondominio(v);
              close();
            }}
          />
        )}
      </Cell>
      <DateRange names={["checkin", "checkout"]} labels={["Check-in", "Check-out"]} defaultValues={[value.checkin, value.checkout]} min={minDate} variant="bar" cellClassName={[line, line]} />
      <Cell label="Hóspedes" title="Hóspedes" value={`${guests} pessoa${guests > 1 ? "s" : ""}`}>
        {(close) => (
          <div className="sm:w-[280px]">
            <PaxStepper name="_a" label="Adultos" min={1} max={30} defaultValue={pax.adultos} onChange={(v) => setPax((p) => ({ ...p, adultos: v }))} />
            <PaxStepper name="_c" label="Crianças" min={0} max={8} defaultValue={pax.criancas} onChange={(v) => setPax((p) => ({ ...p, criancas: v }))} />
            <button type="button" onClick={close} className="mt-3 h-10 w-full rounded-full bg-ink text-[13px] font-semibold text-white">
              Pronto
            </button>
          </div>
        )}
      </Cell>
      <Cell label="Opções" title="Opções" value={n ? `${n} ${n > 1 ? "filtros" : "filtro"}` : "Qualquer"}>
        {(close) => <HouseOptionsPanel value={opts} types={types} base={base} dates={dates} onChange={setOpts} onDone={close} onHouse={close} />}
      </Cell>
      <button type="submit" className="col-span-2 inline-flex h-14 items-center justify-center gap-2 rounded-[1.25rem] bg-ink px-7 text-[15px] font-semibold text-white transition hover:bg-ink-2 lg:col-span-1 lg:rounded-full">
        <Search className="h-4 w-4" /> Buscar
      </button>
    </form>
  );
}
