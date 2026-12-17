import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Bath, BedDouble, CalendarX2, CigaretteOff, Clock3, Info, MapPin, PartyPopper, PawPrint, Ruler, Thermometer, Users } from "lucide-react";
import { TrackEvent } from "../../_components/tracking";
import { VpoPrint } from "@/components/brand";
import { CountUp } from "@/components/count-up";
import { db } from "@/server/db";
import { parseProductRef, productRef } from "@/server/suppliers/refs";
import { getProductDetail, houseCalendar, houseShowcase } from "@/server/catalog";
import { km, ROOM_LABEL, ROOM_ORDER } from "@/server/suppliers/mvh/content";
import { LANDMARKS } from "@/lib/landmarks";
import { LOCAL_FEE } from "@/server/suppliers/mvh/local-fees";
import { getAdapter } from "@/server/suppliers/registry";
import type { HouseContent, ProductSummary } from "@/server/suppliers/types";
import { mediaUrl } from "@/server/media";
import { brl, date } from "@/lib/format";
import { photo } from "@/lib/images";
import { addDays, daysBetween, todayLocal } from "@/lib/tz";
import { getStore, getStorePricing, storeBase } from "../../_lib/store";
import { storeInsight } from "../../_lib/insight";
import { SupplierTag } from "../../_components/reveal";
import { parseSearch, supplierParams, toQuery } from "../../_components/search-params";
import { AddToCartForm } from "../../_components/add-to-cart";
import { PaxStepper } from "../../_components/pax-stepper";
import { PriceTag } from "../../_components/price-tag";
import { LuxHouseView } from "../../_components/lux-house";
import { HouseGallery } from "../../_components/house-gallery";
import { HouseCard, bathroomsLabel } from "../../_components/house-card";
import { HouseCalendar } from "../../_components/house-calendar";
import { HouseMap } from "../../_components/house-map";
import { FeatureIcon } from "../../_components/feature-icon";
import { FavoriteButton, ShareButton } from "../../_components/favorites";
import { ReadMore } from "../../_components/read-more";
import { ExtrasShelf } from "../../_components/extras-shelf";
import { addToCartAction, setExtraAction } from "../../actions";
import { cartExtras } from "../../_lib/store";
import { luxuryPick, luxurySet, luxuryVisit } from "@/server/luxury";
import { mediaUrls } from "@/server/media";
import { getCancellationRules } from "@/server/settings";
import { cancellationTiers } from "@/lib/cancellation";
import { houseRules, type HouseRule } from "@/lib/house-rules";
import type { Decimal } from "@/server/pricing/money";

// Consulta o conteúdo da casa e a cotação das datas na administradora; "Reservar" cota de novo.
export const maxDuration = 60;

/** Na casa Luxury a galeria começa por dentro e a fachada fica para o fim. */
const LUX_ORDER = ["living", "kitchen", "bedroom", "bathroom", "pool", "fun", "resort", "outside", "other", "info"];

