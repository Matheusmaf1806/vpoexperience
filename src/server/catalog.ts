/** Busca e detalhe de produtos agregando fornecedores, já com o preço da loja do afiliado. */
import { recordSupplierFailure } from "@/server/monitoring";
import { eq } from "drizzle-orm";
import type { Tx } from "@/server/db";
import { suppliers, type Category } from "@/server/db/schema";
import { quoteDisplayPrice, type PricingContext } from "@/server/pricing/cart-pricing";
import { mediaUrl, mediaUrls } from "@/server/media";
import { houseCovers, houseRooms } from "@/server/house-photos";
import { insidePhotos, luxuryPick, luxurySet } from "@/server/luxury";
import { stripSupplierMentions, stripSupplierMentionsList } from "@/lib/supplier-names";
import { noEmDash } from "@/lib/text";
import { adaptersFor, getAdapter } from "@/server/suppliers/registry";
import { SupplierError, type HotelContent, type HouseContent, type OfferOption, type ProductDetail, type ProductSummary, type SearchParams } from "@/server/suppliers/types";
import type { Decimal } from "@/server/pricing/money";
import type { InstallmentPlan } from "@/server/pricing/engine";

export type DisplayPrice = { pix: Decimal; installment: Decimal; plan: InstallmentPlan; commission?: { amount: Decimal; pct: Decimal } };

/**
 * O que a loja mostra a mais para quem está logado com permissão (decidido no servidor, ver
 * storeInsight): fornecedor de cada oferta (equipe VPO) e comissão da agência (ADMIN dela).
 * Sem permissão, os campos nem entram nos dados da página.
 */
export type Reveal = { supplier: boolean; commission: boolean };
const NO_REVEAL: Reveal = { supplier: false, commission: false };
/** revealSupplier: nome do fornecedor, só quando Reveal.supplier (equipe VPO). */
export type PricedSummary = ProductSummary & { price: DisplayPrice; offers: number; revealSupplier?: string; /** Fotos reserva (a tela troca sozinha se a principal falhar). */ imageAlts?: string[]; /** Está na lista Luxury da VPO. */ luxury?: boolean; /** Fotos de dentro da casa e a frase da página Luxury. */ lux?: { photos: string[]; line: string | null; stage: number } };
export type PricedOption = OfferOption & { supplierCode: string; productId: string; price: DisplayPrice | null; revealSupplier?: string };
/** price = null quando o produto existe mas não há disponibilidade para os parâmetros (ex.: hotel lotado). */
export type PricedDetail = Omit<ProductDetail, "options"> & { price: DisplayPrice | null; options: PricedOption[] };

export async function activeSupplierCodes(tx: Tx): Promise<Set<string>> {
  const rows = await tx.select({ code: suppliers.code }).from(suppliers).where(eq(suppliers.active, true));
  return new Set(rows.map((r) => r.code));
}

function priceOf(ctx: PricingContext, s: { category: Category; supplierCode: string; productId: string }, optionId: string | null, o: Pick<OfferOption, "currency" | "lines" | "minSellPrice">, reveal: Reveal = NO_REVEAL) {
  try {
    return quoteDisplayPrice(ctx, { ...s, optionId }, o.currency, o.lines, o.minSellPrice, { commission: reveal.commission });
  } catch {
    return null;
  }
}

export async function searchCatalog(
  tx: Tx,
  ctx: PricingContext,
  category: Category,
  params: SearchParams,
  opts: { onError?: (supplierCode: string, error: unknown) => void; reveal?: Reveal } = {},
): Promise<PricedSummary[]> {
  const reveal = opts.reveal ?? NO_REVEAL;
  const active = await activeSupplierCodes(tx);
  const results = await Promise.all(
    adaptersFor(category, active).map((a) =>
      a.search(params).catch(async (e) => {
        if (!(e instanceof SupplierError)) console.error(`[busca] ${a.code}:`, e);
        else if (e.message && !/^Informe|^Escolha|^Cada quarto|^O check|^Estadias/.test(e.message)) console.warn(`[busca] ${a.code}: ${e.message}`);
        opts.onError?.(a.code, e);
        await recordSupplierFailure(tx, a.code, e, "busca");
        return [] as ProductSummary[];
      }),
    ),
  );
  const priced: PricedSummary[] = [];
  for (const s of results.flat()) {
    const price = priceOf(ctx, s, null, s, reveal);
    // sem tarifa (preço zero) não dá para vender: fica fora da vitrine e da busca
    if (price && price.pix.gt(0)) priced.push({ ...s, price, offers: 1, ...(reveal.supplier ? { revealSupplier: s.supplierName } : {}) });
  }
  // Mesmo hotel em vários fornecedores → mostra o menor preço.
  const grouped = new Map<string, PricedSummary>();
  for (const p of priced) {
    const key = p.groupKey ?? `${p.supplierCode}:${p.productId}`;
    const cur = grouped.get(key);
    if (!cur) grouped.set(key, p);
    else {
      const best = p.price.pix.lt(cur.price.pix) ? p : cur;
      grouped.set(key, { ...best, offers: cur.offers + 1 });
    }
  }
  // fotos pelo domínio da loja (o endereço original revela o fornecedor); casas com a capa escolhida
  const photos = category === "HOUSES" ? await houseExtras(tx) : (p: ProductSummary) => ({ imageUrl: mediaUrl(p.imageUrl) });
  return [...grouped.values()]
    .sort((a, b) => a.price.pix.comparedTo(b.price.pix))
    .map((p) => ({ ...p, title: noEmDash(p.title), subtitle: noEmDash(p.subtitle), location: noEmDash(p.location), ...photos(p) }));
}

