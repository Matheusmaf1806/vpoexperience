"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Car, Check, Flame, Plane, Plus, ShoppingBasket, Sparkles, Smartphone, Ticket, Utensils, Waves } from "lucide-react";
import { EXTRAS, type ExtraKey } from "@/lib/extras";

const ICON: Record<ExtraKey, ReactNode> = {
  piscina: <Waves />,
  churrasqueira: <Flame />,
  mercado: <ShoppingBasket />,
  limpeza: <Sparkles />,
  ingressos: <Ticket />,
  transfer: <Plane />,
  carro: <Car />,
  chip: <Smartphone />,
  experiencias: <Utensils />,
};

/** Prateleira de serviços extras: o cliente marca, a VPO confirma o valor depois. Nada entra no total. */
export function ExtrasShelf({ initial, action, pool = true, compact = false }: { initial: string[]; action: (key: string, on: boolean) => Promise<{ ok: boolean }>; /** Casa com piscina privativa. */ pool?: boolean; compact?: boolean }) {
  const [set, setSet] = useState(() => new Set(initial));
  const [failed, setFailed] = useState(false);
  const [, start] = useTransition();
  const apply = (k: string, on: boolean) =>
    setSet((s) => {
      const n = new Set(s);
      if (on) n.add(k);
      else n.delete(k);
      return n;
    });
  const toggle = (k: string) => {
    const on = !set.has(k);
    apply(k, on);
    setFailed(false);
    start(async () => {
      const r = await action(k, on).catch(() => ({ ok: false }));
      if (!r.ok) {
        apply(k, !on);
        setFailed(true);
      }
    });
  };
  const group = (g: "casa" | "viagem", title: string) => (
    <div>
      <p className="text-[13px] font-medium text-muted">{title}</p>
      <ul className={`mt-3 grid gap-2.5 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
        {EXTRAS.filter((e) => e.group === g && (pool || e.key !== "piscina")).map((e) => {
          const on = set.has(e.key);
          return (
            <li key={e.key}>
              <button type="button" onClick={() => toggle(e.key)} aria-pressed={on} className={`flex h-full w-full items-start gap-3 rounded-[1.25rem] p-4 text-left transition duration-300 ${on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-inset ring-black/[0.07] hover:ring-black/25"}`}>
                <span className={`mt-0.5 [&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-[1.6] ${on ? "text-accent" : "text-accent-ink"}`}>{ICON[e.key]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium leading-snug">{e.label}</span>
                  <span className={`mt-1 block text-[13px] leading-snug ${on ? "text-white/60" : "text-muted"}`}>{e.text}</span>
                </span>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${on ? "bg-accent text-white" : "bg-[#f6f4f1] text-ink"}`} aria-hidden>
                  {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return (
    <div className="space-y-6">
      {group("casa", "Para a casa")}
      {group("viagem", "Para a viagem")}
      <p className="text-[13px] leading-relaxed text-muted" aria-live="polite">
        {failed ? "Não conseguimos salvar agora. Tente de novo." : set.size > 0 ? `${set.size} ${set.size > 1 ? "serviços marcados" : "serviço marcado"}. A VPO confirma disponibilidade e valor com você. Nada é cobrado junto com a reserva da casa.` : "Marque o que interessa: a VPO confirma disponibilidade e valor com você, sem cobrar nada agora."}
      </p>
    </div>
  );
}
