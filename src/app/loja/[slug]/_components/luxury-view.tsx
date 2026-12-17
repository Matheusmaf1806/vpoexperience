/** Página Luxury: abertura, casas em destaque e a coleção, tudo pela parte de dentro das casas. */
import type { ReactNode } from "react";
import type { PricedSummary } from "@/server/catalog";
import { productRef } from "@/server/suppliers/refs";
import { brl } from "@/lib/format";
import { bathroomsLabel } from "./house-card";
import { RevealTags } from "./reveal";
import { LuxCard } from "./lux-card";
import { LuxHero, type LuxSlide } from "./lux-hero";
import { LuxStage } from "./lux-stage";

const facts = (p: PricedSummary) => (p.house ? `${p.house.bedrooms} quartos, ${bathroomsLabel(p.house.bathrooms)}, até ${p.house.maxGuests} hóspedes` : "");
const place = (p: PricedSummary) => [p.house?.community ?? p.area, p.house?.place].filter(Boolean).join(", ");
const line = (p: PricedSummary) => p.lux?.line ?? p.title;

/** As casas que abrem a página, na ordem escolhida. */
export const staged = (list: PricedSummary[]) => list.filter((p) => p.lux?.stage && p.lux.photos.length > 1).sort((a, b) => a.lux!.stage - b.lux!.stage);

function Price({ p, nights }: { p: PricedSummary; nights?: number }) {
  const h = p.house;
  const big = "lux-serif text-[22px] text-[#f6efe6] tabular";
  const small = "mt-1 text-[13px] text-white/55 tabular";
  if (h?.noPrice) return <p className="text-[14px] text-white/60">{h.pricing ? "Calculando o total…" : "Preço nas suas datas"}</p>;
  if (h?.fromNightly)
    return (
      <>
        <p className="text-[13px] text-white/55">a partir de</p>
        <p className={big}>{brl(p.price.pix)}</p>
        <p className={small}>{h.pricing ? "por noite, calculando o total…" : "por noite"}</p>
      </>
    );
  return (
    <>
      <p className={big}>{brl(p.price.pix)}</p>
      <p className={small}>no Pix{nights ? `, ${nights} noite${nights > 1 ? "s" : ""}` : ""}</p>
      <p className={small}>
        ou {p.price.plan.count}x {brl(p.price.plan.installment)}
      </p>
      <p className={`mt-1 text-[13px] ${h?.localFee ? "text-amber-300" : "text-[#e9cfa3]"}`}>{h?.localFee ? "Taxa do condomínio à parte" : "Preço com tudo incluído"}</p>
      <RevealTags supplier={p.revealSupplier} commission={p.price.commission} className="mt-2" />
    </>
  );
}

// ritmo da coleção: larga e estreita, depois o contrário, depois uma casa de ponta a ponta
const WIDE = { col: "lg:col-span-7", aspect: "aspect-[3/2]", sizes: "(min-width: 1024px) 58vw, 100vw" };
const TALL = { col: "lg:col-span-5 lg:mt-24", aspect: "aspect-[4/5] lg:aspect-square", sizes: "(min-width: 1024px) 60vw, 130vw" };
const FULL = { col: "lg:col-span-12", aspect: "aspect-[3/2] lg:aspect-[21/9]", sizes: "100vw" };
const LOW = { ...WIDE, col: "lg:col-span-7 lg:self-end" };
const RHYTHM = [WIDE, TALL, { ...TALL, col: "lg:col-span-5" }, LOW, FULL];

/** Uma casa da coleção (também usada ao lado do mapa). */
export function LuxHouse({ p, href, nights, aspect = "aspect-[4/5]", sizes = "(min-width: 1280px) 22vw, 60vw", stacked = false }: { p: PricedSummary; href: string; nights?: number; aspect?: string; sizes?: string; /** Card estreito: preço embaixo do nome. */ stacked?: boolean }) {
  return (
    <LuxCard
      houseRef={productRef(p.supplierCode, p.productId)}
      href={href}
      photos={p.lux?.photos ?? []}
      alts={[p.imageUrl, ...(p.imageAlts ?? [])].filter((u): u is string => !!u)}
      line={line(p)}
      place={place(p)}
      facts={facts(p)}
      price={<Price p={p} nights={nights} />}
      aspect={aspect}
      sizes={sizes}
      stacked={stacked}
    />
  );
}

