/**
 * Página de uma casa Luxury. Mesmos dados e mesma reserva das outras casas, com outra montagem:
 * abertura em tela cheia, um passeio pelos ambientes, e os detalhes como uma ficha, sobre fundo escuro.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import type { HouseContent, ProductSummary } from "@/server/suppliers/types";
import type { PricedSummary } from "@/server/catalog";
import type { cancellationTiers } from "@/lib/cancellation";
import { bathroomsLabel } from "./house-card";
import { FavoriteButton, ShareButton } from "./favorites";
import { LuxCollection } from "./luxury-view";
import { LuxHero } from "./lux-hero";
import { OpenTour } from "./lux-rooms";
import { ReadMore } from "./read-more";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const WRAP = "mx-auto w-full max-w-[1560px] px-5 sm:px-10";

/** Um trecho da ficha: título com serifa e o conteúdo embaixo, separados por um fio. */
function Part({ title, id, children }: { title: ReactNode; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-white/12 pt-10 sm:pt-14">
      <h2 className="lux-serif text-balance text-[clamp(1.9rem,3vw,2.9rem)] leading-[1.06]">{title}</h2>
      <div className="mt-8 sm:mt-10">{children}</div>
    </section>
  );
}

export function LuxHouseView({
  base,
  houseRef,
  title,
  line,
  slides,
  photoCount,
  house: h,
  content: hc,
  about,
  price,
  datesTitle,
  gallery,
  details,
  calendar,
  map,
  tiers,
  cancelNote,
  rules,
  notices,
  extras,
  booking,
  mobileBar,
  others,
}: {
  base: string;
  houseRef: string;
  title: string;
  /** A frase da casa; sem ela, o título comum. */
  line: string | null;
  slides: string[];
  photoCount: number;
  house: ProductSummary["house"] | null;
  content: HouseContent | null;
  about: string | null;
  price: { total: string; when: string } | null;
  datesTitle: string;
  gallery: ReactNode;
  details: ReactNode;
  calendar: ReactNode;
  map: ReactNode;
  tiers: ReturnType<typeof cancellationTiers>;
  cancelNote: string;
  rules: string[];
  notices: string[];
  extras: ReactNode;
  booking: ReactNode;
  mobileBar: ReactNode;
  others: { p: PricedSummary; href: string }[];
}) {
  const place = [h?.community, h?.place].filter(Boolean).join(", ");
  const numbers = h
    ? [
        { n: String(h.bedrooms), label: h.bedrooms === 1 ? "quarto" : "quartos" },
        { n: bathroomsLabel(h.bathrooms).split(" ")[0], label: h.bathrooms > 1 ? "banheiros" : "banheiro" },
        { n: String(h.maxGuests), label: "hóspedes" },
        ...(hc?.sqft ? [{ n: Math.round(hc.sqft * 0.0929).toLocaleString("pt-BR"), label: "metros quadrados" }] : []),
      ]
    : [];
  const floors = hc ? [...new Set(hc.bedrooms.map((b) => b.floor ?? ""))] : [];
  const hrefs = new Map(others.map((o) => [o.p.productId, o.href]));

  return (
    <main className="lux -mb-28 bg-[#0c0a09] text-[#f6efe6]">
      <LuxHero slides={slides.map((src, i) => ({ src, label: `foto ${i + 1}` }))} labels={false}>
        <div className={`${WRAP} pt-28`}>
          <nav className="text-[15px] text-[#e9cfa3]" aria-label="Caminho">
            <Link href={`${base}/luxury`} className="vpo-link">
              VPO Luxury
            </Link>
            {h?.community && <span className="text-white/60"> / {h.community}</span>}
          </nav>
          <h1 className="lux-serif mt-5 max-w-[15ch] text-balance text-[clamp(2.7rem,6.6vw,6.75rem)] leading-[0.99]">{line ?? title}</h1>
          {line && <p className="mt-6 text-[16px] text-white/80 sm:text-[18px]">{title}</p>}
          {/* no celular, preço e reserva ficam na barra fixa de baixo */}
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-6 lg:mt-10">
            <a href={price ? "#reservar" : "#datas"} className="lux-btn inline-flex items-center px-8 text-[15px] font-medium max-lg:hidden">
              {price ? "Reservar esta casa" : "Escolher datas"}
            </a>
            {price && (
              <p className="leading-tight max-lg:hidden">
                <span className="lux-serif block text-[24px] tabular">{price.total}</span>
                <span className="mt-1 block text-[13px] text-white/65 tabular">no Pix, {price.when}</span>
              </p>
            )}
            <div className="flex items-center gap-3 lg:ml-auto">
              <OpenTour className="h-11 px-5 text-[14px] text-white/90 ring-1 ring-inset ring-white/30 transition hover:bg-white/10 hover:ring-white/60">Ver as {photoCount} fotos</OpenTour>
              <FavoriteButton houseRef={houseRef} className="!bg-white/10 !text-white !shadow-none hover:!bg-white/20" />
              <ShareButton title={line ?? title} className="!bg-white/10 !text-white !shadow-none hover:!bg-white/20" />
            </div>
          </div>
        </div>
      </LuxHero>

      <section className={`${WRAP} grid gap-14 py-24 sm:py-40 lg:grid-cols-12 lg:gap-8`}>
        {about && <p className="lux-serif text-pretty text-[clamp(1.5rem,2.5vw,2.4rem)] leading-[1.3] text-white/90 lg:col-span-7">{about}</p>}
        <dl className="grid grid-cols-2 gap-x-8 gap-y-10 self-end lg:col-span-4 lg:col-start-9">
          {numbers.map((x) => (
            <div key={x.label} className="flex flex-col-reverse border-t border-white/15 pt-5">
              <dt className="mt-2 text-[14px] text-white/60">{x.label}</dt>
              <dd className="lux-serif text-[clamp(2.6rem,4.2vw,4rem)] leading-none tabular">{x.n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {gallery}

      <div className={`${WRAP} grid gap-16 pt-24 sm:pt-40 lg:grid-cols-[minmax(0,1fr)_400px] xl:gap-28`}>
        <div className="lux-dark min-w-0 space-y-20 sm:space-y-28">
          {hc && hc.features.length > 0 && (
            <Part title="O que espera por vocês">
              <ul className="grid gap-x-10 sm:grid-cols-2">
                {hc.features.map((f) => (
                  <li key={f.key} className="border-b border-white/10 py-4 text-[16px] text-white/85">
                    {f.label}
                  </li>
                ))}
              </ul>
              {details && (
                <div className="mt-12">
                  <ReadMore height={200}>{details}</ReadMore>
                </div>
              )}
            </Part>
          )}

          {hc && hc.bedrooms.length > 0 && (
            <Part title={`${hc.bedrooms.length} quartos${hc.bedrooms.some((b) => b.privateBath) ? `, ${hc.bedrooms.filter((b) => b.privateBath).length} com banheiro próprio` : ""}`}>
              {floors.map((fl) => (
                <div key={fl} className="mb-10 last:mb-0">
                  {floors.length > 1 && fl && <p className="mb-2 text-[15px] text-[#e9cfa3]">{fl}</p>}
                  <ul>
                    {hc.bedrooms
                      .filter((b) => (b.floor ?? "") === fl)
                      .map((b) => (
                        <li key={b.name} className="grid gap-x-8 gap-y-1 border-b border-white/10 py-5 sm:grid-cols-[9rem_1fr_auto] sm:items-baseline">
                          <span className="text-[14px] text-white/55">{b.name}</span>
                          <span className="lux-serif text-[22px] leading-snug">{b.beds}</span>
                          <span className="text-[14px] text-white/60">{[b.theme ? `Tema ${b.theme}` : null, b.privateBath ? "Banheiro próprio" : null].filter(Boolean).join(", ")}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </Part>
          )}

          <Part id="datas" title={datesTitle}>
            {calendar}
          </Part>

          <Part title="Bom saber">
            <div className="grid gap-12 sm:grid-cols-2">
              <div>
                <h3 className="text-[16px] text-[#e9cfa3]">Cancelamento</h3>
                {tiers.length > 0 ? (
                  <ul className="mt-4 space-y-4">
                    {tiers.map((t) => (
                      <li key={t.when} className="text-[15px] leading-snug">
                        <span className="block">{cap(t.when)}</span>
                        <span className="text-white/60">{cap(t.what)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-[15px] leading-relaxed text-white/75">{cancelNote} A condição que vale é sempre a mostrada no checkout, antes de você pagar.</p>
                )}
                <Link href={`${base}/cancelamento`} className="vpo-link mt-5 inline-block text-[14px]">
                  Ver a política completa
                </Link>
              </div>
              <div>
                <h3 className="text-[16px] text-[#e9cfa3]">Regras da casa</h3>
                <ul className="mt-4 space-y-2.5 text-[15px] leading-snug text-white/75">
                  {rules.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <Link href={`${base}/termos#regras`} className="vpo-link mt-5 inline-block text-[14px]">
                  Ver as regras completas
                </Link>
              </div>
            </div>
            {notices.length > 0 && (
              <ul className="mt-12 space-y-3 border-t border-white/10 pt-8 text-[15px] leading-snug text-white/70">
                {notices.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </Part>

          <Part id="extras" title="A gente cuida do resto da viagem">
            {extras}
          </Part>
        </div>

        <aside id="reservar" className="lux-dark lux-booking scroll-mt-[calc(var(--store-top,76px)+24px)] lg:sticky lg:top-[calc(var(--store-top,76px)+24px)] lg:self-start">
          {booking}
        </aside>
      </div>

      {map && (
        <section className="pt-28 sm:pt-44">
          <div className={WRAP}>
            <h2 className="lux-serif text-[clamp(2.2rem,5vw,4.75rem)] leading-[1.02]">{place || "Onde fica"}</h2>
            {hc && hc.pois.length > 0 && (
              <ul className="mt-12 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4">
                {hc.pois.map((poi) => (
                  <li key={poi.key} className="border-t border-white/15 pt-4">
                    <p className="text-[14px] text-white/60">{poi.name}</p>
                    <p className="lux-serif mt-1 text-[28px] tabular">{poi.minutes} min</p>
                    <p className="text-[13px] text-white/55 tabular">≈ {poi.km.toLocaleString("pt-BR")} km de carro</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-12">{map}</div>
          {hc && hc.pois.length > 0 && <p className={`${WRAP} mt-4 text-[13px] text-white/55`}>Tempo e distância estimados a partir da localização da casa; o trânsito de Orlando pode variar bastante.</p>}
        </section>
      )}

      {others.length > 0 && (
        <section className={`${WRAP} pt-28 sm:pt-44`}>
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <h2 className="lux-serif text-[clamp(2.2rem,5vw,4.75rem)] leading-[1.02]">Mais da coleção</h2>
            <Link href={`${base}/luxury`} className="lux-btn inline-flex items-center px-8 text-[15px] font-medium">
              Ver todas
            </Link>
          </div>
          <LuxCollection houses={others.map((o) => o.p)} hrefOf={(p) => hrefs.get(p.productId) ?? "#"} />
        </section>
      )}
      <div className="h-32" />
      <div className="lux-dark lux-mobile-bar">{mobileBar}</div>
    </main>
  );
}
