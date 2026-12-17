/**
 * Política de cancelamento das casas, definida pela VPO em Painel › Configurações. Enquanto não for
 * publicada, o site mostra a regra que vem da reserva (hoje, não reembolsável), e nunca um percentual inventado.
 */
export type CancellationRules = {
  published: boolean;
  /** Com pelo menos estes dias antes do check-in: devolve tudo, menos `fullFeePct`. */
  fullDays: number;
  fullFeePct: number;
  /** Entre `partialDays` e `fullDays`: devolve `partialPct`. Daí para baixo: sem reembolso. */
  partialDays: number;
  partialPct: number;
};

/** Sugestão que já vem preenchida no painel (modelo da administradora). Só vale depois de publicada. */
export const SUGGESTED_RULES: CancellationRules = { published: false, fullDays: 30, fullFeePct: 6, partialDays: 7, partialPct: 50 };

const pct = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

export type CancellationTier = { when: string; what: string };

export function cancellationTiers(r: CancellationRules | null | undefined): CancellationTier[] {
  if (!r?.published) return [];
  return [
    { when: `${r.fullDays} dias ou mais antes do check-in`, what: r.fullFeePct > 0 ? `reembolso do valor pago, menos ${pct(r.fullFeePct)}` : "reembolso integral" },
    ...(r.partialDays < r.fullDays ? [{ when: `menos de ${r.fullDays} e mais de ${r.partialDays} dias antes`, what: r.partialPct > 0 ? `reembolso de ${pct(r.partialPct)} do valor pago` : "sem reembolso" }] : []),
    { when: r.partialDays < r.fullDays ? `${r.partialDays} dias ou menos antes` : `menos de ${r.fullDays} dias antes`, what: "sem reembolso" },
  ];
}

/** Uma frase, para o carrinho, o checkout e o voucher. */
export function cancellationLine(r: CancellationRules | null | undefined): string | null {
  const t = cancellationTiers(r);
  return t.length ? `${t.map((x) => `${x.when}: ${x.what}`).join("; ")}.` : null;
}
