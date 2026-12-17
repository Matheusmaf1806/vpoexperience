import Link from "next/link";
import { Heart, LogOut, ShieldCheck, User } from "lucide-react";
import { VpoLogo } from "@/components/brand";
import type { StoreViewer } from "@/server/auth/session";
import type { Store } from "../_lib/store";
import { logoutAction, toggleAdminModeAction } from "../actions";
import type { StoreCategory } from "../_lib/categories";
import { CartDrawer } from "./cart-drawer";

/** Topo escuro (o logo da VPO é branco com a digital rosa): logo, navegação curta, conta e reservas. */
export function StoreHeader({
  store,
  base,
  viewer,
  cartCount,
  cartHref,
  categories,
  pixAvailable,
}: {
  store: Store;
  base: string;
  viewer: StoreViewer | null;
  cartCount: number;
  cartHref: string;
  categories: StoreCategory[];
  pixAvailable: boolean;
}) {
  const whatsapp = store.whatsapp?.replace(/\D/g, "");
  return (
    <header className="store-header sticky top-0 z-40 bg-ink/90 text-white backdrop-blur-xl backdrop-saturate-150">
      {viewer?.kind === "AFFILIATE" && (
        <div className="border-b border-white/10">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-[13px] sm:px-8">
            <span className="inline-flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${viewer.adminMode ? "bg-brand" : "bg-white/40"}`} aria-hidden />
              <ShieldCheck className="h-4 w-4 text-white/70" />
              {viewer.adminMode ? (
                <span>
                  <strong className="font-semibold">Modo ADMIN</strong> <span className="text-white/60">· altere a margem dos itens no checkout, só neste carrinho</span>
                </span>
              ) : (
                <span>Equipe VPO · {viewer.user.name}</span>
              )}
            </span>
            {viewer.canAdmin && (
              <form action={toggleAdminModeAction.bind(null, store.slug)}>
                <button className="h-7 rounded-full bg-white px-3 text-xs font-semibold text-ink hover:bg-white/90">{viewer.adminMode ? "Desligar modo ADMIN" : "Ligar modo ADMIN"}</button>
              </form>
            )}
          </div>
        </div>
      )}
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-8">
        <Link href={base || "/"} className="group flex shrink-0 items-center" aria-label="VPO Experience, início">
          <VpoLogo animate className="h-11 w-auto transition duration-500 group-hover:opacity-90 sm:h-12" />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-8 text-[14px] text-white/70 lg:flex">
          {categories.map((c) => (
            <Link key={c.slug} href={`${base}/${c.slug}`} className="vpo-link pb-0.5 transition hover:text-white">
              Todas as casas
            </Link>
          ))}
          <Link href={`${base}/luxury`} className="vpo-link pb-0.5 text-[#f3d9b1] transition hover:text-white">
            Luxury
          </Link>
          <Link href={`${base}/#como-funciona`} className="vpo-link pb-0.5 transition hover:text-white">
            Como funciona
          </Link>
          {whatsapp && (
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="vpo-link pb-0.5 transition hover:text-white">
              Fale com a VPO
            </a>
          )}
        </nav>
        <div className="flex items-center gap-2">
          {viewer?.kind === "CUSTOMER" && (
            <Link href={`${base}/minha-conta#favoritos`} className="grid h-11 w-11 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white" aria-label="Meus favoritos" title="Meus favoritos">
              <Heart className="h-[18px] w-[18px]" />
            </Link>
          )}
          {viewer ? (
            <div className="flex items-center gap-1">
              <Link
                href={viewer.kind === "CUSTOMER" ? `${base}/minha-conta` : "/painel"}
                className="hidden h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-white/80 ring-1 ring-inset ring-white/15 transition hover:text-white hover:ring-white/40 sm:inline-flex"
              >
                <User className="h-4 w-4" />
                {(viewer.kind === "CUSTOMER" ? viewer.customer.name : viewer.user.name).split(" ")[0]}
              </Link>
              <form action={logoutAction.bind(null, store.slug)}>
                <button className="grid h-11 w-11 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white" aria-label="Sair" title="Sair">
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          ) : (
            <Link href={`${base}/entrar`} className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-white/80 ring-1 ring-inset ring-white/15 transition hover:text-white hover:ring-white/40">
              <User className="h-4 w-4" /> <span className="hidden sm:inline">Entrar</span>
            </Link>
          )}
          <CartDrawer slug={store.slug} base={base} count={cartCount} cartHref={cartHref} pixAvailable={pixAvailable} categories={categories.map((c) => ({ slug: c.slug, short: c.short }))} />
        </div>
      </div>
      {/* celular: os atalhos que no computador ficam no topo */}
      <nav aria-label="Atalhos" className="no-scrollbar flex gap-6 overflow-x-auto border-t border-white/10 px-4 py-2.5 text-[13px] text-white/70 sm:px-8 lg:hidden">
        <Link href={`${base}/casas`} className="shrink-0">
          Todas as casas
        </Link>
        <Link href={`${base}/luxury`} className="shrink-0 text-[#f3d9b1]">
          Luxury
        </Link>
        <Link href={`${base}/faq`} className="shrink-0">
          Dúvidas
        </Link>
        {whatsapp && (
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="shrink-0">
            Fale com a VPO
          </a>
        )}
      </nav>
    </header>
  );
}