const usd = (v: number) => `US$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Fatias do total em reais, com os centavos fechando exatamente no valor cobrado. */
function priceParts(total: Decimal, parts: { key: string; label: string; share: number }[]) {
  const values = parts.map((b) => ({ ...b, value: total.mul(b.share).toDecimalPlaces(2) }));
  const rest = total.minus(values.reduce((a, b) => a.plus(b.value), total.mul(0)));
  return values.map((b, i) => ({ ...b, value: (i === 0 ? b.value.plus(rest) : b.value).toFixed(2) }));
}

const RULE_ICON: Record<HouseRule["key"], React.ReactNode> = { horario: <Clock3 />, hospedes: <Users />, fumo: <CigaretteOff />, animais: <PawPrint />, festas: <PartyPopper />, ar: <Thermometer /> };

function Fact({ n, label, icon }: { n: string; label: string; icon: React.ReactNode }) {
  return (
    <div className="border-l border-line pl-5 first:border-l-0 first:pl-0">
      <p className="flex items-center gap-2 text-muted">{icon}</p>
      <p className="mt-3 text-[clamp(2rem,3.6vw,3.2rem)] font-light leading-none tracking-[-0.05em] text-ink tabular">
        <CountUp text={n} duration={1100} />
      </p>
      <p className="mt-2 text-[13px] text-muted">{label}</p>
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-accent-ink">{children}</p>;
}

/** Abertura da descrição, escrita com os dados da casa. */
function aboutHouse(h: NonNullable<ProductSummary["house"]>, hc: HouseContent | null): string {
  const has = (k: string) => hc?.features.some((f) => f.key === k);
  const park = hc?.pois.length ? [...hc.pois].sort((a, b) => a.minutes - b.minutes)[0] : null;
  const extra = [h.privatePool ? "piscina privativa" : null, has("spa") || h.spa ? "spa" : null, has("games") || h.gameRoom ? "sala de jogos" : null].filter((x): x is string => !!x);
  const list = extra.length > 1 ? `${extra.slice(0, -1).join(", ")} e ${extra.at(-1)}` : extra[0];
  return [
    `${h.type ?? "Casa"} com ${h.bedrooms} ${h.bedrooms === 1 ? "quarto" : "quartos"} e ${bathroomsLabel(h.bathrooms)}, para até ${h.maxGuests} hóspedes${h.community ? `, em ${h.community}` : ""}.`,
    list ? `Tem ${list}.` : null,
    "A cozinha é completa, e a casa é só da sua família durante toda a estadia.",
    park ? `Fica a cerca de ${park.minutes} minutos de carro de ${park.name}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Primeiro período livre de `nights` noites a partir de `from` (sugestão quando o cliente ainda não escolheu as datas). */
function suggest(days: { date: string; available: boolean; minStay: number | null }[], from: string, nights: number) {
  const free = new Set(days.filter((d) => d.available).map((d) => d.date));
  for (const d of days) {
    if (d.date < from || !free.has(d.date)) continue;
    const n = Math.max(nights, d.minStay ?? 1);
    let ok = true;
    for (let i = 0; i < n && ok; i++) ok = free.has(addDays(d.date, i));
    if (ok) return { checkin: d.date, checkout: addDays(d.date, n) };
  }
  return null;
}

/** Título da aba e prévia do link: vem do cadastro em cache (não cota de novo). */
export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }) {
  const t = parseProductRef((await params).ref);
  if (!t) return {};
  const a = getAdapter(t.supplierCode);
  const s = a.showcase ? (await a.showcase().catch(() => [])).find((x) => x.productId === t.productId) : null;
  if (!s) return { title: "Casa" };
  const h = s.house;
  const description = [h?.community, h ? `${h.bedrooms} quartos, até ${h.maxGuests} hóspedes${h.privatePool ? ", piscina privativa" : ""}` : null].filter(Boolean).join(" · ");
  // casa Luxury: o link compartilhado também mostra a parte de dentro
  const cover = ((await luxurySet(db))(t.supplierCode, t.productId) ? luxuryPick(t.productId)?.photos[0] : null) ?? s.imageUrl;
  return { title: s.title, description, openGraph: { title: s.title, description, images: cover ? [mediaUrl(cover)!] : [] } };
}

