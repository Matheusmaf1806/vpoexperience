/**
 * VPO Experience: a única loja desta plataforma (sem white-label).
 * A loja continua gravada na tabela `affiliates` (uma linha só), para reaproveitar carrinho, pedidos,
 * cupons e margens; o slug abaixo é o que liga a aplicação a essa linha.
 */
export const VPO_SLUG = process.env.STORE_SLUG?.trim() || "vpo-experience";

export const VPO = {
  name: "VPO Experience",
  pink: "#EA559B",
  ink: "#0B0B0C",
  tagline: "Casas de temporada em Orlando, com o cuidado VPO.",
  instagram: "vpoexperience",
  site: "https://vpoexperience.com",
} as const;
