import { and, eq, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/server/db";
import { affiliates, cartItems, carts } from "@/server/db/schema";
import { storeViewer, type StoreViewer } from "@/server/auth/session";
import type { CartActor } from "@/server/cart/service";
import { loadPricingContext } from "@/server/pricing/context";
import { STORE_HOST_HEADER } from "@/lib/store-domains";
import { VPO_SLUG } from "@/lib/vpo";
import { storePublicUrl } from "@/server/store-links";

export type Store = typeof affiliates.$inferSelect;

/**
 * Loja pela chave da rota: o slug (/loja/<slug>) ou o endereço com que ela foi aberta, que o proxy
 * põe no lugar do slug (viagensdaana.subrinho.com.br, viagensdaana.com.br…).
 */
export const getStore = cache(async (_key?: string): Promise<Store> => {
  // Loja única: a chave da rota é sempre o slug da VPO (o proxy reescreve tudo para ela).
  const [a] = await db.select().from(affiliates).where(eq(affiliates.slug, VPO_SLUG));
  if (!a || !a.active) notFound();
  return a;
});

/** A página foi aberta pelo endereço próprio da loja (subdomínio ou domínio)? Então os links saem sem prefixo. */
export const storeHost = cache(async (): Promise<string | null> => (await headers()).get(STORE_HOST_HEADER));

/** Prefixo dos links da loja: "" no endereço próprio; "/loja/<slug>" no endereço da plataforma. */
export async function storeBase(_store?: Pick<Store, "slug">): Promise<string> {
  // Loja única: os links nunca levam prefixo (/loja/<slug> só existe como rota interna).
  return "";
}

/** Endereço público da loja (absoluto), para compartilhar e para os painéis. */
export async function storeUrl(store: Store, path = ""): Promise<string> {
  return storePublicUrl(store, path);
}

export { revalidateStore, storePublicUrl } from "@/server/store-links";

export const getStorePricing = cache(async (affiliateId: string) => loadPricingContext(db, affiliateId));

export const cartCookieName = (store: Store) => `sb_cart_${store.id.slice(0, 8)}`;

export async function currentCartToken(store: Store): Promise<string | null> {
  return (await cookies()).get(cartCookieName(store))?.value ?? null;
}

export async function setCurrentCartToken(store: Store, token: string) {
  (await cookies()).set(cartCookieName(store), token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

export const cartBadgeCount = cache(async (store: Store) => {
  const token = await currentCartToken(store);
  if (!token) return 0;
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(cartItems)
    .innerJoin(carts, eq(carts.id, cartItems.cartId))
    .where(and(eq(carts.token, token), eq(carts.affiliateId, store.id), eq(carts.status, "OPEN"), eq(cartItems.status, "ACTIVE")));
  return row?.n ?? 0;
});

/** Serviços extras já marcados no carrinho atual. */
export const cartExtras = cache(async (store: Store): Promise<string[]> => {
  const token = await currentCartToken(store);
  if (!token) return [];
  const [c] = await db.select({ extras: carts.extras }).from(carts).where(and(eq(carts.token, token), eq(carts.status, "OPEN")));
  return c?.extras ?? [];
});

export function actorOf(v: StoreViewer | null): CartActor {
  if (!v) return { type: "ANONYMOUS" };
  if (v.kind === "CUSTOMER") return { type: "CUSTOMER", id: v.customer.id };
  return { type: "AFFILIATE", id: v.user.id, adminMode: v.adminMode };
}

export async function viewerFor(store: Store) {
  return storeViewer(store.id);
}

/** Caminho dentro da loja (com ou sem prefixo, conforme o endereço de acesso). */
export async function storePath(store: Pick<Store, "slug">, path = ""): Promise<string> {
  return `${await storeBase(store)}${path}` || "/";
}

/** Destino seguro depois do login: só caminhos desta loja. */
export async function safeNext(store: Store, next: string | null | undefined, fallback = ""): Promise<string> {
  const base = await storeBase(store);
  const ok = !!next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/loja/") && !next.startsWith("/painel");
  return ok ? next! : `${base}${fallback}` || "/";
}

export { appUrl } from "@/server/store-links";

// ───────── White-label ─────────
import { DEFAULT_HERO_TITLE, DEFAULT_TAGLINE } from "@/lib/theme";
import { photo } from "@/lib/images";
import { noEmDash } from "@/lib/text";

/** Conteúdo de marca da loja, com padrões neutros quando o afiliado não personalizou. `base` = prefixo dos links. */
export function storeBrand(store: Store, base = `/loja/${store.slug}`) {
  return {
    heroLines: (noEmDash(store.heroTitle?.trim()) || DEFAULT_HERO_TITLE).split(/\r?\n/).filter(Boolean),
    heroImage: store.heroImageUrl || photo("heroWoman", 900, 1200),
    tagline: noEmDash(store.tagline?.trim()) || DEFAULT_TAGLINE,
    instagram: store.instagram?.replace(/^@/, "").trim() || null,
    favicon: store.faviconUrl || `${base}/icone`,
  };
}
