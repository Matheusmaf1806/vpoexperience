"use client";

/**
 * Casas em destaque da página Luxury: a tela fica parada e cada casa sobe como uma cortina sobre a
 * anterior, no ritmo da rolagem (com inércia). Uma segunda foto, menor, mostra outro canto da casa.
 * Com "reduzir movimento", as casas aparecem uma embaixo da outra, sem efeito.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Photo } from "./photo";

export type StageHouse = { id: string; href: string; line: string; place: string; facts: string; price: string | null; photos: string[] };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - Math.pow(1 - v, 3);

export function LuxStage({ houses }: { houses: StageHouse[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [plain, setPlain] = useState(false);
  const [active, setActive] = useState(0);
  const n = houses.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlain(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || plain) return;
    const panels = [...el.querySelectorAll<HTMLElement>("[data-panel]")];
    const stick = el.querySelector<HTMLElement>("[data-stick]")!;
    let cur = -1;
    let raf = 0;
    let last = -1;
    const read = () => {
      const h = stick.offsetHeight || 1;
      const top = parseFloat(getComputedStyle(stick).top) || 0;
      return Math.min(n - 1, Math.max(0, (top - el.getBoundingClientRect().top) / h));
    };
    const paint = (t: number) => {
      panels.forEach((p, i) => {
        // a casa sobe em 70% de uma tela e fica parada nos outros 30%
        const enter = i === 0 ? 1 : ease(clamp((t - (i - 1) - 0.15) / 0.7));
        const leave = i === n - 1 ? 0 : ease(clamp((t - i - 0.15) / 0.7));
        p.style.setProperty("--in", enter.toFixed(4));
        p.style.setProperty("--out", leave.toFixed(4));
        p.style.visibility = enter === 0 || leave === 1 ? "hidden" : "visible";
      });
      const a = Math.round(t);
      if (a !== last) setActive((last = a));
    };
    const loop = () => {
      const to = read();
      if (cur < 0) cur = to;
      cur += (to - cur) * 0.14;
      if (Math.abs(to - cur) < 0.0005) cur = to;
      paint(cur);
      raf = cur === to ? 0 : requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [n, plain]);

  return (
    <div ref={root} className={plain ? "" : "relative"} style={plain ? undefined : { height: `calc(${n} * (100svh - var(--store-top, 76px)))` }}>
      <div data-stick className={plain ? "space-y-6" : "sticky top-[var(--store-top,76px)] h-[calc(100svh-var(--store-top,76px))] overflow-hidden"}>
        {houses.map((p, i) => (
          <article key={p.id} data-panel inert={!plain && i !== active} style={{ zIndex: i, visibility: i === 0 || plain ? "visible" : "hidden" }} className={`lux-panel overflow-hidden ${plain ? "relative h-[80svh]" : "absolute inset-0"}`}>
            <div className="lux-panel-photo absolute inset-0">
              <Photo src={p.photos[0]} alts={p.photos.slice(1)} alt={p.line} quality={85} sizes="(max-aspect-ratio: 3/2) 150vh, 100vw" className="lux-photo object-cover" />
            </div>
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_95%_at_0%_100%,rgba(12,10,9,0.88)_0%,rgba(12,10,9,0.55)_45%,rgba(12,10,9,0)_80%),linear-gradient(to_top,rgba(12,10,9,0.6)_0%,rgba(12,10,9,0)_35%)] max-lg:bg-[linear-gradient(to_top,rgba(12,10,9,0.94)_0%,rgba(12,10,9,0.78)_38%,rgba(12,10,9,0)_72%)]" />
            <div aria-hidden className="lux-panel-shade absolute inset-0 bg-[#0c0a09]" />
            <div className="absolute inset-x-0 bottom-0">
              <div className="mx-auto flex max-w-[1560px] items-end justify-between gap-10 px-5 pb-12 sm:px-10 sm:pb-16">
                <div className="min-w-0">
                  <p className="text-[14px] text-[#e9cfa3]">{p.place}</p>
                  <h2 className="lux-serif mt-3 max-w-[15ch] text-balance text-[clamp(2.5rem,5.6vw,5.75rem)] leading-[1.02]">{p.line}</h2>
                  <p className="mt-5 text-[15px] text-white/75">{p.facts}</p>
                  <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
                    <Link href={p.href} className="lux-btn inline-flex h-13 items-center px-8 text-[15px] font-medium">
                      Entrar na casa
                    </Link>
                    {p.price && <p className="text-[15px] text-white/75 tabular">{p.price}</p>}
                  </div>
                </div>
                {p.photos[1] && (
                  <div className="lux-panel-inset relative hidden aspect-[4/5] w-[22vw] max-w-[340px] shrink-0 overflow-hidden lg:block">
                    <Photo src={p.photos[1]} quality={75} sizes="340px" className="lux-photo object-cover" />
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