export function LuxCollection({ houses, hrefOf, nights }: { houses: PricedSummary[]; hrefOf: (p: PricedSummary) => string; nights?: number }) {
  return (
    <div className="grid gap-x-8 gap-y-20 lg:grid-cols-12 lg:gap-y-32">
      {houses.map((p, i) => {
        // a última casa, se sobrar sozinha na linha, ocupa a largura toda
        const alone = i === houses.length - 1 && (i % 5 === 0 || i % 5 === 2);
        const c = alone ? FULL : RHYTHM[i % 5];
        return (
          <div key={productRef(p.supplierCode, p.productId)} className={c.col}>
            <LuxHouse p={p} href={hrefOf(p)} nights={nights} aspect={c.aspect} sizes={c.sizes} />
          </div>
        );
      })}
    </div>
  );
}

export function LuxuryView({
  showcase,
  houses,
  hrefOf,
  nights,
  compact,
  subtitle,
  search,
  filters,
  children,
}: {
  /** Todas as casas Luxury (abertura e destaques). */
  showcase: PricedSummary[];
  /** As casas da busca atual. */
  houses: PricedSummary[];
  hrefOf: (p: PricedSummary) => string;
  nights?: number;
  /** Com datas, filtro ou mapa: abertura curta e direto para a lista. */
  compact: boolean;
  subtitle: string;
  search: ReactNode;
  filters: ReactNode;
  /** Mapa, aviso ou "nenhuma casa" no lugar da coleção. */
  children?: ReactNode;
}) {
  const best = staged(showcase);
  const pool = best.length ? best : showcase.filter((p) => p.lux?.photos.length).slice(0, 4);
  // a abertura usa outros ângulos das mesmas casas, para não repetir as fotos dos destaques
  const slides: LuxSlide[] = pool.slice(0, 4).map((p) => ({ src: p.lux!.photos[1] ?? p.lux!.photos[0], label: line(p) }));
  return (
    <main className="lux -mb-28 bg-[#0c0a09] text-[#f6efe6]">
      <LuxHero slides={compact ? slides.slice(0, 1) : slides} compact={compact}>
        <div className={`mx-auto w-full max-w-[1560px] px-5 sm:px-10 ${compact ? "pb-10 pt-24" : "pt-40"}`}>
          <p className="text-[15px] text-[#e9cfa3]">VPO Luxury</p>
          <h1 className={`lux-serif mt-4 text-balance leading-[0.98] ${compact ? "max-w-[24ch] text-[clamp(2.4rem,4.6vw,4.25rem)]" : "max-w-[14ch] text-[clamp(3rem,7.6vw,7.75rem)]"}`}>O melhor de Orlando, escolhido a dedo.</h1>
          <p className="mt-6 max-w-[46ch] text-[16px] leading-relaxed text-white/75 sm:text-[17px]">{subtitle}</p>
          <div className="mt-9">{search}</div>
        </div>
      </LuxHero>

      {!compact && best.length > 1 && (
        <>
          <section className="mx-auto max-w-[1560px] px-5 py-28 sm:px-10 sm:py-44">
            <p className="lux-serif max-w-[24ch] text-balance text-[clamp(2rem,4.4vw,4.25rem)] leading-[1.12] text-white/90">
              A fachada quase nunca conta a história. <span className="text-[#e9cfa3]">Por isso, aqui você entra direto na sala.</span>
            </p>
          </section>
          <LuxStage houses={best.map((p) => ({ id: productRef(p.supplierCode, p.productId), href: hrefOf(p), line: line(p), place: place(p), facts: facts(p), price: p.house?.fromNightly && !p.house.noPrice ? `a partir de ${brl(p.price.pix)} por noite` : null, photos: p.lux!.photos }))} />
          <div className="mx-auto max-w-[1560px] px-5 pb-10 pt-28 sm:px-10 sm:pt-44">
            <h2 className="lux-serif text-[clamp(2.2rem,5vw,4.75rem)] leading-[1.02]">A coleção</h2>
            <p className="mt-4 text-[16px] text-white/60">
              {houses.length} casa{houses.length === 1 ? "" : "s"} em Orlando e região.
            </p>
          </div>
        </>
      )}

      <div className="lux-bar mx-auto max-w-[1560px] px-5 pb-32 sm:px-10">
        {filters}
        <div className="pt-12 sm:pt-16">{children ?? <LuxCollection houses={houses} hrefOf={hrefOf} nights={nights} />}</div>
      </div>
    </main>
  );
}
