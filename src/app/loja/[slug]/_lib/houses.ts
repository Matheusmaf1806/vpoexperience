/** Filtros, ordenação e agrupamentos da lista de casas (puros: usados na lista, na home e nos testes). */
import type { PricedSummary } from "@/server/catalog";

export type HouseFilters = {
  condominio: string;
  quartos: number;
  hospedes: number;
  piscina: boolean;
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
    hospedes: n(raw.hospedes, 1, 40),
    piscina: raw.piscina === "1",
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
  if (f.hospedes) q.hospedes = String(f.hospedes);
  if (f.piscina) q.piscina = "1";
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

export function applyHouseFilters(list: PricedSummary[], f: HouseFilters): PricedSummary[] {
  const out = list.filter((p) => {
    const h = p.house;
    if (!h) return false;
    if (f.condominio && (h.community ?? "") !== f.condominio) return false;
    if (f.quartos && h.bedrooms < f.quartos) return false;
    if (f.hospedes && h.maxGuests < f.hospedes) return false;
    if (f.piscina && !h.privatePool) return false;
    if (f.tipo && h.type !== f.tipo) return false;
    if (f.regiao && h.place !== f.regiao) return false;
    return true;
  });
  return out.sort((a, b) =>
    f.ordem === "preco"
      ? a.price.pix.comparedTo(b.price.pix)
      : f.ordem === "preco-desc"
        ? b.price.pix.comparedTo(a.price.pix)
        : f.ordem === "quartos"
          ? (b.house?.bedrooms ?? 0) - (a.house?.bedrooms ?? 0) || a.price.pix.comparedTo(b.price.pix)
          : score(b) - score(a) || a.price.pix.comparedTo(b.price.pix),
  );
}

export type Community = { name: string; count: number; pool: number; min: PricedSummary["price"]["pix"]; cover: string | null; place: string; maxBedrooms: number };

/** Condomínios com quantas casas, a menor diária e uma foto de capa (a casa com piscina mais bem colocada). */
export function communitiesOf(list: PricedSummary[]): Community[] {
  const map = new Map<string, Community & { best: number }>();
  for (const p of list) {
    const name = p.house?.community;
    if (!name) continue;
    const s = score(p);
    const cur = map.get(name);
    if (!cur) {
      map.set(name, { name, count: 1, pool: p.house?.privatePool ? 1 : 0, min: p.price.pix, cover: p.imageUrl ?? null, place: p.house?.place ?? "", maxBedrooms: p.house?.bedrooms ?? 0, best: s });
      continue;
    }
    cur.count++;
    if (p.house?.privatePool) cur.pool++;
    if (p.price.pix.lt(cur.min)) cur.min = p.price.pix;
    cur.maxBedrooms = Math.max(cur.maxBedrooms, p.house?.bedrooms ?? 0);
    if (s > cur.best && p.imageUrl) {
      cur.best = s;
      cur.cover = p.imageUrl;
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count).map(({ best: _b, ...c }) => c);
}

export function countBy<T>(list: PricedSummary[], key: (p: PricedSummary) => T): Map<T, number> {
  const m = new Map<T, number>();
  for (const p of list) m.set(key(p), (m.get(key(p)) ?? 0) + 1);
  return m;
}
