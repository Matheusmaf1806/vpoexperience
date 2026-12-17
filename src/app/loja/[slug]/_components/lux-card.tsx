"use client";

/**
 * Casa na coleção Luxury. A foto se abre quando chega na tela; com o mouse em cima (ou parada no
 * meio da tela, no celular) a casa passeia pelos ambientes sozinha.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Photo } from "./photo";
import { FavoriteButton } from "./favorites";

export function LuxCard({ houseRef, href, photos, alts, line, place, facts, price, aspect, sizes, stacked }: { houseRef: string; href: string; photos: string[]; /** Reserva, se as fotos escolhidas saírem do ar. */ alts: string[]; line: string; place: string; facts: string; price: ReactNode; aspect: string; sizes: string; stacked?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);
  const [tour, setTour] = useState(false);
  const [i, setI] = useState(0);
  const n = photos.length;

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // só esconde o que ainda está fora da tela: nada pisca, e sem JS tudo aparece
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (el.getBoundingClientRect().top > window.innerHeight) setArmed(true);
    const reveal = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        reveal.disconnect();
        // o quadro só se abre com a foto pronta (ou depois de 1,5 s, se a conexão estiver lenta)
        const img = el.querySelector("img");
        if (!img || img.complete) return setShown(true);
        const open = () => setShown(true);
        img.addEventListener("load", open, { once: true });
        setTimeout(open, 1500);
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    reveal.observe(el);
    const touch = window.matchMedia("(hover: none)").matches ? new IntersectionObserver(([e]) => setTour(e.isIntersecting), { rootMargin: "-35% 0px -35% 0px" }) : null;
    touch?.observe(el);
    return () => {
      reveal.disconnect();
      touch?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!tour || n < 2) return;
    const first = setTimeout(() => setI((v) => (v + 1) % n), 500);
    const t = setInterval(() => setI((v) => (v + 1) % n), 2600);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [tour, n]);

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div
      ref={root}
      className="group relative"
      data-lux={armed && !shown ? "closed" : "open"}
      onPointerEnter={(e) => e.pointerType === "mouse" && !still() && setTour(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setTour(false);
        setI(0);
      }}
    >
      <Link href={href} className="block outline-none">
        <div className={`lux-frame relative overflow-hidden bg-[#1a1613] group-has-[a:focus-visible]:ring-2 group-has-[a:focus-visible]:ring-[#e9cfa3] ${aspect}`}>
          <div className="lux-frame-in absolute inset-0">
            {photos.map((src, k) =>
              // as outras fotos só baixam quando a casa vai passear
              k === 0 || tour || k === i ? (
                <div key={src} className={`absolute inset-0 transition-opacity duration-[1100ms] ease-in-out ${k === i ? "opacity-100" : "opacity-0"}`}>
                  <div className={`absolute inset-0 transition-transform duration-[4200ms] ease-out ${k === i && tour ? "scale-[1.07]" : "scale-100"}`}>
                    <Photo src={src} alts={k === 0 ? alts : undefined} sizes={sizes} quality={75} loading={k === 0 ? "lazy" : "eager"} className="lux-photo object-cover" />
                  </div>
                </div>
              ) : null,
            )}
            {n === 0 && <Photo src={alts[0]} alts={alts.slice(1)} sizes={sizes} className="lux-photo object-cover" />}
          </div>
          {n > 1 && (
            <div aria-hidden className={`absolute inset-x-5 bottom-5 flex gap-1.5 transition duration-700 ${tour ? "opacity-100" : "opacity-0"}`}>
              {photos.map((src, k) => (
                <span key={src} className={`h-px flex-1 transition-colors duration-700 ${k === i ? "bg-[#e9cfa3]" : "bg-white/40"}`} />
              ))}
            </div>
          )}
        </div>
        <div className={`mt-6 ${stacked ? "space-y-4" : "flex flex-wrap items-start justify-between gap-x-8 gap-y-4"}`}>
          <div className="min-w-0 flex-1 basis-64">
            <h3 className="lux-serif text-balance text-[clamp(1.6rem,2.3vw,2.35rem)] leading-[1.1] text-[#f6efe6]">
              <span className="lux-under">{line}</span>
            </h3>
            <p className="mt-3 text-[14px] text-white/60">{place}</p>
            <p className="mt-1 text-[14px] text-white/60">{facts}</p>
          </div>
          <div className={`shrink-0 ${stacked ? "" : "sm:text-right"}`}>{price}</div>
        </div>
      </Link>
      <FavoriteButton houseRef={houseRef} className="absolute right-4 top-4 z-10 !bg-black/35 !text-white !shadow-none hover:!bg-black/60" />
    </div>
  );
}
