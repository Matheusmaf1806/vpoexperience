"use client";

import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Heart, Share2 } from "lucide-react";

type Ctx = { has: (ref: string) => boolean; toggle: (ref: string) => void };
const FavoritesContext = createContext<Ctx | null>(null);

/** Favoritos do cliente logado, compartilhados por todos os corações da página. */
export function FavoritesProvider({ initial, logged, base, action, children }: { initial: string[]; logged: boolean; base: string; action: (ref: string, on: boolean) => Promise<{ ok: boolean }>; children: ReactNode }) {
  const [set, setSet] = useState(() => new Set(initial));
  const [, start] = useTransition();
  const router = useRouter();
  const path = usePathname();
  const apply = (ref: string, on: boolean) =>
    setSet((s) => {
      const n = new Set(s);
      if (on) n.add(ref);
      else n.delete(ref);
      return n;
    });
  const toggle = (ref: string) => {
    // favorito fica na conta: sem login, entra primeiro e volta para cá
    if (!logged) {
      router.push(`${base}/entrar?next=${encodeURIComponent(path + window.location.search)}`);
      return;
    }
    const on = !set.has(ref);
    apply(ref, on);
    start(async () => {
      const r = await action(ref, on).catch(() => ({ ok: false }));
      if (!r.ok) apply(ref, !on);
    });
  };
  return <FavoritesContext.Provider value={{ has: (r) => set.has(r), toggle }}>{children}</FavoritesContext.Provider>;
}

export function FavoriteButton({ houseRef, className = "" }: { houseRef: string; className?: string }) {
  const ctx = useContext(FavoritesContext);
  if (!ctx) return null;
  const on = ctx.has(houseRef);
  return (
    <button
      type="button"
      onClick={() => ctx.toggle(houseRef)}
      aria-pressed={on}
      aria-label={on ? "Tirar dos favoritos" : "Salvar nos favoritos"}
      title={on ? "Tirar dos favoritos" : "Salvar nos favoritos"}
      className={`grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition duration-300 hover:scale-110 hover:bg-white ${className}`}
    >
      <Heart className={`h-5 w-5 transition ${on ? "fill-accent text-accent" : ""}`} strokeWidth={1.8} />
    </button>
  );
}

/** Compartilhar a casa: menu do aparelho no celular, copiar o link no computador. */
export function ShareButton({ title, className = "" }: { title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) return void (await navigator.share({ title, url }));
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* a pessoa fechou o menu */
    }
  };
  return (
    <button type="button" onClick={share} aria-label="Compartilhar esta casa" title={copied ? "Link copiado" : "Compartilhar"} className={`grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition duration-300 hover:scale-110 hover:bg-white ${className}`}>
      {copied ? <Check className="h-5 w-5 text-accent-ink" strokeWidth={1.8} /> : <Share2 className="h-5 w-5" strokeWidth={1.8} />}
      <span className="sr-only" aria-live="polite">{copied ? "Link copiado" : ""}</span>
    </button>
  );
}
