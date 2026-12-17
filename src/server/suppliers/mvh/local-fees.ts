/**
 * Taxas que o condomínio cobra do hóspede na chegada, fora do total da Master. A Master só informa
 * isso no texto da casa; sem este aviso, o "preço com tudo incluído" estaria errado nessas casas.
 */
export const LOCAL_FEE = "Taxa do condomínio, fora deste total: ";

const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/\$\s?(\d+(?:\.\d+)?)\s*\+\s*(\d+)\s*% tax per day[\s\S]{0,260}?fee is mandatory/i, (m) => `US$ ${num(m[1])} + ${m[2]}% de imposto por dia, pagos no check-in.`],
  [/resort fee of \$\s?(\d+(?:\.\d+)?)[^.\n]*? per vehicle/i, (m) => `US$ ${num(m[1])} por veículo, pagos na chegada.`],
  [/resort access fee:?\s*\$\s?(\d+(?:\.\d+)?)\s*\+\s*tax per vehicle/i, (m) => `US$ ${num(m[1])} mais impostos por veículo, uma vez por estadia.`],
  [/required to purchase a \$\s?(\d+(?:\.\d+)?)[^.\n]{0,40}gate card for each vehicle/i, (m) => `cartão de acesso de US$ ${num(m[1])} por veículo, sem reembolso.`],
  [/there is a \$\s?(\d+(?:\.\d+)?) condominium fee/i, (m) => `US$ ${num(m[1])}, pagos na chegada.`],
];

const num = (s: string) => Number(s).toLocaleString("pt-BR");

export function localFees(description: string | null | undefined): string[] {
  const t = (description ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
  return RULES.flatMap(([re, text]) => {
    const m = t.match(re);
    return m ? [LOCAL_FEE + text(m)] : [];
  });
}
