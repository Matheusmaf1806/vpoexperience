"use client";

/**
 * Visão de mapa da lista de casas.
 *  - Computador: cards à esquerda (só as casas da área visível do mapa) e mapa fixo à direita;
 *    mouse no card destaca o pino.
 *  - Celular: mapa ocupando a tela e um carrossel de casas embaixo; tocar no pino leva ao card.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { HouseMap, type MapPoint } from "./house-map";
import { LANDMARKS } from "@/lib/landmarks";

const PARKS: MapPoint[] = LANDMARKS.map((l) => ({ id: `lm-${l.key}`, kind: "poi", lat: l.lat, lng: l.lng, label: l.short, icon: l.icon, group: l.group, minZoom: l.minZoom, maxZoom: l.maxZoom, showLabel: l.label }));

const MAX_LIST = 60;

export function HouseMapView({ points, cards }: { points: MapPoint[]; cards: Record<string, ReactNode> }) {
  const [visible, setVisible] = useState<string[] | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const order = useMemo(() => points.map((p) => p.id), [points]);
  const withParks = useMemo(() => [...PARKS, ...points], [points]);
  const byId = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);
  const shown = useMemo(() => {
    const set = visible ? new Set(visible) : null;
    return order.filter((id) => !set || set.has(id));
  }, [order, visible]);

  // pino tocado no celular: rola o carrossel até a casa
  const focus = (id: string | null) => {
    if (!id) return;
    setHover(id);
    strip.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  useEffect(() => setHover(null), [points]);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-8">
      {/* lista (computador) */}
      <div className="hidden lg:block">
        <p className="mb-6 text-[14px] text-muted">
          {shown.length === order.length ? `${order.length} casas no mapa` : `${shown.length} de ${order.length} casas nesta área do mapa`}
          {shown.length > MAX_LIST ? `, mostrando ${MAX_LIST}. Aproxime o mapa para ver as outras.` : "."}
        </p>
        {shown.length === 0 ? (
          <p className="rounded-[1.5rem] bg-white p-8 text-center text-[15px] text-muted ring-1 ring-black/[0.06]">Nenhuma casa nesta área. Afaste ou arraste o mapa.</p>
        ) : (
          <div className="grid gap-x-5 gap-y-12 xl:grid-cols-2">
            {shown.slice(0, MAX_LIST).map((id) => (
              <div key={id} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover((h) => (h === id ? null : h))}>
                {cards[id]}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* mapa */}
      <div className="relative lg:sticky lg:top-[calc(var(--store-top,76px)+84px)] lg:self-start">
        <HouseMap
          points={withParks}
          maxZoom={16}
          highlightId={hover}
          onVisible={setVisible}
          onSelect={focus}
          wheelZoom
          className="h-[calc(100svh-var(--store-top,76px)-150px)] min-h-[420px] lg:h-[calc(100svh-var(--store-top,76px)-108px)]"
        />
        {/* carrossel (celular) */}
        <div ref={strip} className="no-scrollbar absolute inset-x-0 bottom-3 z-30 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 lg:hidden">
          {shown.slice(0, MAX_LIST).map((id) => {
            const p = byId.get(id)!;
            return (
              <Link
                key={id}
                data-id={id}
                href={p.href ?? "#"}
                className={`flex w-[82%] shrink-0 snap-center overflow-hidden rounded-2xl bg-white shadow-xl ring-2 transition ${hover === id ? "ring-accent" : "ring-transparent"}`}
              >
                <span className="relative h-24 w-28 shrink-0 bg-ink">{p.image && <Image src={p.image} alt="" fill sizes="112px" quality={60} className="object-cover" />}</span>
                <span className="min-w-0 p-3">
                  <span className="line-clamp-2 block text-[14px] font-medium leading-snug text-ink">{p.title}</span>
                  {p.sub && <span className="mt-1 block truncate text-[12px] text-muted">{p.sub}</span>}
                  <span className="mt-1 block text-[13px] font-semibold text-ink tabular">{p.label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
