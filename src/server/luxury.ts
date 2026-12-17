/** Departamento Luxury: lista fixa de casas escolhida pela VPO (Painel › Luxury). */
import { and, eq } from "drizzle-orm";
import type { Tx } from "./db";
import { luxuryHouses } from "./db/schema";
import { mediaUrl } from "./media";
import picks from "../../data/luxury-photos.json";

/** Diz se uma casa está na lista. */
export async function luxurySet(tx: Tx): Promise<(supplierCode: string, productId: string) => boolean> {
  const rows = await tx.select({ s: luxuryHouses.supplierCode, p: luxuryHouses.productId }).from(luxuryHouses);
  const set = new Set(rows.map((r) => `${r.s}:${r.p}`));
  return (s, p) => set.has(`${s}:${p}`);
}

export async function setLuxury(tx: Tx, supplierCode: string, productId: string, on: boolean) {
  if (on) await tx.insert(luxuryHouses).values({ supplierCode, productId }).onConflictDoNothing();
  else await tx.delete(luxuryHouses).where(and(eq(luxuryHouses.supplierCode, supplierCode), eq(luxuryHouses.productId, productId)));
}

/**
 * Apresentação das casas Luxury: fotos de dentro da casa escolhidas a olho (a fachada é parecida em
 * todas) e uma linha que descreve o que se vê nelas. `stage` = ordem na abertura da página; `rooms` =
 * foto de cada ambiente no passeio da página da casa, quando não é uma de `photos` (sem personagens nem piscina do condomínio).
 */
type Pick = { line: string; photos: string[]; stage?: number; rooms?: Record<string, string> };
const PICKS = picks as Record<string, Pick>;

export function luxuryPick(productId: string): Pick | null {
  return PICKS[productId] ?? null;
}

/** Casa incluída pelo painel, ainda sem escolha: sala, cozinha e quarto lidos das imagens. */
export function insidePhotos(rooms: Map<string, string> | undefined): string[] {
  if (!rooms) return [];
  const all = [...rooms];
  const of = (room: string) => all.filter(([, r]) => r === room).map(([u]) => u);
  const living = of("living");
  return [living[0], of("kitchen")[0], of("bedroom")[0], living[1]].filter((u): u is string => !!u);
}

/** Ambientes do passeio pela casa Luxury, de dentro para fora, com a foto que abre cada um. */
const VISIT = ["living", "kitchen", "bedroom", "pool", "fun"];
export function luxuryVisit(productId: string, photos: { url: string; room?: string }[]): { room: string; url: string }[] {
  const pick = luxuryPick(productId);
  const photo = (u: string | undefined) => (u ? (mediaUrl(u) ?? u) : undefined); // a galeria usa o endereço do site
  // a página já abre com a primeira sala: o passeio começa por outro ângulo, se houver
  const inOrder = (room: string, list: string[]) => (room === "living" ? [...list].reverse() : list);
  return VISIT.flatMap((room) => {
    const own = photos.filter((p) => p.room === room).map((p) => p.url);
    // casa sem escolha: a primeira foto do ambiente (salas de jogos ficam de fora, quase sempre têm personagens)
    const url = pick ? (photo(pick.rooms?.[room]) ?? inOrder(room, pick.photos).map(photo).find((u) => u && own.includes(u))) : room === "fun" ? undefined : own[0];
    return url && own.includes(url) ? [{ room, url }] : [];
  });
}
