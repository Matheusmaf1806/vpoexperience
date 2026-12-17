import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/server/db";
import { productRef } from "@/server/suppliers/refs";
import { houseShowcase } from "@/server/catalog";
import { VpoPrint } from "@/components/brand";
import { CountUp } from "@/components/count-up";
import { noEmDash } from "@/lib/text";
import { DEFAULT_HOME_VIDEO, getHomeVideo, getSettings } from "@/server/settings";
import { paymentProvider } from "@/server/payments/provider";
import { getStore, getStorePricing, storeBase, storeBrand } from "./_lib/store";
import { storeInsight } from "./_lib/insight";
import { HouseSearch } from "./_components/house-search";
import { HeroVideo } from "./_components/hero-video";
import { parseSearch } from "./_components/search-params";
import { Photo } from "./_components/photo";
import { applyHouseFilters, communitiesOf, countBy, parseHouseFilters } from "./_lib/houses";
import { brl } from "@/lib/format";
import { HouseCard } from "./_components/house-card";

const SUBTITLE = "Casas de temporada com piscina, perto dos parques, escolhidas pela VPO. Preço em reais, com taxas inclusas.";

/** Condomínios mais procurados (faixa que corre logo abaixo do topo). */

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await getStore((await params).slug);
  const description = noEmDash(store.heroSubtitle?.trim()) || SUBTITLE;
  return { description, openGraph: { title: store.name, description, images: [storeBrand(store).heroImage] } };
}

/** Título em linhas, parado (sem animação); a última palavra fica rosa. */
function HeroTitle({ lines }: { lines: string[] }) {
  return (
    <h1 className="text-[clamp(3.1rem,8.2vw,8.75rem)] font-light leading-[0.9] tracking-[-0.055em]">
      {lines.map((line, i) => {
        const last = i === lines.length - 1;
        const words = line.trim().split(/\s+/);
        const tail = last ? words.pop() : null;
        return (
          <span key={i} className="block">
            <span>
              {last ? (
                <>
                  {words.join(" ")} <span className="text-accent">{tail}</span>
                </>
              ) : (
                line
              )}
            </span>
          </span>
        );
      })}
    </h1>
  );
}

