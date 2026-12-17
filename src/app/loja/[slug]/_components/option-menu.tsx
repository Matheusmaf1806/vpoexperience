"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover } from "@/components/date-picker";

export type Opt = { value: string; label: string; count?: number };

/** Lista de opções compacta: nomes longos quebram a linha sem desalinhar a contagem. */
export function OptionList({ options, value, empty, onPick }: { options: Opt[]; value: string; empty: string; onPick: (v: string) => void }) {
  return (
    <ul role="listbox" className="max-h-[min(52vh,400px)] overflow-y-auto overscroll-contain sm:w-[290px]">
      {[{ value: "", label: empty } as Opt, ...options].map((o) => {
        const on = o.value === value;
        return (
          <li key={o.value || "todos"} role="option" aria-selected={on}>
            <button type="button" onClick={() => onPick(o.value)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] leading-[1.25] transition max-sm:py-3 ${on ? "bg-surface font-semibold text-ink" : "text-ink/80 hover:bg-surface"}`}>
              <span className="min-w-0 flex-1 text-balance">{o.label}</span>
              {o.count !== undefined && <span className="shrink-0 text-[12px] font-normal text-muted tabular">{o.count}</span>}
              {on && <Check className="h-3.5 w-3.5 shrink-0 text-accent-ink" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Botão em pílula que abre um painel (fora da barra, que corta o que transborda). */
export function PillMenu({ label, title, on, children }: { label: string; title: string; on: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <button
        type="button"
        ref={setAnchor}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full pl-4 pr-3 text-[13px] font-medium transition duration-300 ${on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-inset ring-black/[0.08] hover:ring-black/25"}`}
      >
        <span className="max-w-[190px] truncate">{label}</span>
        <ChevronDown className={`h-4 w-4 opacity-60 transition ${open ? "rotate-180" : ""}`} />
      </button>
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} label={title}>
        {children(() => setOpen(false))}
      </Popover>
    </>
  );
}
