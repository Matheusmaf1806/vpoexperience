/**
 * Lista de casas com busca, filtros, grade e mapa. É a mesma em /casas (todas) e em /luxury (só a
 * curadoria da VPO), então os filtros funcionam igual nas duas.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { productRef } from "@/server/suppliers/refs";
import { houseShowcase, housesPending, searchCatalog, type PricedSummary } from "@/server/catalog";
import { SupplierError } from "@/server/suppliers/types";
import { Alert } from "@/components/ui";
import { VpoPrint, VpoPrintLines } from "@/components/brand";
import { daysBetween } from "@/lib/tz";
import { categoryAvailable } from "../_lib/categories";
import { ComingSoon } from "./coming-soon";
import { getStore, getStorePricing, storeBase } from "../_lib/store";
import { storeInsight } from "../_lib/insight";
import { parseSearch, supplierParams, toQuery } from "./search-params";
import { HouseCard } from "./house-card";
import { HouseFilters } from "./house-filters";
import { HouseMapView } from "./house-map-view";
import { HouseSearch } from "./house-search";
import { AutoRefresh } from "./auto-refresh";
import { MobileSearchToggle } from "./search-toggle";
import { LuxHouse, LuxuryView } from "./luxury-view";
import { applyHouseFilters, communitiesOf, countBy, filtersQuery, houseFacets, matchesHouse, parseHouseFilters } from "../_lib/houses";

const PAGE_SIZE = 24;
/** A seleção Luxury é curta: cabe inteira em uma página. */
const LUXURY_PAGE = 60;
/** "R$ 2.405" (pino do mapa). */
const brlShort = (v: { toNumber(): number }) => `R$ ${Math.round(v.toNumber()).toLocaleString("pt-BR")}`;
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" }).replace(".", "");
const pinLabel = (p: PricedSummary) => (p.house?.noPrice ? "Ver preço" : p.house?.fromNightly ? `${brlShort(p.price.pix)}/noite` : brlShort(p.price.pix));

