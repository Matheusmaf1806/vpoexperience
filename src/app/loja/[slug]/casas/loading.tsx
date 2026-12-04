import { PrintLoader } from "@/components/brand";

/** Enquanto a Master calcula preço e disponibilidade: a digital da VPO "lendo" as casas. */
export default function Loading() {
  return (
    <main className="-mb-28 grid min-h-[calc(100svh-var(--store-top,76px))] place-items-center bg-ink px-6 text-center text-white">
      <div className="flex flex-col items-center">
        <div className="relative grid h-40 w-40 place-items-center">
          {[0, 1, 2].map((i) => (
            <span key={i} className="vpo-ring h-full w-full" style={{ "--i": i } as React.CSSProperties} aria-hidden />
          ))}
          <PrintLoader label="Procurando casas" className="h-20 w-20" />
        </div>
        <p className="mt-8 text-[clamp(1.5rem,3vw,2.25rem)] font-light tracking-[-0.03em]">Procurando as melhores casas…</p>
        <p className="mt-2 text-[14px] text-white/50">Conferindo preço e disponibilidade em tempo real.</p>
      </div>
    </main>
  );
}
