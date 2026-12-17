/** Filtros, ordenação e agrupamentos da lista de casas (puros: usados na lista, na home e nos testes). */
import type { PricedSummary } from "@/server/catalog";

export type HouseFilters = {
  condominio: string;
  quartos: number;
  banheiros: number;
  hospedes: number;
  piscina: boolean;
  jogos: boolean;
  spa: boolean;
  /** Preço por noite, em reais (0 = sem limite). */
  precoMin: number;
  precoMax: number;
  /** Número da casa ou nome da rua. */
  casa: string;
  tipo: string;
  regiao: string;
  ordem: "relevancia" | "preco" | "preco-desc" | "quartos";
  view: "grade" | "mapa";
  pagina: number;
};

const n = (v: string | undefined, min: number, max: number) => {
  const x = Math.floor(Number(v));
  return Number.isFinite(x) && x >= min && x <= max ? x : 0;
};

export function parseHouseFilters(raw: Record<string, string | undefined>): HouseFilters {
  const ordem = raw.ordem === "preco" || raw.ordem === "preco-desc" || raw.ordem === "quartos" ? raw.ordem : "relevancia";
  return {
    condominio: (raw.condominio ?? "").trim().slice(0, 80),
    quartos: n(raw.quartos_min, 1, 20),
    banheiros: n(raw.banheiros_min, 1, 20),
    hospedes: n(raw.hospedes, 1, 40),
    piscina: raw.piscina === "1",
    jogos: raw.jogos === "1",
    spa: raw.spa === "1",
    precoMin: n(raw.preco_min, 1, 999_999),
    precoMax: n(raw.preco_max, 1, 999_999),
    casa: (raw.casa ?? "").trim().slice(0, 60),
    tipo: (raw.tipo ?? "").trim().slice(0, 30),
    regiao: (raw.regiao ?? "").trim().slice(0, 40),
    ordem,
    view: raw.view === "mapa" ? "mapa" : "grade",
    pagina: Math.max(1, n(raw.pagina, 1, 999) || 1),
  };
}

/** Query dos filtros (só o que difere do padrão). */
export function filtersQuery(f: Partial<HouseFilters>): Record<string, string> {
  const q: Record<string, string> = {};
  if (f.condominio) q.condominio = f.condominio;
  if (f.quartos) q.quartos_min = String(f.quartos);
  if (f.banheiros) q.banheiros_min = String(f.banheiros);
  if (f.hospedes) q.hospedes = String(f.hospedes);
  if (f.piscina) q.piscina = "1";
  if (f.jogos) q.jogos = "1";
  if (f.spa) q.spa = "1";
  if (f.precoMin) q.preco_min = String(f.precoMin);
  if (f.precoMax) q.preco_max = String(f.precoMax);
  if (f.casa) q.casa = f.casa;
  if (f.tipo) q.tipo = f.tipo;
  if (f.regiao) q.regiao = f.regiao;
  if (f.ordem && f.ordem !== "relevancia") q.ordem = f.ordem;
  if (f.view === "mapa") q.view = "mapa";
  if (f.pagina && f.pagina > 1) q.pagina = String(f.pagina);
  return q;
}

/** Casa "boa de vitrine": piscina, tamanho de família, foto. Usado na ordem padrão. */
function score(p: PricedSummary): number {
  const h = p.house;
  if (!h) return 0;
  return (h.privatePool ? 30 : 0) + Math.min(h.bedrooms, 8) * 4 + (p.imageUrl ? 10 : -50) + (h.type === "Casa" ? 6 : 0) + (h.place === "Orlando" ? 5 : 0);
}

const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Busca por número da casa ou rua ("6091", "Coral", "1001 breezy"): todas as palavras no endereço ou no código. */
export function matchesHouse(p: PricedSummary, query: string): boolean {
  const words = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return true;
  const where = fold(`${p.house?.street ?? ""} ${p.house?.code ?? ""}`).split(/[^a-z0-9]+/);
  // número bate inteiro (6091 não acha 16091); nome da rua pode ser o começo da palavra
  return words.every((w) => where.some((x) => (/^\d+$/.test(w) ? x === w : x.startsWith(w))));
}

/** Preço por noite em reais (na vitrine, a diária de referência; com datas, o total dividido pelas noites). */
export function nightly(p: PricedSummary, nights: number): number | null {
  if (p.house?.noPrice) return null;
  const v = Number(p.price.pix.toString());
  return p.house?.fromNightly ? v : v / Math.max(1, nights);
}

