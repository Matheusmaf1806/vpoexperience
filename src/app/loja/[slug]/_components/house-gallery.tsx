"use client";

/**
 * Galeria da casa, organizada por ambiente (piscina, fachada, salas, cozinha, quartos…):
 *  - na página: a capa grande e uma foto de cada ambiente, com o nome; embaixo, os ambientes com a
 *    quantidade de fotos;
 *  - "Ver as N fotos" abre o tour: uma seção por ambiente, com os ambientes fixos no topo para pular;
 *  - tocar numa foto abre a tela cheia (setas, teclado ← → Esc, deslizar no celular), que diz em que
 *    ambiente você está e volta para o tour.
 * Os ambientes vêm da leitura das imagens (scripts/photo-rooms.ts). Casa ainda não lida = uma seção só.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Photo } from "./photo";
import { ArrowLeft, ChevronLeft, ChevronRight, Grid2x2, X } from "lucide-react";
import { VpoPrint } from "@/components/brand";
import { LuxRooms } from "./lux-rooms";

export type GalleryPhoto = { url: string; caption?: string | null; room?: string };
type Section = { k: string; label: string; photos: { p: GalleryPhoto; i: number }[] };

export function HouseGallery({
  photos: given,
  title,
  rooms = {},
  order = [],
  notes = {},
  visit,
}: {
  photos: GalleryPhoto[];
  title: string;
  /** nome de cada ambiente */
  rooms?: Record<string, string>;
  /** ordem dos ambientes */
  order?: string[];
  /** texto extra por ambiente (ex.: as camas de cada quarto) */
  notes?: Record<string, string[]>;
  /** casa Luxury: no lugar do mosaico, um passeio em tela cheia por estes ambientes */
  visit?: { room: string; url: string }[];
}) {
  // foto que a administradora tirou do ar sai da galeria (em vez de ficar um quadro vazio)
  const [broken, setBroken] = useState<string[]>([]);
  const photos = useMemo(() => given.filter((p) => !broken.includes(p.url)), [given, broken]);
  const drop = (url: string) => setBroken((b) => (b.includes(url) ? b : [...b, url]));
  const [tour, setTour] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const [active, setActive] = useState("");

  // seções na ordem da visita; a lista "plana" (tela cheia) segue a mesma ordem
  const { sections, flat } = useMemo(() => {
    const by = new Map<string, GalleryPhoto[]>();
    for (const p of photos) {
      const k = p.room && rooms[p.room] ? p.room : "other";
      by.set(k, [...(by.get(k) ?? []), p]);
    }
    const keys = [...order.filter((k) => by.has(k)), ...[...by.keys()].filter((k) => !order.includes(k))];
    const flat: GalleryPhoto[] = [];
    const sections: Section[] = keys.map((k) => ({
      k,
      label: keys.length === 1 ? "Todas as fotos" : (rooms[k] ?? k),
      photos: by.get(k)!.map((p) => ({ p, i: flat.push(p) - 1 })),
    }));
    return { sections, flat };
  }, [photos, rooms, order]);
  const sectionOf = useMemo(() => {
    const m: Section[] = [];
    for (const s of sections) for (const x of s.photos) m[x.i] = s;
    return m;
  }, [sections]);

  const n = flat.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + n) % n)), [n]);
  const show = tour || open !== null;

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (show && !el.open) el.showModal();
    if (!show && el.open) el.close();
  }, [show]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  // ambiente visível no tour (realça a aba): a última seção que já passou do topo
  const onTourScroll = () => {
    const root = scroller.current;
    if (!root) return;
    let cur = sections[0]?.k ?? "";
    root.querySelectorAll<HTMLElement>("[data-room]").forEach((el) => {
      if (el.offsetTop - root.scrollTop <= 140) cur = el.dataset.room ?? cur;
    });
    setActive(cur);
  };
  useEffect(() => {
    if (tour && open === null) onTourScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, open]);

  const jump = (k: string, smooth = true) => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-room="${k}"]`);
    if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 8, behavior: smooth ? "smooth" : "auto" });
    setActive(k);
    // a aba ativa acompanha (rola a barra até ela)
    document.querySelector<HTMLElement>(`[data-tab="${k}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: smooth ? "smooth" : "auto" });
  };
  const openTour = (k?: string) => {
    setOpen(null);
    setTour(true);
    if (k) requestAnimationFrame(() => requestAnimationFrame(() => jump(k, false)));
  };
  // outro botão da página pode abrir a galeria (lux-rooms.tsx › OpenTour)
  useEffect(() => {
    const on = () => {
      setOpen(null);
      setTour(true);
    };
    window.addEventListener("vpo:tour", on);
    return () => window.removeEventListener("vpo:tour", on);
  }, []);
  const close = () => {
    setOpen(null);
    setTour(false);
  };

  if (photos.length === 0) return null;

  // mosaico: capa + a primeira foto de cada ambiente (variedade), até 5
  const firsts = sections.filter((s) => s.k !== "info").map((s) => s.photos[0]);
  const extra = [...firsts, ...flat.map((p, i) => ({ p, i }))].filter((x, k, a) => x.i !== 0 && a.findIndex((y) => y.i === x.i) === k);
  const tiles = [{ p: flat[0], i: 0 }, ...extra].slice(0, photos.length >= 5 ? 5 : photos.length >= 3 ? 3 : 1);
  const labeled = sections.length > 1;

  const stops = (visit ?? []).flatMap((v) => {
    const sec = sections.find((x) => x.k === v.room);
    return sec && !broken.includes(v.url) ? [{ k: v.room, label: sec.label, src: v.url, count: sec.photos.length }] : [];
  });

  return (
    <>
      {visit ? (
        stops.length > 0 && <LuxRooms rooms={stops} onOpen={openTour} />
      ) : (
        <>
          <div className={`relative grid h-[48vh] min-h-[300px] gap-2 overflow-hidden rounded-[2rem] sm:h-[64vh] ${tiles.length >= 5 ? "sm:grid-cols-4 sm:grid-rows-2" : tiles.length >= 3 ? "sm:grid-cols-3 sm:grid-rows-2" : ""}`}>
            {tiles.map(({ p, i }, t) => (
              <button
                key={p.url}
                type="button"
                onClick={() => (t === 0 ? setOpen(i) : openTour(sectionOf[i]?.k))}
                data-enter
                style={{ "--d": `${100 + t * 80}ms` } as React.CSSProperties}
                className={`group relative overflow-hidden bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${t === 0 && tiles.length >= 3 ? "sm:col-span-2 sm:row-span-2" : ""} ${t > 0 ? "max-sm:hidden" : ""}`}
                aria-label={t === 0 ? `Abrir foto 1 de ${n}` : `Ver fotos: ${sectionOf[i]?.label}`}
              >
                <Photo
                  src={p.url}
                  onFail={() => drop(p.url)}
                  alt={t === 0 ? title : (sectionOf[i]?.label ?? "")}
                  priority={t === 0}
                  quality={t === 0 ? 85 : 75}
                  sizes={t === 0 ? "(min-width: 640px) 50vw, 100vw" : "25vw"}
                  className="vpo-zoom object-cover transition duration-[1.4s] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.05]"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition duration-500 group-hover:opacity-100" aria-hidden />
                {labeled && t > 0 && (
                  <span className="absolute bottom-3 left-3 rounded-full bg-black/40 px-3 py-1 text-[12px] font-medium text-white backdrop-blur-md transition duration-500 group-hover:bg-black/60">
                    {sectionOf[i]?.label}
                  </span>
                )}
              </button>
            ))}
            {n > 1 && (
              <button type="button" onClick={() => openTour()} className="absolute bottom-4 right-4 inline-flex h-11 items-center gap-2 rounded-full bg-white/90 px-5 text-[13px] font-medium text-ink shadow-lg backdrop-blur transition hover:bg-white">
                <Grid2x2 className="h-4 w-4" /> Ver as {n} fotos
              </button>
            )}
          </div>

          {/* ambientes (atalhos para o tour) */}
          {labeled && (
            <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
              {sections.map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => openTour(s.k)}
                  className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-white pl-1 pr-4 text-[13px] text-ink ring-1 ring-black/[0.07] transition hover:ring-black/20"
                >
                  <span className="relative h-8 w-8 overflow-hidden rounded-full bg-ink">
                    <Photo src={s.photos[0].p.url} alt="" sizes="32px" quality={60} className="object-cover transition duration-500 group-hover:scale-110" />
                  </span>
                  {s.label} <span className="text-muted tabular">{s.photos.length}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <dialog ref={dialog} onClose={close} onCancel={(e) => {
        // Esc na tela cheia volta para o tour (se veio dele)
        if (open !== null && tour) {
          e.preventDefault();
          setOpen(null);
        }
      }} className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-ink p-0 text-white backdrop:bg-black/80" aria-label={`Fotos de ${title}`}>
        {/* tour por ambiente */}
        {tour && (
          <div className={`flex h-full flex-col ${open !== null ? "hidden" : ""}`}>
            <div className="flex items-center gap-4 border-b border-white/10 px-4 py-3 sm:px-8 sm:py-4">
              <VpoPrint className="h-7 w-auto shrink-0" />
              {labeled ? (
                <div className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
                  {sections.map((s) => (
                    <button
                      key={s.k}
                      type="button"
                      data-tab={s.k}
                      onClick={() => jump(s.k)}
                      className={`h-9 shrink-0 rounded-full px-4 text-[13px] transition ${active === s.k ? "bg-white text-ink" : "bg-white/10 text-white/75 hover:bg-white/20"}`}
                    >
                      {s.label} <span className="opacity-50">{s.photos.length}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="flex-1 text-[14px] text-white/70">{n} fotos</p>
              )}
              <button type="button" onClick={close} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20" aria-label="Fechar">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div ref={scroller} onScroll={onTourScroll} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24 sm:px-8">
              <div className="mx-auto max-w-[1180px]">
                {sections.map((s) => (
                  <section key={s.k} data-room={s.k} className="pt-10 sm:pt-14">
                    <div className="mb-5 grid gap-4 sm:grid-cols-[260px_1fr] sm:gap-10">
                      <div className="sm:sticky sm:top-6 sm:self-start">
                        <h3 className="text-[clamp(1.6rem,2.6vw,2.25rem)] font-light leading-none tracking-[-0.04em]">{s.label}</h3>
                        <p className="mt-2 text-[13px] text-white/50 tabular">
                          {s.photos.length} foto{s.photos.length > 1 ? "s" : ""}
                        </p>
                        {notes[s.k]?.length ? (
                          <ul className="mt-5 space-y-2 text-[13px] leading-snug text-white/70">
                            {notes[s.k].map((t) => (
                              <li key={t} className="flex gap-2">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                                {t}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {s.photos.map(({ p, i }, j) => (
                          <button
                            key={p.url}
                            type="button"
                            onClick={() => setOpen(i)}
                            className={`group relative overflow-hidden rounded-xl bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${j % 3 === 0 ? "col-span-2 aspect-[16/9]" : "aspect-[4/3]"}`}
                            aria-label={`${s.label}, foto ${j + 1}`}
                          >
                            <Photo
                              src={p.url}
                              onFail={() => drop(p.url)}
                              alt={p.caption ?? `${s.label}, foto ${j + 1}`}
                              sizes={j % 3 === 0 ? "(min-width: 1180px) 900px, (min-width: 640px) 70vw, 100vw" : "(min-width: 1180px) 450px, (min-width: 640px) 35vw, 50vw"}
                              quality={75}
                              loading="lazy"
                              className="object-cover transition duration-[1.2s] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.04]"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* tela cheia */}
        {open !== null && flat[open] && (
          <div
            className="flex h-full flex-col"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current === null) return;
              const dx = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              touch.current = null;
            }}
          >
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-4">
              {tour ? (
                <button type="button" onClick={() => setOpen(null)} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white/10 pl-3 pr-4 text-[13px] transition hover:bg-white/20">
                  <ArrowLeft className="h-4 w-4" /> Ambientes
                </button>
              ) : (
                <VpoPrint className="h-6 w-auto shrink-0" />
              )}
              <p className="min-w-0 truncate text-center text-[13px] text-white/70 tabular">
                {labeled && <span className="font-medium text-white">{sectionOf[open]?.label} · </span>}
                {open + 1} / {n}
              </p>
              <div className="flex shrink-0 gap-2">
                {!tour && labeled && (
                  <button type="button" onClick={() => openTour(sectionOf[open]?.k)} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20" aria-label="Ver por ambiente">
                    <Grid2x2 className="h-5 w-5" />
                  </button>
                )}
                <button type="button" onClick={close} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20" aria-label="Fechar">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="relative min-h-0 flex-1">
              <div key={open} className="vpo-photo-in absolute inset-x-3 inset-y-0 sm:inset-x-24">
                <Photo src={flat[open].url} alt={flat[open].caption ?? `${title}, foto ${open + 1}`} sizes="100vw" quality={85} className="object-contain" priority />
              </div>
              {/* a próxima foto já vai carregando */}
              {n > 1 && (
                <div className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0" aria-hidden>
                  <Photo src={flat[(open + 1) % n].url} alt="" sizes="100vw" quality={85} />
                </div>
              )}
              {n > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 backdrop-blur transition hover:bg-white/25 max-sm:hidden sm:left-6" aria-label="Foto anterior">
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button type="button" onClick={() => go(1)} className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 backdrop-blur transition hover:bg-white/25 max-sm:hidden sm:right-6" aria-label="Próxima foto">
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3 sm:px-8 sm:py-4">
              {flat.map((p, i) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setOpen(i)}
                  ref={(el) => {
                    if (el && i === open) el.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
                  }}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl transition sm:h-16 sm:w-24 ${i === open ? "opacity-100 ring-2 ring-accent" : "opacity-40 hover:opacity-80"} ${i > 0 && sectionOf[i] !== sectionOf[i - 1] ? "ml-3" : ""}`}
                  aria-label={`Foto ${i + 1}`}
                  aria-current={i === open}
                >
                  <Photo src={p.url} alt="" sizes="96px" quality={60} className="object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
