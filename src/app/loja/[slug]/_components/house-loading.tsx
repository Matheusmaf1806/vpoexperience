import { PrintLoader } from "@/components/brand";

/** Tela de espera: a digital da VPO pulsando, com uma mensagem para quem está sonhando com a viagem. */
export function HouseLoading({ title = "Estamos buscando a sua casa dos sonhos em Orlando…", text = "Em instantes você vê as casas livres nas suas datas." }: { title?: string; text?: string }) {
  return (
    <main className="-mb-28 grid min-h-[calc(100svh-var(--store-top,76px))] place-items-center bg-ink px-6 text-center text-white">
      <div className="flex flex-col items-center">
        <div className="relative grid h-40 w-40 place-items-center">
          {[0, 1, 2].map((i) => (
            <span key={i} className="vpo-ring h-full w-full" style={{ "--i": i } as React.CSSProperties} aria-hidden />
          ))}
          <PrintLoader label={title} className="h-20 w-20" />
        </div>
        <p className="mt-8 max-w-2xl text-balance text-[clamp(1.5rem,3vw,2.25rem)] font-light leading-[1.15] tracking-[-0.03em]">{title}</p>
        <p className="mt-3 text-[15px] text-white/55">{text}</p>
      </div>
    </main>
  );
}
