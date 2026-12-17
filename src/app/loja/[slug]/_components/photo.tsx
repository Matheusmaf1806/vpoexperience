"use client";

import { useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";
import { VpoPrint } from "@/components/brand";

/**
 * Foto otimizada (AVIF/WebP no tamanho certo para cada tela). Use `sizes` de acordo com o layout:
 * a foto de 400 KB da administradora chega ao celular com ~40 KB.
 * Se a foto não carregar (a administradora trocou ou apagou), passa para a próxima de `alts`; sem
 * nenhuma válida, mostra a imagem padrão da VPO. Nunca fica o ícone de imagem quebrada.
 */
export function Photo({
  src,
  alts,
  alt = "",
  className,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority,
  quality = 75,
  onFail,
  ...rest
}: Omit<ImageProps, "src" | "alt"> & { src: string | null | undefined; alts?: string[]; alt?: string; /** Nenhuma das fotos carregou. */ onFail?: () => void }) {
  const list = [src, ...(alts ?? [])].filter((u): u is string => !!u);
  const key = list.join("|");
  const [state, setState] = useState({ key, i: 0 });
  const i = state.key === key ? state.i : 0;
  const current = list[i];
  const tried = useRef<string | null>(null);
  const next = () => {
    if (tried.current === `${key}#${i}`) return;
    tried.current = `${key}#${i}`;
    setState({ key, i: i + 1 });
    if (i + 1 >= list.length) onFail?.();
  };
  if (!current)
    return (
      <span role={alt ? "img" : undefined} aria-label={alt || undefined} className="absolute inset-0 grid place-items-center bg-[linear-gradient(150deg,#fbe9f1,#efe6df)]">
        <VpoPrint className="h-2/5 max-h-28 w-auto opacity-60" />
      </span>
    );
  return (
    <Image
      key={current}
      src={current}
      alt={alt}
      fill
      sizes={sizes}
      quality={quality}
      priority={priority}
      className={className}
      onError={next}
      // falhou antes de a página ficar interativa: o onError não dispara
      ref={(el) => {
        if (el?.complete && el.naturalWidth === 0 && el.currentSrc) next();
      }}
      {...rest}
    />
  );
}
