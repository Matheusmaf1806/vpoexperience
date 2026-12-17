"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Vídeo de fundo do topo: sem som, sem controles, em loop. A foto fica por baixo e só some quando o
 * vídeo começa a tocar, então conexão lenta ou arquivo com erro nunca deixa o topo vazio. Só baixa
 * depois que a página abriu, e não baixa em economia de dados nem com "reduzir movimento" ligado.
 */
export function HeroVideo({ url, mobile, className = "" }: { url: string; mobile?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || saver?.saveData || /2g/.test(saver?.effectiveType ?? "")) return;
    const pick = window.matchMedia("(max-width: 767px)").matches && mobile ? mobile : url;
    const load = () => setSrc(pick);
    if (document.readyState === "complete") return load();
    window.addEventListener("load", load, { once: true });
    return () => window.removeEventListener("load", load);
  }, [url, mobile]);
  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    v.muted = true; // o iPhone só toca sozinho com o atributo aplicado de verdade
    v.play().catch(() => {});
    // fora da tela, pausa (bateria)
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  if (!src) return null;
  // o fundo escuro vem junto: cobre a foto para as duas imagens não se misturarem
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 bg-ink transition-opacity duration-1000 ${on ? "opacity-100" : "opacity-0"} ${className}`}>
      <video ref={ref} src={src} muted loop playsInline autoPlay preload="auto" tabIndex={-1} onPlaying={() => setOn(true)} onError={() => setOn(false)} className="h-full w-full object-cover opacity-75" />
    </div>
  );
}
