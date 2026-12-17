"use client";

/**
 * Mapa leve (sem biblioteca): base cinza minimalista (Esri Light Gray Canvas, sem chave).
 *  - casas próximas viram um círculo com a quantidade; tocar aproxima ali;
 *  - roda do mouse e pinça (celular) dão zoom no ponto; duplo clique aproxima; arrastar move;
 *  - enquadra a concentração principal de casas (as poucas de outras cidades não "abrem" o mapa);
 *  - avisa quais casas estão visíveis (`onVisible`), para a lista ao lado acompanhar.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import type { LandmarkGroup, LandmarkIcon } from "@/lib/landmarks";
import { Photo } from "./photo";
import { LandmarkMarker } from "./landmark-marker";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  kind: "house" | "poi";
  label?: string;
  title?: string;
  href?: string;
  image?: string | null;
  imageAlts?: string[];
  /** Pino em gota (página da casa) em vez da etiqueta de preço. */
  pin?: boolean;
  sub?: string;
  /** Parques e pontos: ícone e grupo (cor) do marcador. */
  icon?: LandmarkIcon;
  group?: LandmarkGroup;
  minZoom?: number;
  maxZoom?: number;
  /** Nome sempre visível. */
  showLabel?: boolean;
};

const TILE = 256;
const MIN_Z = 4;
const MAX_Z = 17;
const clampLat = (lat: number) => Math.max(-85, Math.min(85, lat));
const wx = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const wy = (lat: number, z: number) => {
  const r = (clampLat(lat) * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * TILE * 2 ** z;
};
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

/** Pontos da concentração principal: a ~40 km da mediana (o resto aparece ao arrastar/afastar). */
function mainCluster(points: MapPoint[]) {
  if (points.length < 4) return points;
  const lat = median(points.map((p) => p.lat));
  const lng = median(points.map((p) => p.lng));
  const near = points.filter((p) => Math.abs(p.lat - lat) < 0.4 && Math.abs(p.lng - lng) < 0.45);
  return near.length >= points.length * 0.6 ? near : points;
}

function fit(points: MapPoint[], w: number, h: number, max: number, only?: string[]) {
  // enquadra as casas (ou os pontos pedidos em `only`); os parques não "abrem" o mapa da lista
  const houses = points.filter((p) => p.kind === "house");
  const pts = only ? points.filter((p) => only.includes(p.id)) : mainCluster(houses.length >= 2 ? houses : points);
  let z = max;
  for (; z > MIN_Z; z--) {
    const xs = pts.map((p) => wx(p.lng, z));
    const ys = pts.map((p) => wy(p.lat, z));
    if (Math.max(...xs) - Math.min(...xs) < w * 0.8 && Math.max(...ys) - Math.min(...ys) < h * 0.75) break;
  }
  const xs = pts.map((p) => wx(p.lng, z));
  const ys = pts.map((p) => wy(p.lat, z));
  return { z, c: { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 } };
}

type View = { z: number; x: number; y: number };

export function HouseMap({
  points,
  className = "h-[420px]",
  maxZoom = 14,
  focusId,
  highlightId,
  onVisible,
  onSelect,
  cluster = true,
  wheelZoom = false,
  fitTo,
}: {
  points: MapPoint[];
  className?: string;
  maxZoom?: number;
  focusId?: string;
  /** Casa destacada de fora (ex.: mouse em cima do card da lista). */
  highlightId?: string | null;
  onVisible?: (ids: string[]) => void;
  onSelect?: (id: string | null) => void;
  cluster?: boolean;
  /** Roda do mouse dá zoom (só quando o mapa é a tela; numa página longa, a roda rola a página). */
  wheelZoom?: boolean;
  /** Ids que o enquadramento inicial deve mostrar (ex.: a casa e os parques principais). */
  fitTo?: string[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View | null>(null);
  const [active, setActive] = useState<string | null>(focusId ?? null);
  const [dragging, setDragging] = useState(false);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean; dist?: number } | null>(null);
  const wheelAt = useRef(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // enquadra quando a lista de pontos muda (filtros) ou quando a caixa ganha tamanho
  const key = points.map((p) => p.id).join(",");
  /** A pessoa já mexeu (arrastou/zoom)? Então mudanças de tamanho não reenquadram mais. */
  const touched = useRef(false);
  useEffect(() => {
    touched.current = false;
  }, [key]);
  useEffect(() => {
    if (!size.w || !points.length || touched.current) return;
    const f = fit(points, size.w, size.h, maxZoom, fitTo);
    setView({ z: f.z, x: f.c.x, y: f.c.y });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size.w, size.h, maxZoom]);

  /** Zoom mantendo fixo o ponto da tela (px, py). */
  const zoomAt = useCallback(
    (dz: number, px?: number, py?: number) => {
      touched.current = true;
      setView((v) => {
        if (!v) return v;
        const nz = Math.max(MIN_Z, Math.min(MAX_Z, v.z + dz));
        if (nz === v.z) return v;
        const f = 2 ** (nz - v.z);
        const ox = (px ?? size.w / 2) - size.w / 2;
        const oy = (py ?? size.h / 2) - size.h / 2;
        return { z: nz, x: (v.x + ox) * f - ox, y: (v.y + oy) * f - oy };
      });
    },
    [size.w, size.h],
  );

  // roda do mouse: zoom no ponto (o mapa ocupa a área dele, então a roda é do mapa)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!wheelZoom && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelAt.current < 220) return;
      wheelAt.current = now;
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, wheelZoom]);

  const v = view;
  const left = v ? v.x - size.w / 2 : 0;
  const top = v ? v.y - size.h / 2 : 0;

  // posições na tela + agrupamento por grade de 58 px
  const placed = useMemo(() => {
    const out = { houses: [] as { ids: string[]; x: number; y: number; p: MapPoint }[], pois: [] as { p: MapPoint; x: number; y: number }[], visible: [] as string[] };
    if (!v) return out;
    const pad = 60;
    const houses: { p: MapPoint; x: number; y: number }[] = [];
    for (const p of points) {
      const x = wx(p.lng, v.z) - left;
      const y = wy(p.lat, v.z) - top;
      if (x < -pad || y < -pad || x > size.w + pad || y > size.h + pad) continue;
      if (p.kind === "poi") {
        if ((p.minZoom === undefined || v.z >= p.minZoom) && (p.maxZoom === undefined || v.z <= p.maxZoom)) out.pois.push({ p, x, y });
        continue;
      }
      if (x >= 0 && y >= 0 && x <= size.w && y <= size.h) out.visible.push(p.id);
      houses.push({ p, x, y });
    }
    // agrupamento por distância: cada casa entra no grupo mais próximo a menos de R px; o centro é a média
    const R = cluster && v.z < MAX_Z ? 62 : 0;
    const groups: { ids: string[]; sx: number; sy: number; x: number; y: number; p: MapPoint }[] = [];
    for (const h of houses) {
      let best: (typeof groups)[number] | null = null;
      let bd = R;
      for (const g of groups) {
        const d = Math.hypot(g.x - h.x, g.y - h.y);
        if (d < bd) {
          bd = d;
          best = g;
        }
      }
      if (best) {
        best.ids.push(h.p.id);
        best.sx += h.x;
        best.sy += h.y;
        best.x = best.sx / best.ids.length;
        best.y = best.sy / best.ids.length;
      } else groups.push({ ids: [h.p.id], sx: h.x, sy: h.y, x: h.x, y: h.y, p: h.p });
    }
    out.houses = groups.map((g) => ({ ids: g.ids, x: g.x, y: g.y, p: g.p }));
    return out;
  }, [points, v, left, top, size.w, size.h, cluster]);

  const visibleKey = placed.visible.join(",");
  useEffect(() => {
    if (v) onVisible?.(placed.visible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  const select = (id: string | null) => {
    setActive(id);
    onSelect?.(id);
  };

  if (!points.length) return null;
  const tiles: { x: number; y: number; key: string; src: string }[] = [];
  if (v && size.w) {
    const n = 2 ** v.z;
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.w) / TILE); tx++)
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + size.h) / TILE); ty++)
        if (ty >= 0 && ty < n)
          tiles.push({ x: tx, y: ty, key: `${v.z}/${tx}/${ty}`, src: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/${v.z}/${ty}/${((tx % n) + n) % n}` });
  }
  const act = active ? placed.houses.find((h) => h.ids.length === 1 && h.ids[0] === active) : null;
  const actPoint = act?.p;

  return (
    <div
      ref={box}
      className={`relative isolate touch-none select-none overflow-hidden rounded-[1.75rem] bg-[#e9e8e6] ${dragging ? "cursor-grabbing" : "cursor-grab"} ${className}`}
      onPointerDown={(e) => {
        ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (!v) return;
        if (ptrs.current.size === 2) {
          const [a, b] = [...ptrs.current.values()];
          gesture.current = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: v.x, vy: v.y, moved: true, dist: Math.hypot(a.x - b.x, a.y - b.y) };
        } else gesture.current = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: false };
      }}
      onPointerMove={(e) => {
        const g = gesture.current;
        if (!g || !ptrs.current.has(e.pointerId)) return;
        ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (ptrs.current.size >= 2 && g.dist) {
          // pinça: troca de nível quando a distância entre os dedos muda bastante
          const [a, b] = [...ptrs.current.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const ratio = d / g.dist;
          if (ratio > 1.45 || ratio < 0.68) {
            const r = box.current!.getBoundingClientRect();
            zoomAt(ratio > 1 ? 1 : -1, g.x - r.left, g.y - r.top);
            g.dist = d;
          }
          return;
        }
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        if (!g.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        if (!g.moved) (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        g.moved = true;
        touched.current = true;
        setDragging(true);
        setView((cur) => (cur ? { ...cur, x: g.vx - dx, y: g.vy - dy } : cur));
      }}
      onPointerUp={(e) => {
        ptrs.current.delete(e.pointerId);
        if (ptrs.current.size === 0) gesture.current = null;
        setDragging(false);
      }}
      onPointerCancel={(e) => {
        ptrs.current.delete(e.pointerId);
        gesture.current = null;
        setDragging(false);
      }}
      onDoubleClick={(e) => {
        const r = box.current!.getBoundingClientRect();
        zoomAt(1, e.clientX - r.left, e.clientY - r.top);
      }}
      role="region"
      aria-label="Mapa das casas"
    >
      {tiles.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={t.key}
          src={t.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute h-64 w-64 max-w-none opacity-0 transition-opacity duration-500"
          onLoad={(e) => (e.currentTarget.style.opacity = "1")}
          style={{ left: t.x * TILE - left, top: t.y * TILE - top }}
        />
      ))}

      {placed.pois.map(({ p, x, y }) =>
        p.icon ? (
          // a ponta do pino fica no lugar exato; o nome aparece aproximando (ou passando o mouse)
          <div key={p.id} className="absolute z-[5]" style={{ left: x, top: y, transform: "translate(-50%, -45px)" }}>
            <LandmarkMarker icon={p.icon} group={p.group ?? "other"} label={p.label ?? ""} showLabel={!!p.showLabel || (v?.z ?? 0) >= 13} />
          </div>
        ) : (
          <div key={p.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
            <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white shadow-md">
              <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
              {p.label}
            </span>
          </div>
        ),
      )}

      {placed.houses.map((h) => {
        const single = h.ids.length === 1;
        const id = h.ids[0];
        const on = single && (active === id || highlightId === id);
        const hot = !single && !!highlightId && h.ids.includes(highlightId);
        const dot = Math.min(64, 34 + Math.sqrt(h.ids.length) * 4);
        return (
          <button
            key={single ? id : `c-${id}`}
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onClick={() => (single ? select(active === id ? null : id) : zoomAt(2, h.x, h.y))}
            className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 ${on || hot ? "z-20 scale-110" : "z-10 hover:z-20 hover:scale-110"}`}
            style={{ left: h.x, top: h.y }}
            aria-label={single ? (h.p.title ?? h.p.label ?? "Casa") : `${h.ids.length} casas aqui, aproximar`}
          >
            {single && h.p.pin ? (
              // pino da casa: gota rosa da marca, bem diferente dos pontos de interesse (a ponta marca o lugar)
              <span className="flex flex-col items-center" style={{ transform: "translateY(-50%)" }}>
                <span className="mb-1 whitespace-nowrap rounded-full bg-accent px-3 py-1 text-[12px] font-semibold text-white shadow-md">{h.p.label ?? "Casa"}</span>
                <svg viewBox="0 0 40 52" className="h-[52px] w-10 drop-shadow-[0_8px_10px_rgba(0,0,0,0.35)]" aria-hidden>
                  <path d="M20 51C20 51 38 31.5 38 19A18 18 0 1 0 2 19C2 31.5 20 51 20 51Z" fill="var(--color-accent)" stroke="#fff" strokeWidth="2.5" />
                  <path d="M11.5 20 20 12.5 28.5 20M14 18.5V27h12v-8.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            ) : single ? (
              <span className={`block whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] ring-1 tabular transition-colors ${on ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-black/5"}`}>
                {h.p.label ?? "Casa"}
              </span>
            ) : (
              <span
                className={`grid place-items-center rounded-full font-semibold text-white shadow-[0_8px_22px_-8px_rgba(234,85,155,0.9)] ring-4 tabular transition-colors ${hot ? "bg-ink ring-ink/20" : "bg-accent ring-accent/25"}`}
                style={{ width: dot, height: dot, fontSize: h.ids.length > 99 ? 12 : 13 }}
              >
                {h.ids.length}
              </span>
            )}
          </button>
        );
      })}

      {act && actPoint?.href && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="vpo-photo-in absolute z-30 w-64 -translate-x-1/2 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
          style={{ left: Math.min(Math.max(act.x, 140), size.w - 140), top: act.y < size.h / 2 ? act.y + 26 : act.y - 26 - 232 }}
        >
          <button type="button" onClick={() => select(null)} className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink shadow" aria-label="Fechar">
            <X className="h-4 w-4" />
          </button>
          <Link href={actPoint.href} className="block">
            {actPoint.image && (
              <span className="relative block h-36 w-full">
                <Photo src={actPoint.image} alts={actPoint.imageAlts} sizes="256px" quality={60} className="object-cover" />
              </span>
            )}
            <span className="block p-3.5">
              <span className="block text-[14px] font-medium leading-snug text-ink">{actPoint.title}</span>
              {actPoint.sub && <span className="mt-1 block text-[12px] text-muted">{actPoint.sub}</span>}
            </span>
          </Link>
        </div>
      )}

      <div className="absolute right-3 top-3 z-30 flex flex-col overflow-hidden rounded-full bg-white shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => zoomAt(1)} className="grid h-10 w-10 place-items-center text-ink transition hover:bg-surface" aria-label="Aproximar">
          <Plus className="h-4 w-4" />
        </button>
        <span className="mx-2 h-px bg-line" />
        <button type="button" onClick={() => zoomAt(-1)} className="grid h-10 w-10 place-items-center text-ink transition hover:bg-surface" aria-label="Afastar">
          <Minus className="h-4 w-4" />
        </button>
      </div>
      <p className="pointer-events-none absolute bottom-2 right-3 z-30 rounded bg-white/70 px-1.5 text-[10px] text-ink/60">Esri, HERE, Garmin, © OpenStreetMap</p>
    </div>
  );
}