export default async function StoreHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStore(slug);
  const base = await storeBase(store);
  const ctx = await getStorePricing(store.id);
  const reveal = await storeInsight(store.id);
  const brand = storeBrand(store);
  const { d: d0, minDate } = parseSearch({});
  const d = d0;
  void reveal;
  // vitrine sem datas: todas as casas com a diária de referência (cadastro em cache, sem cotar)
  const all = await houseShowcase(db, ctx).catch(() => []);
  const ranked = applyHouseFilters(all, parseHouseFilters({}));
  // selecionadas: as melhores de condomínios diferentes
  const seen = new Set<string>();
  const featured = ranked.filter((p) => p.house?.place === "Orlando" && p.house.bedrooms >= 5 && !seen.has(p.house.community ?? "") && seen.add(p.house.community ?? "")).slice(0, 6);
  const comms = communitiesOf(all).filter((c) => c.cover);
  // foto do topo: a casa mais bem colocada da vitrine (foto real), senão a ilustrativa da loja
  const heroPhoto = featured[0]?.imageUrl ?? brand.heroImage;
  const poolCount = all.filter((p) => p.house?.privatePool).length;
  const sizes = [
    { label: "Até 4 quartos", sub: "casal com filhos", min: 1, max: 4 },
    { label: "5 a 6 quartos", sub: "duas famílias", min: 5, max: 6 },
    { label: "7 a 9 quartos", sub: "família grande", min: 7, max: 9 },
    { label: "10 quartos ou mais", sub: "a turma toda", min: 10, max: 99 },
  ].map((b) => ({ ...b, count: all.filter((p) => (p.house?.bedrooms ?? 0) >= b.min && (p.house?.bedrooms ?? 0) <= b.max).length }));
  const [settings, ownVideo] = await Promise.all([getSettings(db), getHomeVideo(db)]);
  const video = ownVideo.url ? ownVideo : DEFAULT_HOME_VIDEO;
  const luxury = ranked.filter((p) => p.luxury).slice(0, 3);
  const pix = paymentProvider().pixAvailable;
  const subtitle = noEmDash(store.heroSubtitle?.trim()) || SUBTITLE;

  return (
    <main>
      {/* ───────── Topo: foto + digital que se desenha + busca ───────── */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Photo src={heroPhoto} alts={featured[0]?.imageAlts} priority quality={85} sizes="100vw" className="vpo-zoom -z-20 object-cover opacity-50" />
        <HeroVideo url={video.url} mobile={video.mobile} className="-z-20" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#0b0b0c_18%,rgba(11,11,12,0.78)_48%,rgba(11,11,12,0.35)_100%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ink to-transparent" />

        <VpoPrint animate="draw" stagger={100} delay={400} className="pointer-events-none absolute -right-16 top-10 -z-10 h-72 w-auto opacity-35 lg:hidden" />
        <div aria-hidden className="pointer-events-none absolute right-[-6%] top-[8%] -z-10 hidden aspect-square w-[46vw] max-w-[720px] lg:block">
          {[0, 1, 2].map((i) => (
            <span key={i} className="vpo-ring h-full w-full" style={{ "--i": i } as React.CSSProperties} />
          ))}
          <VpoPrint animate="draw" stagger={120} delay={500} className="absolute inset-[14%] h-[72%] w-[72%] drop-shadow-[0_0_60px_rgba(234,85,155,0.35)]" />
        </div>

        <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-16 sm:px-10 sm:pb-20 sm:pt-24 lg:pt-28">
          <p data-enter className="inline-flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.28em] text-white/60">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Casas de temporada · Orlando, Flórida
          </p>
          <div className="mt-7">
            <HeroTitle lines={brand.heroLines} />
          </div>
          <p data-enter style={{ "--d": "650ms" } as React.CSSProperties} className="mt-8 max-w-xl text-[17px] leading-relaxed text-white/70 sm:text-[19px]">
            {subtitle}
          </p>
          <div data-enter style={{ "--d": "800ms" } as React.CSSProperties} className="mt-12 max-w-[1240px]">
            <HouseSearch
              action={`${base}/casas`}
              base={base}
              minDate={minDate}
              communities={communitiesOf(all).map((c) => ({ name: c.name, place: c.place ?? "" })).sort((a, b) => a.name.localeCompare(b.name))}
              types={[...countBy(all, (p) => p.house?.type ?? "Casa")].sort((a, b) => b[1] - a[1]).map(([v]) => v)}
              value={{ ...parseHouseFilters({}), adultos: d.adultos, criancas: d.criancas }}
            />
          </div>
          <dl data-enter style={{ "--d": "950ms" } as React.CSSProperties} className="mt-12 grid max-w-3xl grid-cols-3 gap-6 border-t border-white/10 pt-8">
            {[
              { n: all.length.toLocaleString("pt-BR"), l: "casas de temporada" },
              { n: String(comms.length), l: "condomínios perto dos parques" },
              { n: poolCount.toLocaleString("pt-BR"), l: "com piscina privativa" },
            ].map((s) => (
              <div key={s.l}>
                <dt className="sr-only">{s.l}</dt>
                <dd className="text-[clamp(1.6rem,3vw,2.4rem)] font-light tracking-[-0.04em] tabular">
                  <CountUp text={s.n} duration={1400} />
                </dd>
                <dd className="mt-1 text-[13px] leading-snug text-white/50">{s.l}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* faixa dos condomínios */}
        <div className="relative overflow-hidden border-t border-white/10 py-5" aria-label="Condomínios">
          <div className="vpo-marquee flex w-max gap-10 whitespace-nowrap text-[13px] font-medium uppercase tracking-[0.3em] text-white/40">
            {[...comms.slice(0, 14), ...comms.slice(0, 14)].map((c, i) => (
              <Link key={i} href={`${base}/casas?condominio=${encodeURIComponent(c.name)}`} className="inline-flex items-center gap-10 transition hover:text-white" aria-hidden={i >= 14} tabIndex={i >= 14 ? -1 : undefined}>
                {c.name} <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Casas selecionadas ───────── */}
      {featured.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1440px] px-5 sm:mt-32 sm:px-10">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6" data-rise>
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-accent-ink">Selecionadas pela VPO</p>
              <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.6vw,4rem)] font-light leading-[0.98] tracking-[-0.045em]">Casas para a família inteira caber, e sobrar espaço.</h2>
            </div>
            <Link href={`${base}/casas`} className="group inline-flex h-12 items-center gap-3 rounded-full bg-ink pl-6 pr-2 text-[14px] font-medium text-white transition hover:bg-ink-2">
              Ver todas as casas
              <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-fg transition duration-300 group-hover:translate-x-0.5 group-hover:-rotate-45">→</span>
            </Link>
          </div>
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <HouseCard key={productRef(p.supplierCode, p.productId)} p={p} index={i} priority={i < 3} href={`${base}/casas/${productRef(p.supplierCode, p.productId)}`} />
            ))}
          </div>
        </section>
      )}

      {/* ───────── Luxury ───────── */}
      {luxury.length > 0 && (
        <section className="mt-32 bg-ink py-24 text-white sm:mt-40 sm:py-32">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6" data-rise>
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-[#f3d9b1]">Luxury</p>
                <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.6vw,4rem)] font-light leading-[0.98] tracking-[-0.045em]">Para quando a casa também é o destino.</h2>
              </div>
              <Link href={`${base}/luxury`} className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[14px] font-medium text-ink transition hover:bg-white/90">
                Ver a seleção Luxury →
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-3">
              {luxury.map((p) => (
                <Link key={productRef(p.supplierCode, p.productId)} href={`${base}/casas/${productRef(p.supplierCode, p.productId)}`} data-rise className="group relative block aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-white/5">
                  <Photo src={p.imageUrl} alts={p.imageAlts} sizes="(min-width: 640px) 33vw, 100vw" className="object-cover transition duration-[1.6s] group-hover:scale-[1.06]" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <div className="absolute inset-x-6 bottom-6">
                    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#f3d9b1]">{p.house?.community}</p>
                    <p className="mt-2 text-[clamp(1.3rem,1.9vw,1.8rem)] font-light leading-[1.1] tracking-[-0.03em]">{p.title}</p>
                    <p className="mt-2 text-[13px] text-white/65">
                      {p.house?.bedrooms} quartos, até {p.house?.maxGuests} hóspedes
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────── Por condomínio ───────── */}
      {comms.length > 0 && (
        <section className="mx-auto mt-32 max-w-[1440px] px-5 sm:mt-40 sm:px-10">
          <div className="mb-12" data-rise>
            <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-accent-ink">Por condomínio</p>
            <h2 className="mt-4 max-w-3xl text-[clamp(2.2rem,4.6vw,4rem)] font-light leading-[0.98] tracking-[-0.045em]">Cada condomínio tem o seu jeito. Escolha o seu.</h2>
          </div>
          <div className="grid auto-rows-[220px] grid-cols-2 gap-3 sm:auto-rows-[260px] lg:grid-cols-4">
            {comms.slice(0, 8).map((c, i) => (
              <Link
                key={c.name}
                href={`${base}/casas?condominio=${encodeURIComponent(c.name)}`}
                data-rise
                className={`group relative isolate overflow-hidden rounded-[1.75rem] bg-ink text-white ${i === 0 ? "col-span-2 row-span-2" : i === 3 ? "lg:col-span-2" : ""}`}
              >
                <Photo src={c.cover!} alts={c.covers} sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} className="-z-10 object-cover transition duration-[1.6s] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.08]" />
                <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/20 to-black/0 transition duration-500 group-hover:from-black/90" />
                <div className="absolute inset-x-5 bottom-5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/60">
                    {c.count} casas · {c.pool} com piscina
                  </p>
                  <p className={`mt-1.5 font-light leading-[1.05] tracking-[-0.03em] ${i === 0 ? "text-[clamp(1.8rem,3vw,2.8rem)]" : "text-[clamp(1.15rem,1.6vw,1.5rem)]"}`}>{c.name}</p>
                  <p className="mt-2 text-[13px] text-white/70">a partir de {brl(c.min)} por noite</p>
                </div>
                <span aria-hidden className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur transition duration-500 group-hover:-rotate-45 group-hover:bg-accent">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ───────── Do tamanho da família ───────── */}
      <section className="mx-auto mt-32 max-w-[1440px] px-5 sm:mt-40 sm:px-10">
        <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-accent-ink" data-rise>
          Do tamanho da sua família
        </p>
        <div className="mt-10 grid gap-px overflow-hidden rounded-[2rem] bg-line sm:grid-cols-2 lg:grid-cols-4">
          {sizes.map((b) => (
            <Link key={b.label} href={`${base}/casas?quartos_min=${b.min > 1 ? b.min : ""}`.replace(/\?quartos_min=$/, "")} className="group relative bg-[#f6f4f1] p-8 transition duration-500 hover:bg-ink hover:text-white" data-rise>
              <p className="text-[clamp(2.4rem,4vw,3.4rem)] font-light leading-none tracking-[-0.05em] tabular">
                <CountUp text={String(b.count)} />
              </p>
              <p className="mt-6 text-[20px] font-light tracking-[-0.02em]">{b.label}</p>
              <p className="mt-1 text-[14px] text-muted transition group-hover:text-white/60">{b.sub}</p>
              <span aria-hidden className="absolute right-8 top-8 text-accent-ink opacity-0 transition duration-500 group-hover:translate-x-1 group-hover:opacity-100">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── O cuidado VPO ───────── */}
      <section className="mx-auto mt-32 max-w-[1440px] px-5 sm:mt-40 sm:px-10">
        <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-ink px-6 py-20 text-white sm:px-16 sm:py-28">
          <VpoPrint className="vpo-spin-scroll pointer-events-none absolute -right-20 top-1/2 -z-10 h-[140%] w-auto -translate-y-1/2 opacity-[0.12]" />
          <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-white/45" data-rise>
            O cuidado VPO
          </p>
          <p className="mt-6 max-w-4xl text-[clamp(2rem,4.4vw,3.9rem)] font-light leading-[1.04] tracking-[-0.045em]" data-rise>
            A gente mora em Orlando. <span className="text-white/45">E atende você em português, do primeiro clique até a volta para casa.</span>
          </p>
        </div>
      </section>

      {/* ───────── Como funciona ───────── */}
      <section id="como-funciona" className="mx-auto mt-32 max-w-[1440px] scroll-mt-28 px-5 sm:mt-40 sm:px-10">
        <p className="text-[12px] font-medium uppercase tracking-[0.28em] text-accent-ink" data-rise>
          Como funciona
        </p>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[2rem] bg-line sm:grid-cols-3">
          {[
            { t: "Escolha a casa", x: "Busque pelas datas e pelo tamanho do grupo. O preço aparece em reais, com tudo incluído." },
            { t: "Reserve e pague", x: `Confirmamos a disponibilidade na hora. Em até ${settings.maxInstallments}x no cartão${pix ? " ou no Pix" : ""}.` },
            { t: "Chegue e aproveite", x: "A confirmação fica na sua conta, e a equipe VPO acompanha a sua estadia em Orlando." },
          ].map((s, i) => (
            <li key={s.t} className="group relative bg-[#f6f4f1] p-8 transition duration-500 hover:bg-white sm:p-10" data-rise>
              <span className="text-[13px] font-medium tabular text-accent-ink">0{i + 1}</span>
              <h3 className="mt-10 text-[1.75rem] font-light tracking-[-0.035em]">{s.t}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.x}</p>
              <span aria-hidden className="absolute bottom-0 left-0 h-[2px] w-0 bg-accent transition-all duration-700 group-hover:w-full" />
            </li>
          ))}
        </ol>
      </section>

      {/* ───────── Fecho ───────── */}
      <section className="mx-auto mt-32 max-w-[1440px] px-5 text-center sm:mt-40 sm:px-10">
        <div className="overflow-hidden rounded-[2.5rem] px-6 py-20 sm:py-28">
        <VpoPrint className="vpo-draw-scroll mx-auto h-28 w-auto" />
        <p className="mx-auto mt-10 max-w-3xl text-[clamp(2.2rem,5vw,4.5rem)] font-light leading-[0.98] tracking-[-0.05em]" data-rise>
          Sua casa em Orlando começa aqui.
        </p>
        <Link href={`${base}/casas`} className="mt-10 inline-flex h-14 items-center gap-3 rounded-full bg-accent px-8 text-[15px] font-semibold text-accent-fg transition hover:brightness-110" data-rise>
          Buscar casas
        </Link>
        </div>
      </section>
    </main>
  );
}
