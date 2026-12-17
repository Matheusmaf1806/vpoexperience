"use client";

/**
 * O passeio pela casa Luxury: a tela fica parada e, conforme a pessoa rola, cada ambiente sobe como
 * uma cortina sobre o anterior (e desce, na volta). Tocar no nome do ambiente leva até ele; "Ver as
 * fotos" abre a galeria naquele ambiente.
 */
import { useEffect, useRef, useState } from "react";
import { Photo } from "./photo";

export type LuxRoom = { k: string; label: string; src: string; count: number };

export function LuxRooms({ rooms, onOpen }: { rooms: LuxRoom[]; onOpen: (k: string) => void }) {
  const root = useRef<HTMLElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const [s, setS] = useState({ now: 0, before: -1 });
  const n = rooms.length;

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      if (!root.current || !stick.current) return;
      const run = root.current.offsetHeight - stick.current.offsetHeight;
      const at = stick.current.offsetTop / Math.max(run, 1);
      const i = Math.min(n - 1, Math.max(0, Math.floor(at * n)));
      setS((v) => (v.now === i ? v : { now: i, before: v.now }));
    };
    const on = () => {
      raf ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [n]);

  const goTo = (i: number) => {
    if (!root.current || !stick.current) return;
    const run = root.current.offsetHeight - stick.current.offsetHeight;
    const top = parseFloat(getComputedStyle(stick.current).top) || 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: root.current.getBoundingClientRect().top + window.scrollY - top + (run * (i + 0.5)) / n, behavior: still ? "auto" : "smooth" });
  };

  return (
    <section ref={root} aria-label="Passeio pela casa" className="relative" style={{ height: `calc(100svh + ${n * 62}svh)` }}>
      <div ref={stick} className="sticky top-[var(--store-top,76px)] isolate h-[calc(100svh-var(--store-top,76px))] overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          {rooms.map((r, i) => {
            const on = i === s.now;
            const under = i === s.before;
            // a atual, a que ela cobre e as vizinhas (já carregando)
            if (!on && !under && Math.abs(i - s.now) > 1) return null;
            return (
              <div key={r.k} className={`absolute inset-0 overflow-hidden ${on ? "z-[2]" : under ? "z-[1]" : "invisible z-0"} ${on && s.before >= 0 ? (s.now > s.before ? "lux-rise" : "lux-fall") : ""}`}>
                <div className={`absolute inset-0 ${on ? "lux-settle" : ""}`}>
                  <Photo src={r.src} alt="" loading={i === 0 ? "lazy" : "eager"} quality={85} sizes="(max-aspect-ratio: 3/2) 150vh, 100vw" className="lux-photo object-cover" />
                </div>
              </div>
            );
          })}
          <div className="absolute inset-0 z-[3] bg-[linear-gradient(to_top,rgba(12,10,9,0.9)_0%,rgba(12,10,9,0.5)_45%,rgba(12,10,9,0)_80%)] lg:bg-[linear-gradient(to_right,rgba(12,10,9,0.9)_0%,rgba(12,10,9,0.62)_32%,rgba(12,10,9,0)_66%)]" />
        </div>

        <div className="mx-auto flex h-full max-w-[1560px] flex-col justify-end px-5 pb-12 max-lg:pb-28 sm:px-10 lg:pb-16">
          <ol>
            {rooms.map((r, i) => {
              const on = i === s.now;
              return (
                <li key={r.k} className="flex flex-wrap items-baseline gap-x-7">
                  <button type="button" onClick={() => goTo(i)} aria-current={on || undefined} className={`lux-serif py-1.5 text-left text-[clamp(1.75rem,4.4vw,4.1rem)] leading-[1.08] transition-opacity duration-700 ${on ? "opacity-100" : "opacity-60 hover:opacity-90"}`}>
                    {r.label}
                  </button>
                  {on && (
                    <button type="button" onClick={() => onOpen(r.k)} className="border-b border-[#e9cfa3]/50 pb-0.5 text-[15px] text-[#e9cfa3] transition hover:border-[#e9cfa3]">
                      {r.count > 1 ? `Ver as ${r.count} fotos` : "Ver a foto"}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Botão que abre a galeria completa (a galeria escuta o aviso). */
export function OpenTour({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("vpo:tour"))} className={className}>
      {children}
    </button>
  );
}
