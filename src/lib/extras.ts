/**
 * Serviços extras oferecidos na página da casa e no checkout. O cliente só marca o que quer: nada é
 * cobrado no pedido. A equipe VPO vê no painel, confirma disponibilidade e valor e combina direto.
 */
export const EXTRAS = [
  { key: "piscina", group: "casa", label: "Aquecimento da piscina", text: "Água quentinha, com pedido mínimo de 2 dias seguidos." },
  { key: "churrasqueira", group: "casa", label: "Churrasqueira", text: "Pronta para usar, nas casas em que é permitida." },
  { key: "mercado", group: "casa", label: "Compras de mercado", text: "A geladeira abastecida antes de vocês chegarem." },
  { key: "limpeza", group: "casa", label: "Limpeza extra", text: "Uma arrumação no meio da estadia." },
  { key: "ingressos", group: "viagem", label: "Ingressos dos parques", text: "Disney, Universal e outras atrações." },
  { key: "transfer", group: "viagem", label: "Transfer", text: "Do aeroporto até a porta da casa." },
  { key: "carro", group: "viagem", label: "Aluguel de carro", text: "Do tamanho do grupo e das malas." },
  { key: "chip", group: "viagem", label: "Chip de internet", text: "Celular funcionando desde o desembarque." },
  { key: "experiencias", group: "viagem", label: "Experiências", text: "Jantares, passeios e celebrações." },
] as const;

export type ExtraKey = (typeof EXTRAS)[number]["key"];

export const isExtra = (k: string): k is ExtraKey => EXTRAS.some((e) => e.key === k);
export const extraLabels = (keys: readonly string[] | null | undefined) => EXTRAS.filter((e) => keys?.includes(e.key)).map((e) => e.label);
