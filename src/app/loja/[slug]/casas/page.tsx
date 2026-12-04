import Link from "next/link";
import { db } from "@/server/db";
import { productRef } from "@/server/suppliers/refs";
import { houseShowcase, housesPending, searchCatalog } from "@/server/catalog";
import { SupplierError } from "@/server/suppliers/types";
import { Alert } from "@/components/ui";
import { VpoPrint, VpoPrintLines } from "@/components/brand";
import { brl } from "@/lib/format";
import { daysBetween } from "@/lib/tz";
import { categoryAvailable } from "../_lib/categories";
import { ComingSoon } from "../_components/coming-soon";
import { getStore, getStorePricing, storeBase } from "../_lib/store";
import { storeInsight } from "../_lib/insight";
import { LodgingSearch } from "../_components/search-forms";
import { parseSearch, supplierParams, toQuery } from "../_components/search-params";
import { HouseCard } from "../_components/house-card";
import { HouseFilters } from "../_components/house-filters";
import { HouseMapView } from "../_components/house-map-view";
import { AutoRefresh } from "../_components/auto-refresh";
import { MobileSearchToggle } from "../_components/search-toggle";
import { applyHouseFilters, communitiesOf, countBy, filtersQuery, parseHouseFilters } from "../_lib/houses";

export const metadata = { title: "Casas em Orlando" };
// Com datas: cotação de todas as casas livres no período (a administradora calcula aluguel + taxas + impostos).
export const maxDuration = 60;

const PAGE_SIZE = 24;
/** "R$ 2.405" (pino do mapa). */
const brlShort = (v: { toNumber(): number }) => `R$ ${Math.round(v.toNumber()).toLocaleString("pt-BR")}`;
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" }).replace(".", "");

