"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type HouseOptions = { quartos: number; banheiros: number; tipo: string; precoMin: number; precoMax: number; piscina: boolean; jogos: boolean; spa: boolean };
export const NO_OPTIONS: HouseOptions = { quartos: 0, banheiros: 0, tipo: "", precoMin: 0, precoMax: 0, piscina: false, jogos: false, spa: false };
export const countOptions = (o: HouseOptions) => [o.quartos, o.banheiros, o.tipo, o.precoMin || o.precoMax, o.piscina, o.jogos, o.spa].filter(Boolean).length;

const PRICES = [500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000, 12000];
const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;
const select = "h-11 w-full min-w-0 cursor-pointer rounded-xl border-0 bg-surface px-3 text-[14px] font-medium text-ink outline-none ring-1 ring-inset ring-transparent focus:ring-2 focus:ring-ink";
const lab = "mb-1.5 block text-[12px] font-semibold text-ink";

/** Painel "Opções" da busca: quartos, banheiros, tipo, preço por noite, número da casa ou rua e comodidades. */
export function HouseOptionsPanel({ value, types, base, dates, onChange, onDone, onHouse, doneLabel = "Pronto" }: { value: HouseOptions; types: string[]; base: string; /** datas e hóspedes, para o link da casa */ dates: () => Record<string, string>; onChange: (v: HouseOptions) => void; onDone: () => void; /** Fecha o painel ao buscar a casa pelo número (padrão: `onDone`). */ onHouse?: () => void; doneLabel?: string }) {
  const router = useRouter();
  const [casa, setCasa] = useState("");
  const set = (p: Partial<HouseOptions>) => onChange({ ...value, ...p });
  const goHouse = () => {
    if (!casa.trim()) return;
    onHouse?.();
    router.push(`${base}/casas?${new URLSearchParams({ ...dates(), casa: casa.trim() })}`);
  };
  const num = (label: string, k: "quartos" | "banheiros", opts: number[]) => (
    <label className="min-w-0">
      <span className={lab}>{label}</span>
      <select className={select} value={value[k] || ""} onChange={(e) => set({ [k]: Number(e.target.value) || 0 })}>
        <option value="">Qualquer</option>
        {[...new Set([...opts, ...(value[k] ? [value[k]] : [])])].sort((a, b) => a - b).map((n) => (
          <option key={n} value={n}>
            {n} ou mais
          </option>
        ))}
      </select>
    </label>
  );
  const price = (label: string, k: "precoMin" | "precoMax") => (
    <select aria-label={label} className={select} value={value[k] || ""} onChange={(e) => set({ [k]: Number(e.target.value) || 0 })}>
      <option value="">{k === "precoMin" ? "Mínimo" : "Máximo"}</option>
      {[...new Set([...PRICES, ...(value[k] ? [value[k]] : [])])]
        .sort((a, b) => a - b)
        .filter((v) => (k === "precoMin" ? !value.precoMax || v < value.precoMax : v > value.precoMin))
        .map((v) => (
          <option key={v} value={v}>
            {brl(v)}
          </option>
        ))}
    </select>
  );
  return (
    <div className="space-y-4 sm:w-[340px]">
      <div className="grid grid-cols-2 gap-3">
        {num("Quartos", "quartos", [1, 2, 3, 4, 5, 6, 7, 8, 10, 12])}
        {num("Banheiros", "banheiros", [1, 2, 3, 4, 5, 6, 8, 10])}
      </div>
      <label className="block">
        <span className={lab}>Tipo de imóvel</span>
        <select className={select} value={value.tipo} onChange={(e) => set({ tipo: e.target.value })}>
          <option value="">Qualquer</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <div>
        <span className={lab}>Preço por noite</span>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {price("Preço mínimo por noite", "precoMin")}
          <span className="text-muted" aria-hidden>
            a
          </span>
          {price("Preço máximo por noite", "precoMax")}
        </div>
      </div>
      <div>
        <label className={lab} htmlFor="busca-casa">
          Número da casa ou nome da rua
        </label>
        <div className="flex gap-2">
          <input
            id="busca-casa"
            value={casa}
            maxLength={60}
            onChange={(e) => setCasa(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              goHouse();
            }}
            placeholder="Ex.: 6091 ou Coral"
            className={`${select} cursor-text placeholder:font-normal placeholder:text-muted`}
          />
          <button type="button" onClick={goHouse} disabled={!casa.trim()} className="h-11 shrink-0 rounded-xl bg-accent px-5 text-[14px] font-semibold text-accent-fg transition hover:brightness-110 disabled:opacity-40">
            Ir
          </button>
        </div>
      </div>
      <div className="divide-y divide-line border-t border-line">
        {(
          [
            ["jogos", "Sala de jogos"],
            ["piscina", "Piscina privativa"],
            ["spa", "Spa"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="flex cursor-pointer items-center justify-between py-3 text-[14px] text-ink">
            {l}
            <input type="checkbox" checked={value[k]} onChange={(e) => set({ [k]: e.target.checked })} className="h-5 w-5 accent-[var(--color-accent)]" />
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => onChange(NO_OPTIONS)} className="text-[13px] font-medium text-muted underline underline-offset-2 hover:text-ink">
          Limpar
        </button>
        <button type="button" onClick={onDone} className="h-10 rounded-full bg-ink px-6 text-[13px] font-semibold text-white transition hover:bg-ink-2">
          {doneLabel}
        </button>
      </div>
    </div>
  );
}