export async function HouseList({ slug, raw, luxury = false }: { slug: string; raw: Record<string, string>; luxury?: boolean }) {
  const store = await getStore(slug);
  const sb = await storeBase(store);
  if (!(await categoryAvailable("HOUSES"))) return <ComingSoon title="Casas" base={sb || "/"} />;
  const ctx = await getStorePricing(store.id);
  const reveal = await storeInsight(store.id);
  const parsed = parseSearch(raw);
  const f = parseHouseFilters(raw);
  // sem datas: vitrine com todas as casas ("a partir de … por noite"); com datas: preço total real
  const dated = !!(raw.checkin && raw.checkout);
  const d = parsed.d;
  const guests = d.adultos + d.criancas;
  const nights = dated ? daysBetween(d.checkin, d.checkout) : 0;
  const base = luxury ? `${sb}/luxury` : `${sb}/casas`;

  const only = (l: PricedSummary[]) => (luxury ? l.filter((p) => p.luxury) : l);
  const showcase = await houseShowcase(db, ctx).then(only, () => [] as PricedSummary[]);
  const dateQ = toQuery({ checkin: d.checkin, checkout: d.checkout, adultos: d.adultos, criancas: d.criancas });
  // sem datas, o link da casa abre com datas sugeridas (a página da casa mostra o calendário)
  const houseHref = (p: PricedSummary) => `${sb}/casas/${productRef(p.supplierCode, p.productId)}${dated ? `?${dateQ}` : raw.adultos ? `?adultos=${d.adultos}&criancas=${d.criancas}` : ""}`;

  // busca por número ou rua que só uma casa atende: vai direto para ela
  if (f.casa) {
    const hit = showcase.filter((p) => matchesHouse(p, f.casa));
    if (hit.length === 1) redirect(houseHref(hit[0]));
  }

  let all: PricedSummary[] = [];
  let pending = 0;
  let failure: string | null = null;
  if (dated) {
    // o total é calculado aos poucos: começa pelas casas que passam nos filtros escolhidos
    const narrowed = applyHouseFilters(showcase, { ...f, precoMin: 0, precoMax: 0 });
    const search = { ...supplierParams(d, "houses"), ...(luxury || narrowed.length < showcase.length ? { priorityIds: narrowed.map((p) => p.productId) } : {}) };
    const errors: { message: string | null }[] = [];
    const priced = await searchCatalog(db, ctx, "HOUSES", search, {
      reveal,
      onError: (_c, e) => errors.push({ message: e instanceof SupplierError && !("detail" in e) ? e.message : null }),
    });
    const waiting = await housesPending(db, ctx, search);
    all = only([...priced, ...waiting]);
    if (!all.length && errors.length) failure = errors.find((e) => e.message)?.message ?? "Não conseguimos consultar as casas agora. Tente novamente em instantes.";
  } else {
    all = showcase;
    if (raw.adultos || raw.criancas) all = all.filter((p) => (p.house?.maxGuests ?? 0) >= guests);
  }

  const filtered = applyHouseFilters(all, f, nights || 1);
  pending = filtered.filter((p) => p.house?.pricing).length;
  const size = luxury ? LUXURY_PAGE : PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.min(pages, f.pagina);
  const shown = filtered.slice((page - 1) * size, page * size);

  const keepDates: Record<string, string> = dated ? { checkin: d.checkin, checkout: d.checkout } : {};
  if (raw.adultos || dated) keepDates.adultos = String(d.adultos);
  if (raw.criancas || dated) keepDates.criancas = String(d.criancas);
  const pageHref = (n: number) => `${base}?${new URLSearchParams({ ...keepDates, ...filtersQuery({ ...f, pagina: n }) }).toString()}`;

  // a contagem de cada filtro é a das casas que aparecem ao escolher (mesmas datas, hóspedes e outros filtros)
  const facets = houseFacets(all, f, nights || 1);
  const comms = communitiesOf(showcase);
  const allTypes = [...countBy(showcase, (p) => p.house?.type ?? "Casa")].sort((a, b) => b[1] - a[1]).map(([v]) => v);
  const community = f.condominio ? comms.find((c) => c.name === f.condominio) : null;
  const keep: Record<string, string> = {};
  if (f.ordem !== "relevancia") keep.ordem = f.ordem;
  if (f.view === "mapa") keep.view = "mapa";
  const search = (
    <HouseSearch
      key={JSON.stringify(raw)}
      action={base}
      base={sb}
      keep={keep}
      minDate={parsed.minDate}
      communities={comms.map((c) => ({ name: c.name, place: c.place ?? "" })).sort((a, b) => a.name.localeCompare(b.name))}
      types={allTypes}
      value={{ ...f, checkin: dated ? d.checkin : undefined, checkout: dated ? d.checkout : undefined, adultos: d.adultos, criancas: d.criancas }}
    />
  );

  const filters = (
        <HouseFilters
          base={base}
          store={sb}
          keep={keepDates}
          state={f}
          communities={facets.communities}
          types={facets.types}
          regions={facets.regions}
          allTypes={allTypes}
          total={filtered.length}
          note={
            pending > 0 ? (
              <span className="inline-flex items-center gap-2">
                <VpoPrint animate="pulse" className="h-4 w-auto" /> Calculando o preço total de mais {pending} casa{pending > 1 ? "s" : ""}. A lista se atualiza sozinha.
              </span>
            ) : null
          }
        />
  );
  const empty = (
            <div className="flex flex-col items-center py-20 text-center">
              <VpoPrint className="h-16 w-auto opacity-40" />
              <p className="mt-6 text-2xl font-light tracking-[-0.03em] text-current">{f.casa ? `Nenhuma casa encontrada para “${f.casa}”.` : "Nenhuma casa com esses filtros."}</p>
              <p className="mt-2 max-w-md text-[15px] opacity-65">{f.casa ? "Confira o número ou o nome da rua, ou tire os outros filtros." : "Tente outras datas, menos quartos ou tire algum filtro."}</p>
              <Link href={base} className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-[14px] font-medium text-white transition hover:bg-ink-2">
                Ver todas
              </Link>
            </div>
  );
  const map = f.view === "mapa" && (
            <HouseMapView
              points={filtered.flatMap((p) =>
                p.house?.coordinates
                  ? [
                      {
                        id: p.productId,
                        kind: "house" as const,
                        lat: p.house.coordinates.lat,
                        lng: p.house.coordinates.lng,
                        label: pinLabel(p),
                        title: p.title,
                        sub: `${p.house.bedrooms} quartos · até ${p.house.maxGuests} hóspedes${p.house.privatePool ? " · piscina" : ""}`,
                        href: houseHref(p),
                        image: (luxury && p.lux?.photos[0]) || p.imageUrl,
                        imageAlts: p.imageAlts,
                      },
                    ]
                  : [],
              )}
              cards={Object.fromEntries(
                filtered.map((p) => [p.productId, luxury ? <LuxHouse key={p.productId} p={p} href={houseHref(p)} nights={dated ? nights : undefined} stacked /> : <HouseCard key={p.productId} p={p} href={houseHref(p)} nights={dated ? nights : undefined} sizes="(min-width: 1280px) 22vw, 40vw" />]),
              )}
            />
  );

  if (luxury) {
    const filtering = Object.keys(filtersQuery({ ...f, pagina: 1 })).length > 0;
    return (
      <>
        {pending > 0 && <AutoRefresh seconds={8} />}
        <LuxuryView
          showcase={showcase}
          houses={shown}
          hrefOf={houseHref}
          nights={dated ? nights : undefined}
          compact={dated || filtering}
          subtitle={
            dated
              ? `${shortDate(d.checkin)} a ${shortDate(d.checkout)}, ${nights} noite${nights > 1 ? "s" : ""}, ${guests} hóspede${guests > 1 ? "s" : ""}. ${filtered.length} casa${filtered.length === 1 ? " livre" : "s livres"}, com o preço total.`
              : "As casas mais especiais da nossa seleção. Escolha as datas para ver o preço total."
          }
          search={
            <MobileSearchToggle summary={dated ? `${shortDate(d.checkin)} a ${shortDate(d.checkout)}` : "Escolha as datas"} detail={`${guests} hóspede${guests > 1 ? "s" : ""}`}>
              {search}
            </MobileSearchToggle>
          }
          filters={filters}
        >
          {failure ? <Alert tone="warning">{failure}</Alert> : filtered.length === 0 ? empty : map || undefined}
        </LuxuryView>
      </>
    );
  }

  return (
    <main>
      {pending > 0 && <AutoRefresh seconds={8} />}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <VpoPrintLines opacity={0.22} className="pointer-events-none absolute -right-16 top-1/2 -z-10 h-[170%] w-auto -translate-y-1/2" />
        <div className={`mx-auto max-w-[1440px] px-5 sm:px-10 ${f.view === "mapa" ? "pb-6 pt-8 sm:pb-8 sm:pt-10" : "pb-10 pt-12 sm:pb-12 sm:pt-16"}`}>
          <p data-enter className="text-[12px] font-medium uppercase tracking-[0.28em] text-white/50">
            {`${filtered.length.toLocaleString("pt-BR")} casa${filtered.length === 1 ? "" : "s"}${dated ? ` livre${filtered.length === 1 ? "" : "s"} nas suas datas` : community ? ` · ${community.place}` : " de temporada"}`}
          </p>
          <h1 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] font-light leading-[0.95] tracking-[-0.05em]">
            {community ? (
              <span className="text-accent">{community.name}</span>
            ) : (
              <>
                Casas em <span className="text-accent">{f.regiao || "Orlando"}</span>
              </>
            )}
          </h1>
          <p data-enter style={{ "--d": "150ms" } as React.CSSProperties} className={`mt-4 max-w-xl text-[16px] text-white/60 ${f.view === "mapa" ? "hidden" : ""}`}>
            {dated
              ? `${shortDate(d.checkin)} a ${shortDate(d.checkout)} · ${nights} noite${nights > 1 ? "s" : ""} · ${guests} hóspede${guests > 1 ? "s" : ""}. Preço com tudo incluído.`
              : "Escolha as datas para ver o preço total de cada casa, com tudo incluído."}
          </p>
          <div className={f.view === "mapa" ? "mt-6" : "mt-8"} data-enter style={{ "--d": "220ms" } as React.CSSProperties}>
            <MobileSearchToggle summary={dated ? `${shortDate(d.checkin)} a ${shortDate(d.checkout)}` : "Escolha as datas"} detail={`${guests} hóspede${guests > 1 ? "s" : ""}`}>
              {search}
            </MobileSearchToggle>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
        {filters}

        <div className="pt-10">
          {failure ? (
            <Alert tone="warning">{failure}</Alert>
          ) : filtered.length === 0 ? (
            empty
          ) : f.view === "mapa" ? (
            map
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
