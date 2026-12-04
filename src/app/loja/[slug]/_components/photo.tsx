import Image, { type ImageProps } from "next/image";

/**
 * Foto otimizada (AVIF/WebP no tamanho certo para cada tela). Use `sizes` de acordo com o layout:
 * a foto de 400 KB da administradora chega ao celular com ~40 KB.
 */
export function Photo({ src, alt = "", className, sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw", priority, quality = 75, ...rest }: Omit<ImageProps, "src" | "alt"> & { src: string; alt?: string }) {
  return <Image src={src} alt={alt} fill sizes={sizes} quality={quality} priority={priority} className={className} {...rest} />;
}
