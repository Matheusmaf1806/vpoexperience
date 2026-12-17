/** Casas favoritas do cliente. */
import { and, desc, eq } from "drizzle-orm";
import type { Tx } from "./db";
import { favorites } from "./db/schema";
import { productRef } from "./suppliers/refs";

const MAX = 200;

/** Referências das casas favoritas, da mais recente para a mais antiga. */
export async function favoriteRefs(tx: Tx, customerId: string): Promise<string[]> {
  const rows = await tx.select().from(favorites).where(eq(favorites.customerId, customerId)).orderBy(desc(favorites.createdAt)).limit(MAX);
  return rows.map((r) => productRef(r.supplierCode, r.productId));
}

export async function setFavorite(tx: Tx, customerId: string, supplierCode: string, productId: string, on: boolean) {
  if (on) await tx.insert(favorites).values({ customerId, supplierCode, productId }).onConflictDoNothing();
  else await tx.delete(favorites).where(and(eq(favorites.customerId, customerId), eq(favorites.supplierCode, supplierCode), eq(favorites.productId, productId)));
}