export default async function HousesPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }) {
  const store = await getStore((await params).slug);
  const sb = await storeBase(store);
  if (!(await categoryAvailable("HOUSES"))) return <ComingSoon title="Casas" base={sb || "/"} />;
  const ctx = await getStorePricing(store.id);
  const reveal = await storeInsight(store.id);
  const raw = await searchParams;
  const parsed = parseSearch(raw);
  const f = parseHouseFilters(raw);
  // sem datas: vitrine com todas as casas ("a partir de … por noite"); com datas: preço total real
  const dated = !!(raw.checkin && raw.checkout);
  const d = parsed.d;
  const guests = d.adultos + d.criancas;
  const nights = dated ? daysBetween(d.checkin, d.checkout) : 0;

  let all = [] as Awaited<ReturnType<typeof houseShowcase>>;
  let pending = 0;
  let failure: string | null = null;
  if (dated) {
    const errors: { message: string | null }[] = [];
    all = await searchCatalog(db, ctx, "HOUSES", supplierParams(d, "houses"), {
      reveal,
      onError: (_c, e) => errors.push({ message: e instanceof SupplierError && !("detail" in e) ? e.message : null }),
    });
    pending = await housesPending(db, supplierParams(d, "houses"));
    if (!all.length && errors.length) failure = errors.find((e) => e.message)?.message ?? "Não conseguimos consultar as casas agora. Tente novamente em instantes.";
  } else {
    all = await houseShowcase(db, ctx);
    if (raw.adultos || raw.criancas) all = all.filter((p) => (p.house?.maxGuests ?? 0) >= guests);
  }

  const filtered = applyHouseFilters(all, f);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(pages, f.pagina);
  const shown = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const keepDates: Record<string, string> = dated ? { checkin: d.checkin, checkout: d.checkout } : {};
  if (raw.adultos || dated) keepDates.adultos = String(d.adultos);
  if (raw.criancas || dated) keepDates.criancas = String(d.criancas);
  const base = `${sb}/casas`;
  const dateQ = toQuery({ checkin: d.checkin, checkout: d.checkout, adultos: d.adultos, criancas: d.criancas });
  const pageHref = (n: number) => `${base}?${new URLSearchParams({ ...keepDates, ...filtersQuery({ ...f, pagina: n }) }).toString()}`;
  // sem datas, o link da casa abre com datas sugeridas (a página da casa mostra o calendário)
  const houseHref = (p: (typeof all)[number]) => `${base}/${productRef(p.supplierCode, p.productId)}${dated ? `?${dateQ}` : raw.adultos ? `?adultos=${d.adultos}&criancas=${d.criancas}` : ""}`;

  const comms = communitiesOf(all);
  const types = [...countBy(all, (p) => p.house?.type ?? "Casa")].sort((a, b) => b[1] - a[1]).map(([v, c]) => ({ value: v, label: v, count: c }));
  const regions = [...countBy(all, (p) => p.house?.place ?? "")].filter(([v]) => v).sort((a, b) => b[1] - a[1]).map(([v, c]) => ({ value: v, label: v, count: c }));
  const community = f.condominio ? comms.find((c) => c.name === f.condominio) : null;
  const search = <LodgingSearch action={base} d={dated ? d : { ...d, checkin: undefined, checkout: undefined }} destinations={[]} minDate={parsed.minDate} houses keep={filtersQuery({ ...f, pagina: 1 })} />;

  return (
    <main>
      {pending > 0 && <AutoRefresh seconds={8} />}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <VpoPrintLines opacity={0.22} className="pointer-events-none absolute -right-16 top-1/2 -z-10 h-[170%] w-auto -translate-y-1/2" />
        <div className={`mx-auto max-w-[1440px] px-5 sm:px-10 ${f.view === "mapa" ? "pb-6 pt-8 sm:pb-8 sm:pt-10" : "pb-10 pt-12 sm:pb-12 sm:pt-16"}`}>
          <p data-enter className="text-[12px] font-medium uppercase tracking-[0.28em] text-white/50">
            {`${filtered.length.toLocaleString("pt-BR")} casa${filtered.length === 1 ? "" : "s"}${dated ? " livres nas suas datas" : community ? ` · ${community.place}` : " de temporada"}`}
          </p>
          <h1 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] font-light leading-[0.95] tracking-[-0.05em]">
            <span className="block">
              <span>
                {community ? (
                  <span className="text-accent">{community.name}</span>
                ) : (
                  <>
                    Casas em <span className="text-accent">{f.regiao || "Orlando"}</span>
                  </>
                )}
              </span>
            </span>
          </h1>
          <p data-enter style={{ "--d": "150ms" } as React.CSSProperties} className={`mt-4 max-w-xl text-[16px] text-white/60 ${f.view === "mapa" ? "hidden" : ""}`}>
            {dated
              ? `${shortDate(d.checkin)} a ${shortDate(d.checkout)} · ${nights} noite${nights > 1 ? "s" : ""} · ${guests} hóspede${guests > 1 ? "s" : ""}. Preço total com limpeza e impostos.`
              : "Escolha as datas para ver o preço total de cada casa, com limpeza e impostos inclusos."}
          </p>
          <div className={f.view === "mapa" ? "mt-6" : "mt-8"} data-enter style={{ "--d": "220ms" } as React.CSSProperties}>
            <MobileSearchToggle summary={dated ? `${shortDate(d.checkin)} – ${shortDate(d.checkout)}` : "Escolha as datas"} detail={`${guests} hóspede${guests > 1 ? "s" : ""}`}>
              {search}
            </MobileSearchToggle>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
        <HouseFilters
          base={base}
          keep={keepDates}
          state={{ condominio: f.condominio, quartos: f.quartos, piscina: f.piscina, tipo: f.tipo, regiao: f.regiao, ordem: f.ordem, view: f.view }}
          communities={comms.map((c) => ({ value: c.name, label: c.name, count: c.count }))}
          types={types}
          regions={regions}
          total={filtered.length}
          note={
            pending > 0 ? (
              <span className="inline-flex items-center gap-2">
                <VpoPrint animate="pulse" className="h-4 w-auto" /> A administradora está calculando o preço de mais {pending} casa{pending > 1 ? "s" : ""} livre{pending > 1 ? "s" : ""}. Elas entram na lista sozinhas.
              </span>
            ) : null
          }
        />

        <div className="pt-10">
          {failure ? (
            <Alert tone="warning">{failure}</Alert>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              {pending > 0 ? <VpoPrint animate="pulse" className="h-16 w-auto" /> : <VpoPrint className="h-16 w-auto opacity-40" />}
              <p className="mt-6 text-2xl font-light tracking-[-0.03em] text-ink">{pending > 0 ? "Calculando os preços…" : "Nenhuma casa com esses filtros."}</p>
              <p className="mt-2 max-w-md text-[15px] text-muted">
                {pending > 0 ? "A administradora está cotando as casas livres nas suas datas. Esta página se atualiza sozinha." : "Tente outras datas, menos quartos ou tire algum filtro."}
              </p>
            </div>
          ) : f.view === "mapa" ? (
            <HouseMapView
              points={filtered.flatMap((p) =>
                p.house?.coordinates
                  ? [
                      {
                        id: p.productId,
                        kind: "house" as const,
                        lat: p.house.coordinates.lat,
                        lng: p.house.coordinates.lng,
                        label: p.house.fromNightly ? `${brlShort(p.price.pix)}/noite` : brlShort(p.price.pix),
                        title: p.title,
                        sub: `${p.house.bedrooms} quartos · até ${p.house.maxGuests} hóspedes${p.house.privatePool ? " · piscina" : ""}`,
                        href: houseHref(p),
                        image: p.imageUrl,
                      },
                    ]
                  : [],
              )}
              cards={Object.fromEntries(
                filtered.map((p) => [p.productId, <HouseCard key={p.productId} p={p} href={houseHref(p)} nights={dated ? nights : undefined} sizes="(min-width: 1280px) 22vw, 40vw" />]),
              )}
            />
          ) : (
            <>
              <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((p, i) => (
                  <HouseCard key={productRef(p.supplierCode, p.productId)} p={p} priority={i < 3} href={houseHref(p)} nights={dated ? nights : undefined} />
                ))}
              </div>
              {pages > 1 && (
                <nav className="mt-16 flex items-center justify-center gap-2" aria-label="Páginas">
                  {page > 1 && (
                    <Link href={pageHref(page - 1)} className="inline-flex h-11 items-center rounded-full px-5 text-[14px] font-medium ring-1 ring-inset ring-black/10 transition hover:ring-black/30">
                      ← Anteriores
                    </Link>
                  )}
                  <span className="px-4 text-[14px] text-muted tabular">
                    {page} de {pages}
                  </span>
                  {page < pages && (
                    <Link href={pageHref(page + 1)} className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-[14px] font-medium text-white transition hover:bg-ink-2">
                      Mais casas →
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
