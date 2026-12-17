/**
 * Conteúdo das casas da Master Vacation Home em português, a partir do que a API devolve:
 *  - a descrição segue um modelo fixo da Master (topo com resort/quartos/distâncias, "DETAILS",
 *    "BEDROOM SETUP" por andar, "USEFUL INFORMATION"): viram itens, quartos e avisos estruturados;
 *  - as legendas das fotos viram ambientes (piscina, sala, quartos…);
 *  - as coordenadas dão a distância até os parques.
 * Funções puras (testadas em tests/mvh-content.test.ts).
 */
import { DISTANCE_KEYS, LANDMARKS } from "@/lib/landmarks";

export type HouseFeature = { key: string; label: string };
export type HouseBedroom = { floor: string | null; name: string; beds: string; privateBath: boolean; theme: string | null };
export type HousePoi = { key: string; name: string; km: number; minutes: number };
export type HousePhoto = { url: string; caption: string | null; room: HouseRoom };
export type HouseRoom = "pool" | "living" | "kitchen" | "bedroom" | "bathroom" | "fun" | "outside" | "resort" | "info" | "other";

export const ROOM_LABEL: Record<HouseRoom, string> = {
  pool: "Piscina e área externa",
  outside: "Fachada e vista aérea",
  living: "Salas",
  kitchen: "Cozinha e jantar",
  fun: "Diversão",
  bedroom: "Quartos",
  bathroom: "Banheiros",
  resort: "Condomínio",
  other: "Mais fotos",
  info: "Planta e avisos",
};

/** Ordem dos ambientes na galeria (de fora para dentro, como uma visita). */
export const ROOM_ORDER: HouseRoom[] = ["pool", "outside", "living", "kitchen", "fun", "bedroom", "bathroom", "resort", "other", "info"];

// ───────── Itens da casa (DETAILS) ─────────

