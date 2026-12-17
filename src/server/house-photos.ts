/**
 * Fotos das casas por ambiente e capas escolhidas (tabela house_photos, preenchida por
 * scripts/photo-rooms.ts). Lidas uma vez e guardadas na memória por 10 minutos.
 */
import { eq } from "drizzle-orm";
import type { Tx } from "@/server/db";
import { housePhotos } from "@/server/db/schema";
import type { HouseRoom } from "@/server/suppliers/mvh/content";

type Entry = { rooms: Map<string, HouseRoom>; cover: string | null; alts: string[] };
const TTL = 10 * 60_000;
let memo: { at: number; data: Map<string, Entry> } | null = null;
let loading: Promise<Map<string, Entry>> | null = null;

const key = (supplierCode: string, productId: string) => `${supplierCode}:${productId}`;

/** Fotos reserva, se a capa sair do ar (a Master troca as fotos): fachada, sala e quarto. */
function spares(list: { url: string; room: HouseRoom }[], cover: string | null): string[] {
  const out: string[] = [];
  for (const room of ["outside", "living", "bedroom"] as const) {
    const p = list.find((x) => x.room === room && x.url !== cover);
    if (p) out.push(p.url);
  }
  return out;
}

async function load(tx: Tx): Promise<Map<string, Entry>> {
  if (memo && Date.now() - memo.at < TTL) return memo.data;
  loading ??= (async () => {
    try {
      const rows = await tx.select({ supplierCode: housePhotos.supplierCode, productId: housePhotos.productId, photos: housePhotos.photos, cover: housePhotos.cover }).from(housePhotos);
      const data = new Map<string, Entry>();
      for (const r of rows) {
        const list = (r.photos ?? []) as { url: string; room: HouseRoom }[];
        data.set(key(r.supplierCode, r.productId), { rooms: new Map(list.map((p) => [p.url, p.room])), cover: r.cover, alts: spares(list, r.cover) });
      }
      memo = { at: Date.now(), data };
      return data;
    } catch {
      return memo?.data ?? new Map();
    } finally {
      loading = null;
    }
  })();
  return loading;
}

/** Capa (fachada) e fotos reserva de cada casa; `null` se ainda não processada. */
export async function houseCovers(tx: Tx): Promise<(supplierCode: string, productId: string) => { cover: string | null; alts: string[] } | null> {
  const data = await load(tx);
  return (s, p) => data.get(key(s, p)) ?? null;
}

/** Ambiente de cada foto de uma casa (pela URL original da Master). */
export async function houseRooms(tx: Tx, supplierCode: string, productId: string): Promise<Entry | null> {
  return (await load(tx)).get(key(supplierCode, productId)) ?? null;
}

/** Só para os testes. */
export function resetHousePhotosMemo() {
  memo = null;
}
