"use client";

/**
 * Abertura da página Luxury: a primeira sala abre como uma porta (recorte que cresce até a tela
 * toda) e as seguintes entram por cima, da direita para a esquerda, com a câmera sempre andando
 * devagar. O texto fica parado.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Photo } from "./photo";

export type LuxSlide = { src: string; label: string };
const EVERY = 6500;

export function LuxHero({ slides, compact = false, labels = true, children }: { slides: LuxSlide[]; compact?: boolean; /** Nome de cada foto embaixo da linha. */ labels?: boolean; children: ReactNode }) {
  const [s, setS] = useState({ now: 0, before: -1, tick: 0 });
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(true);
  const [waiting, setWaiting] = useState(true);
  const root = useRef<HTMLElement>(null);
  const n = slides.length;
  const go = (i: number) => setS((v) => (i === v.now ? v : { now: i, before: v.now, tick: v.tick + 1 }));

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reduce.matches) setPaused(true);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    if (root.current) io.observe(root.current);
    // a porta só se abre com a primeira foto pronta (ou depois de 2,5 s, se a conexão estiver lenta)
    const img = root.current?.querySelector("img");
    const open = () => setWaiting(false);
    if (!img || img.complete) open();
    else img.addEventListener("load", open, { once: true });
    const late = setTimeout(open, 2500);
    return () => {
      io.disconnect();
      clearTimeout(late);
      img?.removeEventListener("load", open);
    };
  }, []);

  const running = !paused && !waiting && seen && n > 1;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setS((v) => ({ now: (v.now + 1) % n, before: v.now, tick: v.tick + 1 })), EVERY);
    return () => clearTimeout(t);
  }, [running, s.now, n]);

  return (
    <section ref={root} data-paused={paused || undefined} data-waiting={waiting || undefined} className={`lux-hero relative isolate flex flex-col justify-end overflow-hidden ${compact ? "min-h-[58svh]" : "min-h-[calc(100svh-var(--store-top,76px))]"}`}>
      <div aria-hidden className="lux-open absolute inset-0 -z-20">
        {slides.map((p, i) => {
          const on = i === s.now;
          const under = i === s.before;
          // só a atual, a anterior e a próxima ficam na página (as outras nem baixam)
          if (!on && !under && i !== (s.now + 1) % n) return null;
          return (
            <div key={p.src} className={`absolute inset-0 overflow-hidden ${on ? "z-[2]" : under ? "z-[1]" : "invisible z-0"} ${on && s.tick > 0 ? "lux-wipe" : ""}`}>
              <div className={`absolute inset-0 ${on || under ? (i % 2 ? "lux-pan-b" : "lux-pan-a") : ""}`}>
                <Photo src={p.src} priority={i === 0} loading={i === 0 ? undefined : "eager"} quality={85} sizes="(max-aspect-ratio: 3/2) 150vh, 100vw" className="lux-photo object-cover" />
              </div>
            </div>
          );
        })}
      </div>
      <div aria-hidden className={`absolute inset-0 -z-10 bg-[linear-gradient(to_top,#0c0a09_4%,rgba(12,10,9,0.74)_36%,rgba(12,10,9,0.3)_68%,rgba(12,10,9,0.35)_100%)] ${labels ? "" : "lg:bg-[linear-gradient(to_top,#0c0a09_0%,rgba(12,10,9,0.35)_26%,rgba(12,10,9,0)_50%),linear-gradient(to_right,rgba(12,10,9,0.82)_0%,rgba(12,10,9,0.5)_34%,rgba(12,10,9,0.05)_70%)]"}`} />
      {children}
      {n > 1 && !compact && (
        <div className={`mx-auto flex w-full max-w-[1560px] items-center gap-5 px-5 pb-7 pt-8 sm:px-10 ${labels ? "" : "max-lg:pb-28"}`}>
          <button type="button" onClick={() => setPaused((p) => !p)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/70 ring-1 ring-inset ring-white/20 transition hover:text-white hover:ring-white/50" aria-label={paused ? "Continuar as fotos" : "Pausar as fotos"}>
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <div className="flex flex-1 gap-3">
            {slides.map((p, i) => (
              <button key={p.src} type="button" onClick={() => go(i)} aria-label={`Ver foto ${i + 1}: ${p.label}`} aria-current={i === s.now} className="group flex-1 py-3 text-left">
                <span className="block h-px overflow-hidden bg-white/25 transition group-hover:bg-white/50">
                  {i === s.now && <span key={s.tick} style={{ animationDuration: `${EVERY}ms`, animationPlayState: running ? "running" : "paused" }} className="lux-line block h-full bg-[#e9cfa3]" />}
                </span>
                {labels && <span className={`mt-3 hidden truncate text-[12px] transition duration-700 md:block ${i === s.now ? "text-white/85" : "text-white/55 group-hover:text-white/80"}`}>{p.label}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
