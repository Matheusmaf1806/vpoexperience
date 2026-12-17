/**
 * Sala de jogos e spa de cada casa. O cadastro resumido da Master não traz essas informações (só a
 * descrição completa), então elas são lidas uma vez por `npm run casas:textos` e guardadas em
 * data/house-facts.json. Casa nova, ainda fora do arquivo: vale o título da Master.
 */
import facts from "../../../../data/house-facts.json";

const DATA = facts as Record<string, string>;

export function houseFacts(id: string, headline?: string | null): { gameRoom: boolean; spa: boolean; localFee?: boolean } {
  const f = DATA[id];
  if (f !== undefined) return { gameRoom: f.includes("g"), spa: f.includes("s"), ...(f.includes("t") ? { localFee: true } : {}) };
  const h = headline ?? "";
  return { gameRoom: /game ?room|arcade/i.test(h), spa: /\bspa\b|hot tub|jacuzzi/i.test(h) };
}
