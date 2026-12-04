/**
 * Endereço do site (loja única da VPO) fora das páginas da loja: painel, e-mails, links compartilhados.
 */
import { revalidatePath } from "next/cache";
import { type StoreAddress } from "@/lib/store-domains";

export function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** URL absoluta da loja (com o caminho, ex.: "/carrinho/<token>"). */
export function storePublicUrl(_store: StoreAddress, path = ""): string {
  // Loja única: o site da VPO é o próprio endereço da aplicação.
  return `${appUrl()}${path}`;
}

/**
 * Revalida as páginas da loja nas rotas internas /loja/<slug> e /loja/<endereço> (subdomínio ou
 * domínio próprio), que é para onde o proxy reescreve quando ela é aberta pelo próprio endereço.
 */
export function revalidateStore(store: Pick<StoreAddress, "slug" | "subdomain" | "customDomain">, path = "", type?: "layout" | "page") {
  revalidatePath(`/loja/${store.slug}${path}`, type);
}