export default async function HouseDetail({ params, searchParams }: { params: Promise<{ slug: string; ref: string }>; searchParams: Promise<Record<string, string>> }) {
  const { slug, ref } = await params;
  const target = parseProductRef(ref);
  if (!target) notFound();
  const { supplierCode: supplier, productId } = target;
  const store = await getStore(slug);
  const sb = await storeBase(store);
  const sp = await searchParams;
  const today = todayLocal();
  const [ctx, reveal, days] = await Promise.all([getStorePricing(store.id), storeInsight(store.id), houseCalendar(supplier, productId, addDays(today, 1), addDays(today, 240))]);
  const parsed = parseSearch(sp);
  const chosen = !!(sp.checkin && sp.checkout);
  // sem datas: sugere o primeiro período livre de 7 noites daqui a ~3 semanas (o calendário deixa trocar)
  const sug = chosen ? null : suggest(days, addDays(today, 21), 7);
  const d = { ...parsed.d, ...(sug ?? (chosen ? {} : { checkout: addDays(parsed.d.checkin, 7) })) };
  const p = await getProductDetail(db, ctx, supplier, productId, supplierParams(d, "houses"), { reveal }).catch((e) => {
    console.error(`[casa] ${supplier}/${productId}:`, e);
    return null;
  });
  if (!p || p.category !== "HOUSES") notFound();

  const hc = p.houseContent ?? null;
  const h = p.house;
  const o = p.options[0];
  const nights = daysBetween(d.checkin, d.checkout);
  const adultRule = p.paxRules.find((r) => r.type === "ADULT");
  const childRule = p.paxRules.find((r) => r.type === "CHILD");
  const self = `${sb}/casas/${ref}`;
  const cancel = o?.attributes?.find((a) => a.label === "Cancelamento");
  const [isLuxury, extras, tiers] = await Promise.all([luxurySet(db).then((f) => f(supplier, productId)), cartExtras(store), getCancellationRules(db).then(cancellationTiers)]);
  const capacity = adultRule?.max ?? h?.maxGuests ?? 0;
  const guests = d.adultos + d.criancas;
  const tooMany = capacity > 0 && guests > capacity;
  const available = !!o?.available && !!o.price;
  const localFees = o?.notes?.filter((n) => n.startsWith(LOCAL_FEE)) ?? [];
  const reason = !o?.available && !tooMany ? (o?.notes?.find((n) => !/^Já inclui/.test(n)) ?? "A casa não está disponível para estas datas.") : null;
  const keepPax = { adultos: String(d.adultos), criancas: String(d.criancas) };
  const q = toQuery({ checkin: d.checkin, checkout: d.checkout, adultos: d.adultos, criancas: d.criancas });

  const photos = hc?.photos.length ? hc.photos : (p.gallery?.length ? p.gallery : [p.imageUrl ?? photo("villaPool", 1800)]).map((url) => ({ url, caption: null, room: "other" }));
  const floors = hc ? [...new Set(hc.bedrooms.map((b) => b.floor ?? ""))] : [];
  const rules = houseRules({ checkIn: hc?.rules.checkIn, checkOut: hc?.rules.checkOut, maxGuests: capacity || null });
  const about = h ? aboutHouse(h, hc) : null;
  const themes = hc ? hc.bedrooms.filter((b) => b.theme).map((b) => b.theme!) : [];
  // no tour de fotos, ao lado dos quartos: as camas de cada um
  const galleryNotes: Record<string, string[]> = hc?.bedrooms.length
    ? { bedroom: hc.bedrooms.map((b) => `${b.name}: ${b.beds}${b.privateBath ? ", banheiro próprio" : ""}${b.theme ? `, tema ${b.theme}` : ""}`) }
    : {};

  // casas parecidas (vitrine: rápido, sem cotar): primeiro do mesmo condomínio, depois as mais
  // perto com tamanho parecido; piscina conta ponto
  const others = h
    ? (await houseShowcase(db, ctx).catch(() => []))
        .filter((x) => x.productId !== productId && x.house && (!isLuxury || x.luxury))
        .map((x) => {
          const o = x.house!;
          const same = !!h.community && o.community === h.community;
          const dist = h.coordinates && o.coordinates ? km(h.coordinates, o.coordinates) : 50;
          const score = (same ? 0 : 100) + Math.min(dist, 60) * 2 + Math.abs(o.bedrooms - h.bedrooms) * 12 + (o.privatePool === h.privatePool ? 0 : 25);
          return { x, same, score };
        })
        .sort((a, b) => a.score - b.score)
        .slice(0, isLuxury ? 4 : 6)
    : [];
  const allSame = others.length > 0 && others.every((o) => o.same);

  const houseHref = (x: ProductSummary) => `${sb}/casas/${productRef(x.supplierCode, x.productId)}${chosen ? `?${q}` : ""}`;
  const shelf = <ExtrasShelf initial={extras} action={setExtraAction.bind(null, slug)} pool={h?.privatePool ?? true} />;
  const calendar = days.length ? (
      <HouseCalendar days={days} checkin={d.checkin} checkout={d.checkout} href={self} keep={keepPax} minNights={hc?.rules.minNights ?? 1} />
    ) : (
      <p className="text-[15px] text-muted">O calendário desta casa não respondeu agora. Use as datas no painel de reserva.</p>
    );
  const map = (className: string) =>
    hc?.coordinates ? (
      <HouseMap
        className={className}
        maxZoom={13}
        fitTo={["casa", "wdw", "uo", "seaworld"]}
        focusId="casa"
        points={[
          { id: "casa", kind: "house", lat: hc.coordinates.lat, lng: hc.coordinates.lng, label: "A casa", pin: true },
          ...LANDMARKS.map((l) => ({ id: l.key, kind: "poi" as const, lat: l.lat, lng: l.lng, label: l.short, icon: l.icon, group: l.group, minZoom: l.minZoom, maxZoom: l.maxZoom, showLabel: l.label })),
        ]}
      />
    ) : null;
  const notices = hc
    ? [
      hc.rules.poolHeat ? (hc.rules.poolHeat.included ? "Aquecimento da piscina incluso no preço." : `Aquecimento da piscina opcional: ${usd(hc.rules.poolHeat.dailyUsd)} por dia${hc.rules.poolHeat.minDays > 1 ? `, mínimo de ${hc.rules.poolHeat.minDays} dias seguidos` : ""}, contratado à parte.`) : null,
      hc.rules.depositUsd ? `Caução de ${usd(hc.rules.depositUsd)}, devolvida depois da estadia.` : null,
      hc.rules.minNights > 1 ? `Estadia mínima de ${hc.rules.minNights} noites.` : null,
      ...hc.notices,
    ]
      .filter((x): x is string => !!x)
    : [];
  const booking = (
    <div data-enter style={{ "--d": "200ms" } as React.CSSProperties} className="relative overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_40px_100px_-50px_rgba(11,11,12,0.45)] ring-1 ring-black/[0.06] sm:p-8">
      <VpoPrint className="pointer-events-none absolute -right-10 -top-10 h-40 w-auto opacity-[0.08]" />
      <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-muted">{chosen ? "Sua estadia" : "Datas sugeridas"}</p>
      <a href="#datas" className="group mt-4 grid grid-cols-2 overflow-hidden rounded-2xl ring-1 ring-inset ring-black/10 transition hover:ring-black/30">
        <span className="border-r border-black/10 px-4 py-3">
          <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Check-in</span>
          <span className="mt-0.5 block text-[15px] font-medium text-ink">{date(d.checkin)}</span>
        </span>
        <span className="px-4 py-3">
          <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Check-out</span>
          <span className="mt-0.5 block text-[15px] font-medium text-ink">{date(d.checkout)}</span>
        </span>
      </a>
      <a href="#datas" className="vpo-link mt-2 inline-block text-[12px] text-muted">
        {chosen ? "Trocar datas no calendário" : "Escolher outras datas no calendário"}
      </a>

      <div className="mt-6 space-y-5">
        <SupplierTag name={o?.revealSupplier} className="mb-3" />
        {available && o.price ? (
          <>
            <PriceTag pix={o.price.pix} plan={o.price.plan} commission={o.price.commission} note={`${nights} noite${nights > 1 ? "s" : ""}${nights > 1 ? ` · ≈ ${brl(Number(o.price.pix.div(nights).toFixed(0)))}/noite` : ""}`} />
            {localFees.length ? (
              localFees.map((n) => (
                <p key={n} className="rounded-2xl bg-amber-50 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-amber-900">
                  {n}
                </p>
              ))
            ) : (
              <>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[13px] font-semibold text-emerald-800">
                  <BadgeCheck className="h-4 w-4" /> Preço com tudo incluído
                </p>
                <p className="!mt-2 text-[12px] text-muted">Taxas e impostos já estão no total.</p>
              </>
            )}
            {hc?.breakdown && hc.breakdown.length > 1 && (
              <details className="group !mt-3 text-[13px]">
                <summary className="vpo-link inline cursor-pointer list-none text-muted hover:text-ink">
                  <span className="group-open:hidden">Ver detalhes do preço</span>
                  <span className="hidden group-open:inline">Esconder detalhes</span>
                </summary>
                <ul className="mt-3 space-y-1.5">
                  {priceParts(o.price.pix, hc.breakdown).map((b) => (
                    <li key={b.key} className="flex items-center justify-between gap-3">
                      <span className="text-ink/75">{b.label}</span>
                      <span className="text-ink tabular">{brl(b.value)}</span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-3 border-t border-line pt-2 font-semibold text-ink">
                    <span>Total no Pix</span>
                    <span className="tabular">{brl(o.price.pix)}</span>
                  </li>
                </ul>
              </details>
            )}
          </>
        ) : tooMany ? (
          <div className="flex gap-3 rounded-2xl bg-amber-50 px-4 py-3.5 text-sm text-amber-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Esta casa acomoda até <strong>{capacity} hóspedes</strong> e a busca tem {guests}. Ajuste os hóspedes abaixo ou escolha uma casa maior.
            </p>
          </div>
        ) : (
          <div className="flex gap-3 rounded-2xl bg-amber-50 px-4 py-3.5 text-sm text-amber-950">
            <CalendarX2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{reason}</p>
          </div>
        )}

        {available && (tiers.length > 0 || cancel) && (
          <p className="text-[13px] leading-relaxed text-muted">
            <span className="font-medium text-ink">Cancelamento: </span>
            {tiers.length > 0 ? `${tiers[0].when}, ${tiers[0].what}. ` : `${cancel!.value}. `}
            <Link href={`${sb}/cancelamento`} className="vpo-link text-ink">
              Ver regras
            </Link>
          </p>
        )}

        {o && (available || tooMany) && (
          <AddToCartForm
            action={addToCartAction.bind(null, slug)}
            label="Reservar esta casa"
            buttonClassName="mt-5 h-14 w-full rounded-full text-[15px]"
            hidden={{ ref: productRef(supplier, productId), optionId: o.optionId, checkIn: d.checkin, checkOut: d.checkout, destino: p.destination || d.destino }}
          >
            <div className="rounded-2xl bg-[#f6f4f1] px-4 py-1 [&_button]:bg-white">
              <PaxStepper name="adults" label="Adultos" min={1} max={adultRule?.max ?? 12} defaultValue={Math.min(Math.max(1, d.adultos), adultRule?.max ?? 12)} />
              <PaxStepper name="children" label="Crianças" hint={childRule?.hint} min={0} max={childRule?.max ?? 10} defaultValue={Math.min(d.criancas, childRule?.max ?? 10)} />
            </div>
            {capacity > 0 && <p className="mt-2 text-[12px] text-muted">Até {capacity} hóspedes, contando adultos e crianças.</p>}
          </AddToCartForm>
        )}
        <p className="text-[12px] leading-relaxed text-muted">Ao reservar, conferimos de novo a disponibilidade. O total mostrado é o que você paga.</p>
      </div>
    </div>
  );
  const mobileBar = (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] bg-white/90 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 leading-tight">
          {available && o.price ? (
            <>
              <p className="text-[17px] font-semibold tracking-[-0.02em] text-ink tabular">
                {brl(o.price.pix)} <span className="text-[11px] font-medium text-accent-ink">no Pix</span>
              </p>
              <p className="truncate text-[12px] text-muted">
                {date(d.checkin)} a {date(d.checkout)} · {nights} noites
              </p>
            </>
          ) : (
            <p className="text-[14px] text-muted">Escolha as datas</p>
          )}
        </div>
        <a href={available ? "#reservar" : "#datas"} className="inline-flex h-12 shrink-0 items-center rounded-full bg-accent px-6 text-[14px] font-semibold text-accent-fg">
          {available ? "Reservar" : "Ver datas"}
        </a>
      </div>
    </div>
  );
  const details =
    hc && hc.text.length > 0 ? (
    <div className="mt-8 space-y-7">
      {hc.text.map((b, i) => (
        <div key={i}>
          {b.title && <h3 className="text-[16px] font-semibold text-ink">{b.title}</h3>}
          <ul className={`${b.title ? "mt-2.5" : ""} max-w-3xl list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-ink/75 marker:text-accent`}>
            {b.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
    ) : null;

  if (isLuxury) {
    const pick = luxuryPick(productId);
    const visit = luxuryVisit(productId, photos);
    return (
      <>
        <TrackEvent name="view_item" params={{ name: p.title, category: "Casas", value: o?.price ? Number(o.price.pix) : undefined }} />
        <LuxHouseView
          base={sb}
          houseRef={ref}
          title={p.title}
          line={pick?.line ?? null}
          slides={pick ? mediaUrls(pick.photos)! : visit.map((v) => v.url)}
          photoCount={photos.length}
          house={h ?? null}
          content={hc}
          about={about}
          price={available && o?.price ? { total: brl(o.price.pix), when: `${date(d.checkin)} a ${date(d.checkout)}, ${nights} noites` } : null}
          datesTitle={chosen ? "Suas datas" : sug ? "Primeiras datas livres" : "Escolha as datas"}
          gallery={<HouseGallery photos={photos} title={p.title} rooms={ROOM_LABEL} order={LUX_ORDER} notes={galleryNotes} visit={visit} />}
          details={details}
          calendar={calendar}
          map={map("h-[420px] sm:h-[560px] !rounded-none")}
          tiers={tiers}
          cancelNote={cancel ? `${cancel.value}.` : "A regra desta reserva aparece antes do pagamento."}
          rules={rules.map((r) => r.short)}
          notices={notices}
          extras={shelf}
          booking={booking}
          mobileBar={mobileBar}
          others={others.map(({ x }) => ({ p: x, href: houseHref(x) }))}
        />
      </>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-5 pt-8 max-lg:pb-20 sm:px-10 sm:pt-10">
      <TrackEvent name="view_item" params={{ name: p.title, category: "Casas", value: o?.price ? Number(o.price.pix) : undefined }} />

      <nav className="flex flex-wrap items-center gap-2 text-[13px] text-muted" aria-label="Caminho">
        <Link href={`${sb}/casas`} className="vpo-link transition hover:text-ink">
          Casas
        </Link>
        {h?.community && (
          <>
            <span aria-hidden>/</span>
            <Link href={`${sb}/casas?condominio=${encodeURIComponent(h.community)}`} className="vpo-link transition hover:text-ink">
              {h.community}
            </Link>
          </>
        )}
      </nav>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p data-enter className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-medium uppercase tracking-[0.24em] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> {[h?.community, h?.place].filter(Boolean).join(" · ")}
            </span>
            {h?.type && <span>{h.type}</span>}
            {h?.code && <span className="normal-case tracking-normal text-muted/70">cód. {h.code}</span>}
          </p>
          <h1 className="mt-4 max-w-4xl text-[clamp(2.2rem,5vw,4.75rem)] font-light leading-[0.97] tracking-[-0.05em] text-ink">
            <span className="block">
              <span>{p.title}</span>
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <FavoriteButton houseRef={ref} />
          <ShareButton title={p.title} />
        </div>
      </div>

      <div className="mt-8">
        <HouseGallery photos={photos} title={p.title} rooms={ROOM_LABEL} order={ROOM_ORDER} notes={galleryNotes} />
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_420px] xl:gap-20">
        <div className="min-w-0 space-y-20">
          {h && (
            <div className={`grid gap-5 ${hc?.sqft ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`} data-rise>
              <Fact n={String(h.bedrooms)} label={h.bedrooms === 1 ? "quarto" : "quartos"} icon={<BedDouble className="h-5 w-5" strokeWidth={1.6} />} />
              <Fact n={bathroomsLabel(h.bathrooms).split(" ")[0]} label={h.bathrooms > 1 ? "banheiros" : "banheiro"} icon={<Bath className="h-5 w-5" strokeWidth={1.6} />} />
              <Fact n={String(h.maxGuests)} label="hóspedes" icon={<Users className="h-5 w-5" strokeWidth={1.6} />} />
              {hc?.sqft ? <Fact n={`${Math.round(hc.sqft * 0.0929).toLocaleString("pt-BR")} m²`} label="de casa" icon={<Ruler className="h-5 w-5" strokeWidth={1.6} />} /> : null}
            </div>
          )}

          {about && (
            <section data-rise>
              <Eyebrow>Sobre a casa</Eyebrow>
              <div className="mt-6">
                {hc && hc.text.length > 0 ? (
                  <ReadMore>
                    <p className="max-w-3xl text-[17px] leading-relaxed text-ink/85">{about}</p>
                    {details}
                  </ReadMore>
                ) : (
                  <p className="max-w-3xl text-[17px] leading-relaxed text-ink/85">{about}</p>
                )}
              </div>
            </section>
          )}

          {hc && hc.features.length > 0 && (
            <section data-rise>
              <Eyebrow>O que a casa tem</Eyebrow>
              <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-5">
                {hc.features.map((f) => (
                  <li key={f.key} className="flex items-center gap-2.5 text-[14px] leading-snug text-ink sm:gap-3 sm:text-[15px]">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-2xl sm:h-10 sm:w-10 ${["pool", "spa", "games", "themed", "cinema"].includes(f.key) ? "bg-accent/12 text-accent-ink" : "bg-white text-ink ring-1 ring-black/[0.06]"}`}>
                      <FeatureIcon k={f.key} />
                    </span>
                    {f.label}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {hc && hc.bedrooms.length > 0 && (
            <section data-rise>
              <Eyebrow>Os quartos</Eyebrow>
              <h2 className="mt-4 text-[clamp(1.8rem,3vw,2.6rem)] font-light leading-[1.05] tracking-[-0.04em]">
                {hc.bedrooms.filter((b) => b.privateBath).length > 0 ? `${hc.bedrooms.length} quartos, ${hc.bedrooms.filter((b) => b.privateBath).length} com banheiro próprio.` : `${hc.bedrooms.length} quartos.`}
                {themes.length > 0 && <span className="text-muted"> Com quarto temático: {[...new Set(themes)].slice(0, 3).join(", ")}.</span>}
              </h2>
              <div className="mt-8 space-y-8">
                {floors.map((fl) => (
                  <div key={fl}>
                    {floors.length > 1 && fl && <p className="mb-3 text-[13px] font-medium text-muted">{fl}</p>}
                    <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-3">
                      {hc.bedrooms
                        .filter((b) => (b.floor ?? "") === fl)
                        .map((b) => (
                          <div key={b.name} className={`relative w-[72%] shrink-0 snap-start overflow-hidden rounded-[1.5rem] p-5 transition duration-500 hover:-translate-y-1 sm:w-auto ${b.theme ? "bg-ink text-white" : "bg-white ring-1 ring-black/[0.06]"}`}>
                            {b.theme && <VpoPrint className="pointer-events-none absolute -right-6 -top-6 h-24 w-auto opacity-25" />}
                            <BedDouble className={`h-6 w-6 ${b.theme ? "text-accent" : "text-ink/60"}`} strokeWidth={1.5} />
                            <p className={`mt-5 text-[13px] ${b.theme ? "text-white/55" : "text-muted"}`}>{b.name}</p>
                            <p className="mt-1 text-[17px] leading-snug">{b.beds}</p>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {b.privateBath && <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${b.theme ? "bg-white/10 text-white/80" : "bg-[#f6f4f1] text-ink/70"}`}>Banheiro próprio</span>}
                              {b.theme && <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-white">Tema {b.theme}</span>}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section data-rise id="datas" className="scroll-mt-28">
            <Eyebrow>Disponibilidade</Eyebrow>
            <h2 className="mt-4 text-[clamp(1.8rem,3vw,2.6rem)] font-light leading-[1.05] tracking-[-0.04em]">
              {chosen ? "Suas datas." : sug ? "Sugerimos as primeiras datas livres. Escolha as suas." : "Escolha as datas."}
            </h2>
            <div className="mt-8 rounded-[2rem] bg-white p-5 ring-1 ring-black/[0.06] sm:p-8">
              {calendar}
            </div>
          </section>

          {hc?.coordinates && (
            <section data-rise>
              <Eyebrow>Onde fica</Eyebrow>
              <h2 className="mt-4 text-[clamp(1.8rem,3vw,2.6rem)] font-light leading-[1.05] tracking-[-0.04em]">
                {h?.community ?? hc.address.city}
                {hc.address.city ? <span className="text-muted">, {hc.address.city}</span> : null}
              </h2>
              {hc.pois.length > 0 && (
                <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[1.5rem] bg-line sm:grid-cols-4">
                  {hc.pois.map((poi) => (
                    <li key={poi.key} className="bg-[#f6f4f1] p-4 sm:p-5">
                      <p className="text-[13px] text-muted">{poi.name}</p>
                      <p className="mt-1 text-[22px] font-light tracking-[-0.03em] text-ink tabular">{poi.minutes} min</p>
                      <p className="text-[12px] text-muted tabular">≈ {poi.km.toLocaleString("pt-BR")} km de carro</p>
                    </li>
                  ))}
                </ul>
              )}
              {map("mt-4 h-[380px] sm:h-[460px]")}
              {hc.pois.length > 0 && <p className="mt-3 text-[12px] text-muted">Tempo e distância estimados a partir da localização da casa; o trânsito de Orlando pode variar bastante.</p>}
            </section>
          )}

          <section data-rise>
            <Eyebrow>Bom saber</Eyebrow>
            <div className="mt-7 grid gap-4 lg:grid-cols-2">
              <div className="rounded-[1.5rem] bg-white p-6 ring-1 ring-black/[0.06]">
                <h3 className="text-[19px] font-medium tracking-[-0.02em]">Política de cancelamento</h3>
                {tiers.length > 0 ? (
                  <ul className="mt-4 space-y-3.5">
                    {tiers.map((t) => (
                      <li key={t.when} className="text-[15px] leading-snug">
                        <span className="block font-medium text-ink">{t.when.charAt(0).toUpperCase() + t.when.slice(1)}</span>
                        <span className="text-muted">{t.what.charAt(0).toUpperCase() + t.what.slice(1)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-[15px] leading-relaxed text-ink/75">{cancel ? `${cancel.value}.` : "A regra desta reserva aparece antes do pagamento."} A condição que vale é sempre a mostrada no checkout, antes de você pagar.</p>
                )}
                <Link href={`${sb}/cancelamento`} className="vpo-link mt-5 inline-block text-[14px] font-medium text-ink">
                  Ver a política completa
                </Link>
              </div>
              <div className="rounded-[1.5rem] bg-white p-6 ring-1 ring-black/[0.06]">
                <h3 className="text-[19px] font-medium tracking-[-0.02em]">Regras da casa</h3>
                <ul className="mt-4 space-y-3">
                  {rules.map((r) => (
                    <li key={r.key} className="flex gap-3 text-[15px] leading-snug text-ink/80">
                      <span className="mt-0.5 text-accent-ink [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:stroke-[1.7]">{RULE_ICON[r.key]}</span> {r.short}
                    </li>
                  ))}
                </ul>
                <Link href={`${sb}/termos#regras`} className="vpo-link mt-5 inline-block text-[14px] font-medium text-ink">
                  Ver as regras completas
                </Link>
              </div>
            </div>
            {notices.length > 0 && (
              <ul className="mt-6 space-y-3">
                {notices
                  .map((n) => (
                    <li key={n} className="flex gap-3 text-[15px] leading-snug text-ink/75">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" /> {n}
                    </li>
                  ))}
              </ul>
            )}
          </section>

          <section data-rise id="extras" className="scroll-mt-28">
            <Eyebrow>Complete a sua estadia</Eyebrow>
            <h2 className="mt-4 text-[clamp(1.8rem,3vw,2.6rem)] font-light leading-[1.05] tracking-[-0.04em]">A gente cuida do resto da viagem.</h2>
            <div className="mt-8">
              {shelf}
            </div>
          </section>
        </div>

        {/* ───────── Reserva ───────── */}
        <aside id="reservar" className="scroll-mt-[calc(var(--store-top,76px)+24px)] lg:sticky lg:top-[calc(var(--store-top,76px)+24px)] lg:self-start">
          {booking}
        </aside>
      </div>

      {mobileBar}

      {others.length > 0 && (
        <section className="relative mt-28 border-t border-line pt-16">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4" data-rise>
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-muted">Casas relacionadas</p>
              <h2 className="mt-3 text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-none tracking-[-0.045em]">
                {allSame ? `Mais casas em ${h?.community}` : "Você também pode gostar"}
              </h2>
              {!allSame && <p className="mt-3 max-w-xl text-[15px] text-muted">Do mesmo condomínio ou bem perto, com tamanho parecido.</p>}
            </div>
            <Link href={h?.community && others.some((o) => o.same) ? `${sb}/casas?condominio=${encodeURIComponent(h.community)}` : `${sb}/casas`} className="vpo-link text-[14px] font-medium text-ink">
              {h?.community && others.some((o) => o.same) ? `Todas em ${h.community} →` : "Ver todas as casas →"}
            </Link>
          </div>
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-14 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {others.map(({ x }) => (
              <div key={productRef(x.supplierCode, x.productId)} className="w-[78%] shrink-0 snap-start sm:w-auto">
                <HouseCard p={x} href={houseHref(x)} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 78vw" />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
