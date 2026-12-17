import Link from "next/link";
import { BedDouble, Gem, Users, Waves } from "lucide-react";
import { VpoPrint } from "@/components/brand";
import type { PricedSummary } from "@/server/catalog";
import { productRef } from "@/server/suppliers/refs";
import { brl } from "@/lib/format";
import { RevealTags } from "./reveal";
import { Photo } from "./photo";
import { FavoriteButton } from "./favorites";

export function bathroomsLabel(n: number) {
  const whole = Math.floor(n);
  const txt = n - whole >= 0.5 ? `${whole}½` : String(whole);
  return `${txt} banheiro${n > 1 ? "s" : ""}`;
}

export function LuxuryBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f3d9b1] ring-1 ring-inset ring-[#f3d9b1]/40 ${className}`}>
      <Gem className="h-3 w-3" /> Luxury
    </span>
  );
}

/**
 * Card de casa: foto vertical da fachada (nas casas Luxury, de dentro da casa) com os dados por cima, coração no canto e preço embaixo.
 * Sem datas (`house.fromNightly`), o preço é "a partir de … por noite"; casa livre ainda sem o total
 * (`house.pricing`) mostra a diária de referência enquanto o total é calculado.
 */
export function HouseCard({ p, href, nights, priority, sizes }: { p: PricedSummary; href: string; nights?: number; index?: number; priority?: boolean; sizes?: string }) {
  const h = p.house;
  const from = !!h?.fromNightly;
  const perNight = !from && nights && nights > 1 ? Number(p.price.pix.div(nights).toFixed(0)) : null;
  return (
    <div className="group relative" data-rise>
      <Link href={href} className="block focus-visible:outline-none">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-[#e9e4de] shadow-[0_30px_60px_-40px_rgba(11,11,12,0.6)] ring-offset-4 ring-offset-[#f6f4f1] transition duration-500 group-focus-within:ring-2 group-focus-within:ring-accent">
          <Photo
            src={p.lux?.photos[0] ?? p.imageUrl}
            alts={p.lux?.photos[0] ? [p.imageUrl, ...(p.imageAlts ?? [])].filter((u): u is string => !!u) : p.imageAlts}
            priority={priority}
            sizes={sizes ?? "(min-width: 1280px) 30vw, (min-width: 640px) 48vw, 100vw"}
            className="object-cover transition duration-[1.6s] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.07]"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/10" />
          <div className="absolute left-4 right-20 top-4 flex flex-wrap items-start gap-1.5">
            {p.luxury && <LuxuryBadge />}
            {h?.type && <span className="rounded-full bg-black/35 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur-md">{h.type}</span>}
            {h?.privatePool && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1.5 text-[11px] font-semibold text-ink">
                <Waves className="h-3 w-3 text-accent-ink" /> Piscina
              </span>
            )}
          </div>
          <span
            aria-hidden
            className="absolute bottom-5 right-5 grid h-12 w-12 translate-y-3 rotate-[-30deg] place-items-center rounded-full bg-white opacity-0 shadow-lg transition duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:translate-y-0 group-hover:rotate-0 group-hover:opacity-100"
          >
            <VpoPrint className="h-7 w-auto" />
          </span>
          <div className="absolute inset-x-5 bottom-5 pr-14 text-white">
            {(h?.community ?? p.area) && <p className="truncate text-[11px] font-medium uppercase tracking-[0.2em] text-white/65">{h?.community ?? p.area}</p>}
            <h3 className="mt-1.5 text-[clamp(1.15rem,1.5vw,1.4rem)] font-light leading-[1.12] tracking-[-0.025em]">{p.title}</h3>
            {h && (
              <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/75">
                <span className="inline-flex items-center gap-1">
                  <BedDouble className="h-3.5 w-3.5" /> {h.bedrooms}
                </span>
                <span>{bathroomsLabel(h.bathrooms)}</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> até {h.maxGuests}
                </span>
              </p>
            )}
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between gap-3 px-1">
          {h?.noPrice ? (
            <div className="leading-tight">
              <p className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{h.pricing ? "Calculando o total…" : "Preço nas suas datas"}</p>
              <p className="mt-1 text-[12px] text-muted">{h.pricing ? "Livre nas suas datas" : "Escolha check-in e check-out"}</p>
            </div>
          ) : from ? (
            <div className="leading-tight">
              <p className="text-[12px] text-muted">a partir de</p>
              <p className="text-[19px] font-semibold tracking-[-0.03em] text-ink tabular">
                {brl(p.price.pix)} <span className="text-[12px] font-medium tracking-normal text-muted">por noite</span>
              </p>
              {h?.pricing && <p className="mt-1 text-[12px] text-muted">Livre nas suas datas, calculando o total…</p>}
            </div>
          ) : (
            <div className="leading-tight">
              <p className="text-[19px] font-semibold tracking-[-0.03em] text-ink tabular">
                {brl(p.price.pix)} <span className="text-[12px] font-medium tracking-normal text-accent-ink">no Pix</span>
              </p>
              <p className="mt-1 text-[12px] text-muted tabular">
                ou {p.price.plan.count}x {brl(p.price.plan.installment)}
                {nights ? ` · ${nights} noite${nights > 1 ? "s" : ""}` : ""}
              </p>
              {h?.localFee ? (
                <p className="mt-1 text-[12px] font-medium text-amber-800">Taxa do condomínio à parte</p>
              ) : (
                <p className="mt-1 text-[12px] font-medium text-emerald-800">Preço com tudo incluído</p>
              )}
              <RevealTags supplier={p.revealSupplier} commission={p.price.commission} className="mt-2" />
            </div>
          )}
          {perNight !== null && (
            <p className="shrink-0 pb-0.5 text-right text-[12px] text-muted tabular">
              <span className="block text-[15px] font-medium text-ink">{brl(perNight)}</span>
              por noite
            </p>
          )}
          {from && <span className="shrink-0 pb-1 text-[12px] font-medium text-accent-ink transition group-hover:translate-x-0.5">{h?.pricing ? "Ver casa →" : "Ver datas →"}</span>}
        </div>
      </Link>
      <FavoriteButton houseRef={productRef(p.supplierCode, p.productId)} className="absolute right-4 top-4 z-10" />
    </div>
  );
}
