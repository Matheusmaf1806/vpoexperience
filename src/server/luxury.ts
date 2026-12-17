/** Departamento Luxury: lista fixa de casas escolhida pela VPO (Painel › Luxury). */
import { and, eq } from "drizzle-orm";
import type { Tx } from "./db";
import { luxuryHouses } from "./db/schema";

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
