/**
 * Loja única (VPO Experience): todo endereço que não é painel, API ou arquivo abre a loja.
 *   /            → rota interna /loja/<VPO_SLUG>
 *   /casas/…     → /loja/<VPO_SLUG>/casas/…
 * A URL do cliente nunca mostra /loja/<slug>. O cabeçalho STORE_HOST_HEADER avisa a aplicação que os
 * links devem sair sem prefixo; vindo de fora ele é sempre descartado.
 * Um link antigo /loja/<slug>/… é levado ao mesmo caminho sem o prefixo.
 */
import { NextResponse, type NextRequest } from "next/server";
import { normalizeHost, STORE_HOST_HEADER } from "@/lib/store-domains";
import { VPO_SLUG } from "@/lib/vpo";

/** Caminhos que nunca são da loja: arquivos do Next, rotas de API, mídia e arquivos públicos. */
const PASSTHROUGH = /^\/(?:_next\/|api\/|m\/|brand\/|favicon\.ico$|robots\.txt$|sitemap\.xml$|\.well-known\/)/;
const FILE = /\.[a-z0-9]{2,5}$/i;
const PANEL = /^\/painel(?:\/|$)/;
/** Site antigo de guiamento remoto, estático em public/guiamento. */
const GUIDE: Record<string, string> = { "/guiamento": "/guiamento/index.html", "/guiamento/": "/guiamento/index.html", "/guiamento/thanks": "/guiamento/thanks.html" };

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete(STORE_HOST_HEADER);
  const { pathname, search } = request.nextUrl;

  if (GUIDE[pathname]) {
    const url = request.nextUrl.clone();
    url.pathname = GUIDE[pathname];
    return NextResponse.rewrite(url, { request: { headers } });
  }
  if (PASSTHROUGH.test(pathname) || FILE.test(pathname) || PANEL.test(pathname)) return NextResponse.next({ request: { headers } });

  const old = pathname.match(/^\/loja\/[^/]+(\/.*)?$/);
  if (old) {
    const url = request.nextUrl.clone();
    url.pathname = old[1] || "/";
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  headers.set(STORE_HOST_HEADER, normalizeHost(request.headers.get("host") || request.nextUrl.host) || "loja");
  const url = request.nextUrl.clone();
  url.pathname = `/loja/${VPO_SLUG}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  // tudo menos os arquivos estáticos do Next (o resto é filtrado acima)
  matcher: ["/((?!_next/static|_next/image).*)"],
};
