"use client";

/**
 * Calendário da casa com a disponibilidade real (noite a noite) da administradora. O cliente toca
 * na entrada e na saída; respeita a estadia mínima e não deixa atravessar noite ocupada. Ao fechar o
 * período, a página recarrega com o preço total das novas datas.
 */
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { VpoPrint } from "@/components/brand";

type Day = { date: string; available: boolean; minStay: number | null };

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const addDays = (s: string, n: number) => {
  const t = new Date(`${s}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const nightsBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const br = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" }).replace(".", "");

export function HouseCalendar({ days, checkin, checkout, href, keep, minNights = 1 }: { days: Day[]; checkin?: string; checkout?: string; href: string; keep: Record<string, string>; minNights?: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  const [a, setA] = useState<string | null>(checkin ?? null);
  const [b, setB] = useState<string | null>(checkout ?? null);
  const [hover, setHover] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const startMonth = useMemo(() => {
    const s = checkin && checkin >= (first ?? "") ? checkin : (days.find((d) => d.available)?.date ?? first);
    const t = new Date(`${s ?? new Date().toISOString().slice(0, 10)}T12:00:00Z`);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() };
  }, [checkin, days, first]);
  const [view, setView] = useState(startMonth);

  if (!days.length) return null;

  const free = (d: string) => byDate.get(d)?.available === true;
  /** Noites [s, e) todas livres? */
  const clear = (s: string, e: string) => {
    for (let d = s; d < e; d = addDays(d, 1)) if (!free(d)) return false;
    return true;
  };
  const minAt = (s: string) => Math.max(minNights, byDate.get(s)?.minStay ?? 1);

  const pick = (d: string) => {
    setMsg(null);
    if (!a || (a && b) || d <= a) {
      if (!free(d)) return setMsg("Esta noite já está ocupada.");
      setA(d);
      setB(null);
      return;
    }
    const n = nightsBetween(a, d);
    if (!clear(a, d)) return setMsg("Há noites ocupadas no meio desse período.");
    if (n < minAt(a)) return setMsg(`A partir desta data, a estadia mínima é de ${minAt(a)} noites.`);
    setB(d);
    const q = new URLSearchParams({ ...keep, checkin: a, checkout: d });
    start(() => router.push(`${href}?${q.toString()}#reservar`, { scroll: false }));
  };

  const months = [view, { y: view.m === 11 ? view.y + 1 : view.y, m: (view.m + 1) % 12 }];
  const canPrev = first ? iso(view.y, view.m, 1) > first.slice(0, 8) + "01" : false;
  const canNext = last ? iso(months[1].y, months[1].m, 1) < last.slice(0, 8) + "01" : false;
  const shift = (k: number) => setView((v) => ({ y: v.y + Math.floor((v.m + k) / 12), m: (((v.m + k) % 12) + 12) % 12 }));
  const end = b ?? (a && hover && hover > a ? hover : null);

  return (
    <div className="relative">
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-[15px] text-ink">
          {a && b ? (
            <>
              <strong className="font-medium">{br(a)}</strong> a <strong className="font-medium">{br(b)}</strong> · {nightsBetween(a, b)} noites
            </>
          ) : a ? (
            <>Entrada em <strong className="font-medium">{br(a)}</strong>. Agora escolha a saída.</>
          ) : (
            "Toque na data de entrada."
          )}
        </p>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => shift(-1)} disabled={!canPrev} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-inset ring-black/10 transition hover:ring-black/30 disabled:opacity-30" aria-label="Mês anterior">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => shift(1)} disabled={!canNext} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-inset ring-black/10 transition hover:ring-black/30 disabled:opacity-30" aria-label="Próximo mês">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className={`grid gap-8 transition-opacity duration-300 sm:grid-cols-2 ${pending ? "opacity-50" : ""}`}>
        {months.map(({ y, m }, mi) => {
          const firstDow = new Date(Date.UTC(y, m, 1)).getUTCDay();
          const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          return (
            <div key={`${y}-${m}`} className={mi === 1 ? "max-sm:hidden" : ""}>
              <p className="mb-3 text-[15px] font-medium capitalize text-ink">
                {MONTHS[m]} <span className="text-muted">{y}</span>
              </p>
              <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted">
                {WEEK.map((w, i) => (
                  <span key={i} className="pb-2">
                    {w}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-1">
                {Array.from({ length: firstDow }, (_, i) => (
                  <span key={`e${i}`} />
                ))}
                {Array.from({ length: count }, (_, i) => {
                  const d = iso(y, m, i + 1);
                  const known = byDate.has(d);
                  const ok = free(d);
                  // a saída pode cair numa noite ocupada (a casa fica livre até a manhã)
                  const asCheckout = !!a && !b && d > a && clear(a, d);
                  const inRange = a && end && d > a && d < end;
                  const edge = d === a || d === b;
                  const clickable = known && (ok || asCheckout);
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={!clickable}
                      onClick={() => pick(d)}
                      onMouseEnter={() => setHover(d)}
                      className={`relative mx-auto grid aspect-square w-full max-w-11 place-items-center text-[14px] tabular transition duration-200 ${
                        edge
                          ? "z-10 rounded-full bg-ink font-medium text-white"
                          : inRange
                            ? "bg-accent/12 text-ink"
                            : clickable
                              ? "rounded-full text-ink hover:bg-black/[0.06]"
                              : "text-ink/25 line-through decoration-ink/20"
                      }`}
                      aria-label={`${br(d)}${ok ? "" : " (ocupado)"}`}
                      aria-pressed={edge}
                    >
                      {i + 1}
                      {d === a && <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-accent" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full ring-1 ring-black/15" /> Livre
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="text-ink/25 line-through">12</span> Ocupado
        </span>
        {minNights > 1 && <span>Estadia mínima: {minNights} noites</span>}
        {(a || b) && (
          <button
            type="button"
            onClick={() => {
              setA(null);
              setB(null);
              setMsg(null);
            }}
            className="vpo-link ml-auto text-ink"
          >
            Limpar datas
          </button>
        )}
      </div>
      {msg && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900">{msg}</p>}
      {pending && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-[14px] shadow-xl">
            <VpoPrint animate="pulse" className="h-6 w-auto" /> Calculando o preço…
          </span>
        </div>
      )}
    </div>
  );
}