export async function getProductDetail(
  tx: Tx,
  ctx: PricingContext,
  supplierCode: string,
  productId: string,
  params: SearchParams,
  opts: { reveal?: Reveal } = {},
): Promise<PricedDetail | null> {
  const reveal = opts.reveal ?? NO_REVEAL;
  const supplierLabel = (code: string) => (reveal.supplier ? { revealSupplier: getAdapter(code).name } : {});
  const rooms = await houseRooms(tx, supplierCode, productId);
  const active = await activeSupplierCodes(tx);
  if (!active.has(supplierCode)) return null;
  const adapter = getAdapter(supplierCode);
  const detail = await adapter.getProduct(productId, params).catch(async (e) => {
    await recordSupplierFailure(tx, supplierCode, e, "produto");
    throw e;
  });
  if (!detail) return null;

  let options: PricedOption[] = detail.options.map((o) => ({
    ...o,
    supplierCode,
    productId: detail.productId,
    price: priceOf(ctx, detail, o.optionId, o, reveal),
    ...supplierLabel(supplierCode),
  }));

  // Hotel vendido por outros fornecedores: junta as opções e mantém a mais barata por quarto/regime.
  if (detail.groupKey) {
    for (const other of adaptersFor(detail.category, active)) {
      if (other.code === supplierCode) continue;
      const list = await other.search({ ...params, destination: detail.destination }).catch(() => []);
      const twin = list.find((x) => x.groupKey === detail.groupKey);
      if (!twin) continue;
      const od = await other.getProduct(twin.productId, params).catch(() => null);
      if (!od) continue;
      options.push(
        ...od.options.map((o) => ({ ...o, supplierCode: other.code, productId: od.productId, price: priceOf(ctx, od, o.optionId, o, reveal), ...supplierLabel(other.code) })),
      );
    }
    const byTitle = new Map<string, PricedOption>();
    for (const o of options) {
      const cur = byTitle.get(o.title);
      if (!cur || (o.price && (!cur.price || o.price.pix.lt(cur.price.pix)))) byTitle.set(o.title, o);
    }
    options = [...byTitle.values()];
  }
  options.sort((a, b) => (a.price && b.price ? a.price.pix.comparedTo(b.price.pix) : a.price ? -1 : 1));
  const price = detail.lines.length ? priceOf(ctx, detail, null, detail, reveal) : null;
  // hospedagem/casa sem disponibilidade nas datas: a página aparece com o motivo (sem preço)
  const unavailable = options.length === 0 || options.every((o) => !o.available);
  if (!price && !((detail.category === "LODGING" || detail.category === "HOUSES" || detail.category === "TICKETS") && unavailable)) return null;
  return {
    ...detail,
    title: noEmDash(detail.title),
    subtitle: noEmDash(detail.subtitle),
    location: noEmDash(detail.location),
    description: stripSupplierMentions(detail.description),
    highlights: detail.highlights.map((h) => noEmDash(h)),
    info: detail.info.map((i) => ({ ...i, value: noEmDash(i.value) })),
    imageUrl: mediaUrl(detail.imageUrl),
    gallery: detail.gallery ? mediaUrls(detail.gallery) : undefined,
    price,
    options: options.map((o) => ({
      ...o,
      title: noEmDash(o.title),
      description: noEmDash(o.description),
      attributes: o.attributes?.map((a) => ({ ...a, value: noEmDash(a.value) })),
      notes: o.notes ? stripSupplierMentionsList(o.notes) : o.notes,
      room: o.room ? { ...o.room, photos: mediaUrls(o.room.photos), amenities: stripSupplierMentionsList(o.room.amenities) } : o.room,
    })),
    hotel: detail.hotel ? hotelForStore(detail.hotel) : detail.hotel,
    houseContent: detail.houseContent ? { ...detail.houseContent, photos: houseGallery(detail.houseContent.photos, rooms) } : detail.houseContent,
  };
}

/**
 * Fotos da casa com o ambiente lido da imagem (quando a casa já foi processada) e a capa escolhida
 * na frente; URLs pelo domínio da loja.
 */