const FEATURES: [RegExp, string, string][] = [
  [/screened[- ]in pool|private pool|heated pool|pool & spa|pool\b/i, "pool", "Piscina privativa"],
  [/pool fence|pool alarm|safety fence/i, "poolSafety", "Cerca de segurança na piscina"],
  [/\bspa\b|hot tub|jacuzzi|whirlpool/i, "spa", "Spa / hidromassagem"],
  [/game room|arcade|pool table|billiard|air hockey|foosball|pinball|ps ?[45]\b|xbox|game console|poker table/i, "games", "Sala de jogos"],
  [/themed|theme\b/i, "themed", "Ambientes temáticos"],
  [/theater|theatre|cinema/i, "cinema", "Cinema em casa"],
  [/led screen|outdoor (tv|screen)/i, "outdoorScreen", "Telão na área externa"],
  [/basketball/i, "basketball", "Basquete"],
  [/bbq|grill/i, "bbq", "Churrasqueira"],
  [/sun loungers|patio furniture|outdoor dining|lounge area|covered patio|private patio|lanai/i, "patio", "Área externa com espreguiçadeiras"],
  [/balcony/i, "balcony", "Varanda"],
  [/water view|lake view|pond view|golf view/i, "view", "Vista para o lago ou campo"],
  [/central ac|air condition/i, "ac", "Ar-condicionado central"],
  [/fully equipped kitchen|full kitchen/i, "kitchen", "Cozinha completa"],
  [/washer|dryer\b(?!s,)|laundry/i, "laundry", "Lavadora e secadora"],
  [/wi-?fi/i, "wifi", "Wi-Fi grátis"],
  [/tv in (every|each) bedroom|smart tv in each bedroom/i, "tvRooms", "TV em todos os quartos"],
  [/cable tv|roku|smart tv|flat[- ]?(screen|panel) tv|netflix/i, "tv", "Smart TV na sala"],
  [/towels|linens/i, "linens", "Toalhas e roupa de cama"],
  [/pack ?'?n ?play|high chair|crib/i, "baby", "Berço e cadeirão grátis"],
  [/hair dryer|iron(ing)? board/i, "iron", "Secador e ferro de passar"],
  [/door code|keypad|self check/i, "selfCheckin", "Entrada com senha"],
  [/gated/i, "gated", "Condomínio fechado"],
  [/workspace|work station|office desk/i, "work", "Espaço de trabalho"],
  [/garage/i, "garage", "Garagem"],
  [/elevator/i, "elevator", "Elevador"],
  [/ev charger|electric vehicle/i, "ev", "Carregador de carro elétrico"],
  [/no rear neighbors/i, "privacy", "Sem vizinhos nos fundos"],
];

export function featuresOf(lines: string[], extra: { pool?: boolean } = {}): HouseFeature[] {
  const out = new Map<string, string>();
  if (extra.pool) out.set("pool", "Piscina privativa");
  for (const raw of lines) {
    const line = raw.replace(/ /g, " ");
    if (/not (provided|included)|no access/i.test(line)) continue;
    for (const [re, key, label] of FEATURES) if (re.test(line) && !out.has(key)) out.set(key, label);
  }
  // ordem de importância (o que vende a casa primeiro)
  const order = FEATURES.map((f) => f[1]);
  return [...out].map(([key, label]) => ({ key, label })).sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

// ───────── Quartos (BEDROOM SETUP) ─────────

const BED_WORDS: [RegExp, string, string][] = [
  [/king/i, "king", "king"],
  [/queen/i, "queen", "queen"],
  [/full|double/i, "casal", "de casal"],
  [/twin|single/i, "solteiro", "solteiro"],
];

function bedWord(s: string): string {
  for (const [re, one] of BED_WORDS) if (re.test(s)) return one;
  return s.toLowerCase();
}

/** "1 King Bed" → "1 cama king"; "2 Bunk Beds (Twin Over Full)" → "2 beliches (solteiro sobre casal)". */
export function bedsPt(raw: string): string {
  const parts = raw
    .replace(/\(private\s*bathroom\)/gi, "")
    .split(/\s*\+\s*|\s*,\s*|\s+and\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const p of parts) {
    const n = Number(p.match(/^(\d+)/)?.[1] ?? 1);
    const bunk = p.match(/bunk\s*beds?\s*\(?\s*(\w+)\s*over\s*(\w+)/i);
    if (bunk) {
      out.push(`${n} beliche${n > 1 ? "s" : ""} (${bedWord(bunk[1])} sobre ${bedWord(bunk[2])})`);
      continue;
    }
    if (/sofa|sleeper|futon/i.test(p)) {
      out.push(`${n} sofá-cama`);
      continue;
    }
    if (/crib/i.test(p)) {
      out.push(`${n} berço${n > 1 ? "s" : ""}`);
      continue;
    }
    const w = BED_WORDS.find(([re]) => re.test(p));
    if (w) out.push(`${n} cama${n > 1 ? "s" : ""} ${w[2] === "solteiro" ? "de solteiro" : w[2]}`);
  }
  return out.join(" + ");
}

const THEME = /(?:[-–(]\s*)?((?:[A-Z][\w'’&.]*\s?){1,5}?)\s*(?:theme|themed)\b\)?|[-–]\s*((?:[A-Z][\w'’&.]*\s?){1,5})\s*$/;

function themeOf(rest: string): string | null {
  const cleaned = rest.replace(/\(private\s*bathroom\)/gi, "").replace(/\(?(twin|full|queen|king)\s+over\s+(twin|full|queen|king)\)?/gi, "").trim();
  const m = cleaned.match(THEME);
  let t = (m?.[1] ?? m?.[2] ?? "").trim();
  if (!t) {
    // "... (Private Bathroom) Harry Potter" → o que sobra depois das camas
    const tail = rest.split(/\)\s*/).pop()?.trim() ?? "";
    if (/^[A-Z][\w'’&. ]{2,40}$/.test(tail) && !/bed|bath/i.test(tail)) t = tail;
  }
  t = t.replace(/\s+/g, " ").replace(/^(the)\s+/i, "").replace(/\s*(theme|themed|room)$/i, "").trim();
  return t && !/bed|bath|balcony|private/i.test(t) ? t : null;
}

const FLOOR_PT: [RegExp, string][] = [
  [/first|1st|ground/i, "Térreo"],
  [/second|2nd/i, "1º andar"],
  [/third|3rd/i, "2º andar"],
  [/loft/i, "Mezanino"],
];

export function bedroomsOf(description: string): HouseBedroom[] {
  const out: HouseBedroom[] = [];
  let floor: string | null = null;
  for (const raw of description.split(/\r?\n/)) {
    const s = raw.replace(/ /g, " ").trim();
    if (!s) continue;
    if (/^[-–]?\s*[A-Z0-9 &/]*FLOOR[A-Z ]*$/.test(s) || /^[-–]?\s*LOFT\s*$/.test(s)) {
      floor = FLOOR_PT.find(([re]) => re.test(s))?.[1] ?? null;
      continue;
    }
    const m = s.match(/^(bedroom\s*\d+|master\s*(?:bed)?room|loft|living room|den)\s*[:\-–]\s*(.+)$/i);
    if (!m) continue;
    const beds = bedsPt(m[2]);
    if (!beds) continue;
    const n = m[1].match(/\d+/)?.[0];
    out.push({
      floor,
      name: n ? `Quarto ${n}` : /master/i.test(m[1]) ? "Suíte principal" : /loft/i.test(m[1]) ? "Mezanino" : "Sala",
      beds,
      privateBath: /private\s*bath/i.test(m[2]),
      theme: themeOf(m[2]),
    });
  }
  return out;
}

// ───────── Topo da descrição ─────────

export type ParsedDescription = {
  sqft: number | null;
  features: HouseFeature[];
  bedrooms: HouseBedroom[];
  /** Avisos importantes em português. */
  notices: string[];
  /** Itens do condomínio (texto original, em inglês). */
  resortAmenities: string[];
  /** Descrição original, para "ler em inglês". */
  original: string;
};

export function parseDescription(description: string | null | undefined, extra: { pool?: boolean } = {}): ParsedDescription {
  const text = (description ?? "").replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.replace(/ /g, " ").trim());
  const bullets: string[] = [];
  const resort: string[] = [];
  let section = "top";
  for (const l of lines) {
    if (!l) continue;
    if (/^[-–]?\s*[A-Z][A-Z0-9 &/']+$/.test(l) && l.length < 60) {
      section = l.replace(/^[-–]\s*/, "");
      continue;
    }
    const b = l.replace(/^[•*\-–]\s*/, "");
    if (/AMENITIES/.test(section) && l.startsWith("•")) resort.push(b);
    else if (/^(top|DETAILS|HOME FEATURES)$/.test(section)) bullets.push(b);
  }
  const sq = text.match(/([\d.,]+)\s*sq\.?\s*ft/i)?.[1]?.replace(/[.,](?=\d{3}\b)/g, "");
  const notices: string[] = [];
  if (/no access to (the )?(resort|waterpark|clubhouse)/i.test(text)) notices.push("Esta casa não dá acesso ao clube e ao parque aquático do condomínio.");
  if (/washcloths are not|just pack washcloths|washcloths are not included/i.test(text)) notices.push("Toalhas de rosto não estão incluídas.");
  if (/self-catering/i.test(text)) notices.push("A casa vem com um kit de boas-vindas; compras de mercado ficam por conta dos hóspedes.");
  if (/usps/i.test(text)) notices.push("Compras online: entregas pelo correio americano (USPS) não chegam; use UPS, FedEx ou DHL.");
  return {
    sqft: sq ? Number(sq) || null : null,
    features: featuresOf(bullets, extra),
    bedrooms: bedroomsOf(text),
    notices,
    resortAmenities: resort.slice(0, 12),
    original: text.trim(),
  };
}

// ───────── Fotos por ambiente ─────────

const ROOMS: [RegExp, HouseRoom][] = [
  [/pool|spa|lanai|patio|deck|bbq|grill|backyard|outdoor/i, "pool"],
  [/game|arcade|theater|theatre|cinema|loft|play|minions|mickey|toy story|star wars|harry|frozen|marvel/i, "fun"],
  [/bed ?room|master|suite|king|queen|twin|bunk|nursery/i, "bedroom"],
  [/bath|shower|tub/i, "bathroom"],
  [/kitchen|dining|breakfast/i, "kitchen"],
  [/living|family room|great room|sitting|foyer|lounge|den\b/i, "living"],
  [/resort|clubhouse|community|amenit|water ?park|fitness|gym|lazy river|tennis|golf/i, "resort"],
  [/exterior|front|facade|aerial|building|street|drone|entrance/i, "outside"],
];

/** Legenda útil (não é nome de arquivo nem endereço). */
export function cleanCaption(c: string | null | undefined): string | null {
  const s = (c ?? "").trim();
  if (!s || /\.(jpe?g|png|webp)$/i.test(s) || /^whatsapp/i.test(s) || /\(\d+\)$/.test(s) || /^\d|_\w*\d/.test(s) || /-.*-.*\d/.test(s)) return null;
  return s.length > 60 ? null : s;
}

export function roomOf(caption: string | null): HouseRoom {
  if (!caption) return "other";
  return ROOMS.find(([re]) => re.test(caption))?.[1] ?? "other";
}

// ───────── Ambiente pela imagem (Vision do macOS) ─────────

/** Rótulos do Vision (0 a 100) → ambiente. A ordem importa: banheiro antes de quarto, jogos antes de sala. */
/** Palavras do nome do arquivo que já dizem o cômodo (quando a administradora nomeia as fotos). */
const CAPTION_ROOMS: [RegExp, HouseRoom][] = [
  [/\b(theat(er|re)|cinema|movie|game ?room|arcade|billiards?|foosball)\b/i, "fun"],
  [/\b(bath(room)?s?|toilet|shower|powder ?room)\b/i, "bathroom"],
  [/\b(bed ?rooms?|master ?(bed|suite)|bunks?|king|queen)\b/i, "bedroom"],
  [/\b(kitchen|dining|breakfast ?nook)\b/i, "kitchen"],
  [/\b(lanai|patio|deck|spa|hot ?tub|pool|summer ?kitchen|bbq|grill)\b/i, "pool"],
  [/\b(living|family ?room|loft|lounge|great ?room)\b/i, "living"],
  [/\b(front|exterior|elevation|facade|drive ?way|garage)\b/i, "outside"],
  [/\b(laundry|washer|dryer|hallway|entry|foyer)\b/i, "other"],
];

/**
 * Cômodo de uma foto pelos rótulos do Vision (0 a 100) e pelo nome do arquivo. `sure` = decidido por um
 * sinal forte; as fotos `sure: false` podem ser corrigidas pela vizinhança (smoothRooms).
 */
export function classifyPhoto(labels: Record<string, number>, caption?: string | null): { room: HouseRoom; sure: boolean } {
  const c = (caption ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  const v = (...keys: string[]) => Math.max(0, ...keys.map((k) => labels[k] ?? 0));
  const sure = (room: HouseRoom) => ({ room, sure: true });
  const weak = (room: HouseRoom) => ({ room, sure: false });
  if (/floor ?plan|planta/i.test(c)) return sure("info");
  const doc = v("document", "screenshot", "printed_page", "text", "diagram", "blueprint");
  const inside = v("interior_room", "bedroom", "kitchen", "bathroom", "living_room", "pool", "outdoor");
  if (doc >= 18 && inside < 40) return sure("info");
  // colagens e fotos aéreas do condomínio (pelo nome do arquivo, que não seja só um número de casa)
  if (/collage|aerial|drone|clubhouse|resort|amenit|community/i.test(c) && !/^\d/.test(c) && v("bathroom", "bedroom", "bed") < 40) return sure("resort");
  const named = CAPTION_ROOMS.find(([re]) => re.test(c));
  if (named) return sure(named[1]);
  if (v("bathroom", "toilet_seat", "washbasin", "bathtub", "shower") >= 40) return sure("bathroom");
  if (v("bedroom", "bed", "bunk_bed") >= 45) return sure("bedroom");
  if (v("pool", "swimming_pool", "hot_tub", "jacuzzi") >= 40) return sure("pool");
  if (v("billiards", "foosball", "arcade", "games", "video_games", "table_tennis", "pinball", "air_hockey", "home_theater", "theater", "movie_theater", "cinema", "game_room") >= 30) return sure("fun");
  if (v("kitchen", "kitchen_countertop", "oven", "refrigerator", "stove", "microwave", "kitchen_island", "dining_room") >= 30) return sure("kitchen");
  if (v("outdoor") >= 50) return sure(v("building", "house", "driveway", "road", "roof", "lawn", "grass", "land") >= 40 ? "outside" : "pool");
  if (v("patio", "deck", "porch", "screen") >= 30) return sure("pool");
  if (v("living_room", "sofa", "fireplace") >= 40) return sure("living");
  if (v("bathroom", "toilet_seat", "washbasin", "bathtub", "shower") >= 25) return weak("bathroom");
  if (v("bedroom", "bed", "bedding") >= 30) return weak("bedroom");
  if (v("toy", "figurine", "statue") >= 20) return weak("fun");
  if (v("table") >= 45 && v("chair", "chandelier", "light") >= 25) return weak("kitchen");
  if (v("interior_room", "furniture") >= 50) return weak("living");
  return weak("other");
}

export function roomFromVision(labels: Record<string, number>, caption?: string | null): HouseRoom {
  return classifyPhoto(labels, caption).room;
}

/**
 * A Master manda as fotos em ordem de cômodo (sala, cozinha, quartos, banheiros, área externa,
 * condomínio). Uma foto duvidosa entre duas fotos certas do mesmo cômodo vira esse cômodo; e as
 * duvidosas no bloco final de fotos do condomínio viram condomínio.
 */
export function smoothRooms(items: { room: HouseRoom; sure: boolean }[]): HouseRoom[] {
  const out = items.map((x) => x.room);
  const sureAt = items.map((x, i) => (x.sure ? i : -1)).filter((i) => i >= 0);
  for (let i = 0; i < items.length; i++) {
    if (items[i].sure) continue;
    const prev = [...sureAt].reverse().find((j) => j < i);
    const next = sureAt.find((j) => j > i);
    if (prev !== undefined && next !== undefined && items[prev].room === items[next].room && items[prev].room !== "info") out[i] = items[prev].room;
  }
  // bloco final do condomínio: da primeira foto de condomínio em diante, se a maioria das certas for condomínio
  const firstResort = items.findIndex((x) => x.room === "resort" && x.sure);
  if (firstResort >= 0) {
    const tail = items.slice(firstResort).filter((x) => x.sure);
    if (tail.filter((x) => x.room === "resort").length / tail.length >= 0.6) {
      for (let i = firstResort; i < items.length; i++) if (!items[i].sure) out[i] = "resort";
    }
  }
  return out;
}

/** Assinatura dos rótulos de uma foto: a mesma foto do condomínio se repete em várias casas. */
export const labelSignature = (labels: Record<string, number>) => JSON.stringify(Object.entries(labels).sort(([a], [b]) => a.localeCompare(b)));

/** Quanto a foto parece a fachada da casa, vista da rua (garagem, porta, telhado), e não o quintal, a piscina ou a vista. */
export function facadeScore(labels: Record<string, number>): number {
  const v = (...keys: string[]) => Math.max(0, ...keys.map((k) => labels[k] ?? 0));
  if (v("outdoor") < 45) return 0;
  return (
    v("house_single", "domicile") * 1.5 + v("driveway", "garage") * 1.2 + v("building") * 0.3 + v("door", "window") * 0.3 + v("roof") * 0.4 -
    v("pool", "swimming_pool", "water", "liquid") * 1.2 - v("table", "chair", "furniture", "patio", "deck") - v("people", "animal", "statue", "art") * 0.5 - v("interior_room")
  );
}
const FACADE_MIN = 28;

/**
 * Capa da casa: a melhor foto da fachada. Sem fachada confiável, a primeira da Master que não seja
 * piscina nem planta, e por último qualquer uma. `shared` = fotos do condomínio repetidas em várias casas.
 */
export function pickCover(photos: { url: string; room: HouseRoom; labels?: Record<string, number> }[], shared: (labels: Record<string, number>) => boolean = () => false): string | null {
  if (!photos.length) return null;
  let best: { url: string; s: number } | null = null;
  for (const p of photos) {
    if (!p.labels || shared(p.labels)) continue;
    const s = facadeScore(p.labels);
    if (s >= FACADE_MIN && s > (best?.s ?? 0)) best = { url: p.url, s };
  }
  if (best) return best.url;
  const first = (...rooms: HouseRoom[]) => photos.find((p) => rooms.includes(p.room) && !(p.labels && shared(p.labels)))?.url;
  return first("outside") ?? first("living") ?? photos.find((p) => p.room !== "info" && p.room !== "pool")?.url ?? photos[0].url;
}

// ───────── Distâncias ─────────

const POIS = DISTANCE_KEYS.map((k) => LANDMARKS.find((l) => l.key === k)!);

export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Distância até os parques (só casas da região de Orlando). Em linha reta × 1,3 para aproximar a
 * estrada, e minutos de carro a ~55 km/h de média (avenidas + rodovia).
 */
export function poisNear(c: { lat: number; lng: number } | null): HousePoi[] {
  if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return [];
  if (km(c, POIS[0]) > 90) return [];
  return POIS.map((p) => {
    const road = km(c, p) * 1.3;
    return { key: p.key, name: p.name, km: Math.round(road * 10) / 10, minutes: Math.max(5, Math.round((road / 55) * 60 / 5) * 5) };
  });
}

/** Região de Orlando? (para textos e filtros) */
export function inOrlando(c: { lat: number; lng: number } | null): boolean {
  return !!c && km(c, POIS[0]) <= 90;
}

/** Tipo do imóvel em português. */
export function typeLabel(t: string | null | undefined): string {
  const s = (t ?? "").toLowerCase();
  if (s.includes("town")) return "Townhouse";
  if (s.includes("apart") || s.includes("condo")) return "Apartamento";
  if (s.includes("cabin")) return "Chalé";
  if (s.includes("villa")) return "Villa";
  return "Casa";
}

const PLACES: { name: string; lat: number; lng: number; radius: number }[] = [
  { name: "Orlando", lat: 28.3772, lng: -81.5707, radius: 75 },
  { name: "Cocoa Beach", lat: 28.3200, lng: -80.6076, radius: 40 },
  { name: "Miami", lat: 25.7617, lng: -80.1918, radius: 60 },
  { name: "Saint Augustine", lat: 29.9012, lng: -81.3124, radius: 40 },
  { name: "Tennessee", lat: 35.7796, lng: -83.5527, radius: 150 },
  { name: "Georgia", lat: 34.5, lng: -84.3, radius: 200 },
];

/** Região para o cliente, pelas coordenadas (o cadastro resumido não traz a cidade). */
export function placeOf(city: string | null | undefined, c: { lat: number; lng: number } | null): string {
  if (c) {
    const hit = PLACES.map((p) => ({ p, d: km(c, p) })).filter((x) => x.d <= x.p.radius).sort((a, b) => a.d - b.d)[0];
    if (hit) return hit.p.name;
  }
  return (city ?? "").trim() || "Flórida";
}

// ───────── Título ─────────

/** Código da casa no título da Master: "… (7104 OL)" ou "… - 16105 PF". */
export function unitCode(headline: string | null | undefined): string | null {
  const h = (headline ?? "").trim();
  return h.match(/\(([^()]{2,14})\)\s*$/)?.[1]?.trim() ?? h.match(/[-–]\s*([0-9]{2,6}\s?[A-Z]{1,3})\s*$/)?.[1]?.trim() ?? null;
}

/** "5 BD/ 4.5 BA/ Windsor Cay (16065 BW)" → "Casa de 5 quartos em Windsor Cay". */
export function titlePt(u: { property_type?: string | null; bedrooms?: unknown; community_name?: string | null; city?: string | null; headline?: string | null; name?: string | null }): string {
  const n = Math.floor(Number(u.bedrooms) || 0);
  const type = typeLabel(u.property_type);
  const where = (u.community_name ?? "").trim() || (u.city ?? "").trim();
  const head = (u.headline ?? "").toLowerCase();
  const themed = /them(e|ed)|immersive/.test(head);
  const luxury = /luxury|luxe|premium|estate|mansion/.test(head);
  const fem = type === "Casa" || type === "Villa";
  const kind = themed ? `${type} temátic${fem ? "a" : "o"}` : luxury ? `${type} de luxo` : type;
  const base = n ? `${kind} de ${n} quarto${n > 1 ? "s" : ""}` : kind;
  return where ? `${base} em ${where}` : base;
}