/** Casas sem o total das datas (ou sem preço) ficam depois das que já têm. */
const late = (p: PricedSummary) => (p.house?.pricing ? 1 : 0) + (p.house?.noPrice ? 2 : 0);

export function applyHouseFilters(list: PricedSummary[], f: HouseFilters, nights = 1): PricedSummary[] {
  const out = list.filter((p) => {
    const h = p.house;
    if (!h) return false;
    if (f.condominio && (h.community ?? "") !== f.condominio) return false;
    if (f.quartos && h.bedrooms < f.quartos) return false;
    if (f.banheiros && h.bathrooms < f.banheiros) return false;
    if (f.jogos && !h.gameRoom) return false;
    if (f.spa && !h.spa) return false;
    if (f.casa && !matchesHouse(p, f.casa)) return false;
    if (f.precoMin || f.precoMax) {
      const v = nightly(p, nights);
      if (v === null || (f.precoMin && v < f.precoMin) || (f.precoMax && v > f.precoMax)) return false;
    }
    if (f.hospedes && h.maxGuests < f.hospedes) return false;
    if (f.piscina && !h.privatePool) return false;
    if (f.tipo && h.type !== f.tipo) return false;
    if (f.regiao && h.place !== f.regiao) return false;
    return true;
  });
  return out.sort((a, b) =>
    late(a) !== late(b)
      ? late(a) - late(b)
      : f.ordem === "preco"
      ? a.price.pix.comparedTo(b.price.pix)
      : f.ordem === "preco-desc"
        ? b.price.pix.comparedTo(a.price.pix)
        : f.ordem === "quartos"
          ? (b.house?.bedrooms ?? 0) - (a.house?.bedrooms ?? 0) || a.price.pix.comparedTo(b.price.pix)
          : score(b) - score(a) || a.price.pix.comparedTo(b.price.pix),
  );
}

export type Community = { name: string; count: number; pool: number; min: PricedSummary["price"]["pix"]; cover: string | null; covers: string[]; place: string; maxBedrooms: number };

/** Condomínios com quantas casas, a menor diária e uma foto de capa (a fachada da casa mais bem colocada). */
export function communitiesOf(list: PricedSummary[]): Community[] {
  const map = new Map<string, Community & { best: number }>();
  for (const p of list) {
    const name = p.house?.community;
    if (!name) continue;
    const s = score(p);
    const cur = map.get(name);
    if (!cur) {
      map.set(name, { name, count: 1, pool: p.house?.privatePool ? 1 : 0, min: p.price.pix, cover: p.imageUrl ?? null, covers: p.imageAlts ?? [], place: p.house?.place ?? "", maxBedrooms: p.house?.bedrooms ?? 0, best: s });
      continue;
    }
    cur.count++;
    if (p.house?.privatePool) cur.pool++;
    if (!p.house?.noPrice && (cur.min.lte(0) || p.price.pix.lt(cur.min))) cur.min = p.price.pix;
    cur.maxBedrooms = Math.max(cur.maxBedrooms, p.house?.bedrooms ?? 0);
    if (s > cur.best && p.imageUrl) {
      cur.best = s;
      cur.cover = p.imageUrl;
      cur.covers = p.imageAlts ?? [];
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count).map(({ best: _b, ...c }) => c);
}

export function countBy<T>(list: PricedSummary[], key: (p: PricedSummary) => T): Map<T, number> {
  const m = new Map<T, number>();
  for (const p of list) m.set(key(p), (m.get(key(p)) ?? 0) + 1);
  return m;
}

export type Facet = { value: string; label: string; count: number };

/**
 * Opções dos filtros com a contagem do que realmente aparece: cada filtro conta as casas que passam
 * por todos os OUTROS filtros já escolhidos (escolher "Storey Lake (12)" mostra 12 casas).
 */
export function houseFacets(list: PricedSummary[], f: HouseFilters, nights = 1): { communities: Facet[]; types: Facet[]; regions: Facet[] } {
  const count = (clear: Partial<HouseFilters>, key: (p: PricedSummary) => string, selected: string): Facet[] => {
    const m = countBy(applyHouseFilters(list, { ...f, ...clear }, nights), key);
    m.delete("");
    if (selected && !m.has(selected)) m.set(selected, 0);
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v, c]) => ({ value: v, label: v, count: c }));
  };
  return {
    communities: count({ condominio: "" }, (p) => p.house?.community ?? "", f.condominio),
    types: count({ tipo: "" }, (p) => p.house?.type ?? "Casa", f.tipo),
    regions: count({ regiao: "" }, (p) => p.house?.place ?? "", f.regiao),
  };
}
