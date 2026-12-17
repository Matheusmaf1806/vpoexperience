import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { VpoLogo, VpoPrintLines } from "@/components/brand";
import { VPO } from "@/lib/vpo";
import { cartBadgeCount, currentCartToken, getStore, storeBase, storeBrand, storePublicUrl, viewerFor } from "./_lib/store";
import { themeStyle } from "@/lib/theme";
import { db } from "@/server/db";
import { favoriteRefs } from "@/server/favorites";
import { FavoritesProvider } from "./_components/favorites";
import { setFavoriteAction } from "./actions";
import { StoreHeader } from "./_components/store-header";
import { ScrollState } from "./_components/scroll-state";
import { CookiePrefsButton, StoreTracking } from "./_components/tracking";
import { storeCategories } from "./_lib/categories";
import { paymentProvider } from "@/server/payments/provider";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await getStore((await params).slug);
  const brand = storeBrand(store, await storeBase(store));
  return {
    title: { absolute: `${store.name} · Casas em Orlando`, template: `%s · ${store.name}` },
    metadataBase: new URL(storePublicUrl(store)),
    description: brand.tagline,
    icons: { icon: "/icon.svg", apple: "/icon.svg" },
    openGraph: { title: store.name, description: brand.tagline, images: [brand.heroImage] },
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: VPO.ink };
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStore(slug);
  const [viewer, count, token, cats] = await Promise.all([viewerFor(store), cartBadgeCount(store), currentCartToken(store), storeCategories()]);
  const favs = viewer?.kind === "CUSTOMER" ? await favoriteRefs(db, viewer.customer.id) : [];
  const base = await storeBase(store);
  const brand = storeBrand(store, base);
  const tracking = !!(store.metaPixelId || store.ga4Id);
  const whatsapp = store.whatsapp?.replace(/\D/g, "");
  return (
    <div style={themeStyle(store)} className="flex min-h-screen flex-col bg-[#f6f4f1] font-sans text-ink">
      <StoreHeader store={store} base={base} viewer={viewer} cartCount={count} cartHref={token ? `${base}/carrinho/${token}` : `${base}/carrinho`} categories={cats.live} pixAvailable={paymentProvider().pixAvailable} />
      <FavoritesProvider key={viewer?.kind === "CUSTOMER" ? viewer.customer.id : "visitante"} initial={favs} logged={viewer?.kind === "CUSTOMER"} base={base} action={setFavoriteAction.bind(null, slug)}>
        <div className="flex-1">{children}</div>
      </FavoritesProvider>
      <ScrollState />
      <footer className="relative isolate mt-28 overflow-hidden bg-ink text-white">
        <VpoPrintLines opacity={0.16} className="pointer-events-none absolute -right-32 top-1/2 -z-10 h-[150%] w-auto -translate-y-1/2" />
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 pb-10 pt-20 sm:px-12 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div data-rise>
            <VpoLogo className="h-20 w-auto" />
            <p className="mt-8 max-w-md text-[clamp(1.6rem,2.6vw,2.25rem)] font-light leading-[1.1] tracking-[-0.03em] text-white/90">{brand.tagline}</p>
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp}`} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition hover:brightness-110" target="_blank" rel="noreferrer">
                Fale com a VPO no WhatsApp →
              </a>
            )}
          </div>
          <div data-rise>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/35">Navegue</p>
            <ul className="mt-5 space-y-3 text-[15px] text-white/70">
              <li>
                <Link className="vpo-link hover:text-white" href={`${base}/casas`}>
                  Todas as casas
                </Link>
              </li>
              <li>
                <Link className="vpo-link hover:text-white" href={`${base}/luxury`}>
                  Luxury
                </Link>
              </li>
              <li>
                <Link className="vpo-link hover:text-white" href={`${base}/faq`}>
                  Perguntas frequentes
                </Link>
              </li>
              <li>
                <Link className="vpo-link hover:text-white" href={`${base}/#como-funciona`}>
                  Como funciona
                </Link>
              </li>
              <li>
                <Link className="vpo-link hover:text-white" href={`${base}/minha-conta`}>
                  Minhas reservas
                </Link>
              </li>
            </ul>
          </div>
          <div data-rise>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/35">Contato</p>
            <ul className="mt-5 space-y-3 text-[15px] text-white/70">
              {store.email && <li>{store.email}</li>}
              {store.phone && <li>{store.phone}</li>}
              {brand.instagram && (
                <li>
                  <a href={`https://instagram.com/${brand.instagram}`} target="_blank" rel="noreferrer" className="vpo-link hover:text-white">
                    @{brand.instagram}
                  </a>
                </li>
              )}
              <li>Pague em até 10x no cartão ou no Pix</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/10 px-6 py-6 text-[12px] text-white/45 sm:px-12">
          <p>{[store.legalName || store.name, store.document && `CNPJ ${store.document}`, store.cadastur && `Cadastur ${store.cadastur}`, store.address].filter(Boolean).join(" · ")}</p>
          <nav aria-label="Políticas" className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href={`${base}/faq`} className="hover:text-white">
              FAQ
            </Link>
            <Link href={`${base}/termos`} className="hover:text-white">
              Termos de uso
            </Link>
            <Link href={`${base}/privacidade`} className="hover:text-white">
              Privacidade
            </Link>
            <Link href={`${base}/cancelamento`} className="hover:text-white">
              Cancelamento e reembolso
            </Link>
            {tracking && <CookiePrefsButton className="hover:text-white" />}
          </nav>
        </div>
      </footer>
      <StoreTracking pixelId={store.metaPixelId} ga4Id={store.ga4Id} privacyHref={`${base}/privacidade`} />
    </div>
  );
}