function houseGallery(photos: HouseContent["photos"], rooms: Awaited<ReturnType<typeof houseRooms>>): HouseContent["photos"] {
  let list = photos.map((ph) => ({ ...ph, room: rooms?.rooms.get(ph.url) ?? ph.room }));
  const c = rooms?.cover ? list.findIndex((ph) => ph.url === rooms.cover) : -1;
  if (c > 0) list = [list[c], ...list.slice(0, c), ...list.slice(c + 1)];
  return list.flatMap((ph) => {
    const url = mediaUrl(ph.url);
    return url ? [{ ...ph, url }] : [];
  });
}

// ───────── Casas: vitrine sem datas, casas ainda em cotação e calendário ─────────

/** Todas as casas com a diária de referência em reais ("a partir de R$ X por noite"), já com fotos pelo domínio da loja. */
export async function houseShowcase(tx: Tx, ctx: PricingContext): Promise<PricedSummary[]> {
  const active = await activeSupplierCodes(tx);
  const lists = await Promise.all(adaptersFor("HOUSES", active).map((a) => (a.showcase ? a.showcase().catch(() => [] as ProductSummary[]) : Promise.resolve([] as ProductSummary[]))));
  return priceReference(tx, ctx, lists.flat());
}

/** Preço de referência por noite (casa sem diária de referência: preço zero + `house.noPrice`). */
async function priceReference(tx: Tx, ctx: PricingContext, list: ProductSummary[]): Promise<PricedSummary[]> {
  const photos = await houseExtras(tx);
  return list.flatMap((s) => {
    const price = priceOf(ctx, s, null, s.lines.length ? s : { ...s, lines: [{ type: "NIGHT", label: "", unitCost: "0.00", quantity: 1 }] });
    if (!price || (!price.pix.gt(0) && !s.house?.noPrice)) return [];
    return [{ ...s, price, offers: 1, title: noEmDash(s.title), ...photos(s) }];
  });
}

/** O que a lista mostra além do cadastro: fotos (com reservas) e o selo Luxury. */
async function houseExtras(tx: Tx) {
  const [covers, isLuxury] = await Promise.all([houseCovers(tx), luxurySet(tx)]);
  const photos = housePhotosFor(covers);
  return (p: ProductSummary) => {
    const luxury = isLuxury(p.supplierCode, p.productId);
    if (!luxury) return { ...photos(p), luxury };
    const pick = luxuryPick(p.productId);
    const inside = mediaUrls(pick?.photos ?? insidePhotos(covers(p.supplierCode, p.productId)?.rooms));
    return { ...photos(p), luxury, lux: { photos: inside, line: pick?.line ?? null, stage: pick?.stage ?? 0 } };
  };
}

function housePhotosFor(covers: Awaited<ReturnType<typeof houseCovers>>) {
  return (p: Pick<ProductSummary, "supplierCode" | "productId" | "imageUrl">) => {
    const e = covers(p.supplierCode, p.productId);
    const [first, ...rest] = [...new Set([e?.cover, p.imageUrl, ...(e?.alts ?? [])].filter((u): u is string => !!u))];
    return { imageUrl: mediaUrl(first), imageAlts: mediaUrls(rest.slice(0, 3)) };
  };
}

/** Foto de uma casa do carrinho (a mesma capa da lista), com as reservas. */
export async function cartPhotos(tx: Tx): Promise<(i: { supplierCode: string; productId: string; imageUrl: string | null }) => { imageUrl: string | null; imageAlts: string[] }> {
  return housePhotosFor(await houseCovers(tx));
}

/** Casas livres nas datas que ainda estão sem o total (a Master cota em segundo plano): diária de referência. */
export async function housesPending(tx: Tx, ctx: PricingContext, params: SearchParams): Promise<PricedSummary[]> {
  const active = await activeSupplierCodes(tx);
  return priceReference(tx, ctx, adaptersFor("HOUSES", active).flatMap((a) => a.pendingHouses?.(params) ?? []));
}

export async function houseCalendar(supplierCode: string, productId: string, from: string, to: string) {
  const a = getAdapter(supplierCode);
  return a.availabilityCalendar ? a.availabilityCalendar(productId, from, to).catch(() => []) : [];
}

/** Conteúdo do hotel pelo domínio da loja: fotos cifradas e textos sem o nome do fornecedor. */
function hotelForStore(h: HotelContent): HotelContent {
  return {
    ...h,
    photos: h.photos.flatMap((p) => {
      const url = mediaUrl(p.url);
      return url ? [{ url, tag: p.tag }] : [];
    }),
    about: h.about.map((a) => ({ ...a, text: stripSupplierMentions(a.text) })).filter((a) => a.text),
    amenities: h.amenities.map((g) => ({ ...g, items: stripSupplierMentionsList(g.items) })).filter((g) => g.items.length),
    roomAmenities: stripSupplierMentionsList(h.roomAmenities),
    nearby: h.nearby.filter((n) => stripSupplierMentions(n.name)).map((n) => ({ ...n, name: noEmDash(n.name) })),
    policies: h.policies.map((p) => ({ ...p, items: stripSupplierMentionsList(p.items) })).filter((p) => p.items.length),
    issues: h.issues.map((i) => ({ ...i, text: stripSupplierMentions(i.text) })).filter((i) => i.text),
  };
}
