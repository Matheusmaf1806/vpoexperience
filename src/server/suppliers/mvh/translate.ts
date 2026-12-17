/**
 * Descrição completa da casa em português. Os textos da Master são montados com as mesmas frases, então
 * cada frase é traduzida uma vez em data/house-lines.json (números viram "#") e vale para todas as casas.
 * Frase ainda sem tradução não aparece no site: `npm run casas:textos` lista as que faltam.
 */
import lines from "../../../../data/house-lines.json";

const MEMORY = lines as Record<string, string>;

export type TextBlock = { title: string | null; lines: string[] };

const NUM = /\d+(?:[.,]\d+)*/g;

/** Chave da frase na memória: sem marcador, sem ponto final, minúscula e com "#" no lugar dos números. */
export function lineKey(s: string): string {
  return s
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/^[\s•*+·\-–—]+/, "")
    .replace(/^\d+\s*[-.)]\s*(?=[A-Za-z])/, "")
    .replace(/\s+/g, " ")
    .replace(/[\s.:;!]+$/, "")
    .toLowerCase()
    .replace(NUM, "#");
}

const numbersOf = (s: string) =>
  s
    .replace(/^[\s•*+·\-–—]+/, "")
    .replace(/^\d+\s*[-.)]\s*(?=[A-Za-z])/, "")
    .match(NUM) ?? [];

/** "1,295" (americano) → "1.295"; "12.3" → "12,3". */
const brNumber = (n: string) => (/^\d{1,3}(,\d{3})+$/.test(n) ? n.replace(/,/g, ".") : n.replace(".", ","));

/** Famílias de frases que só mudam no nome do condomínio ou em uma palavra. */
const RULES: [RegExp, string][] = [
  [/^check-? ?(in|out) (after|before|by|until)/, ""],
  [/^(disney|sea ?world|universal|epic|convention|legoland)[^.]*\(# ?(mi|min|miles?)\)/, ""],
  [/^(resort|community|gated community): /, ""],
  [/shared bathroom (between|in)|^bathroom in hallway/, ""],
  [/ amenities( - \$# per day \/ per home)?$/, "Lazer do condomínio"],
  [/^[a-z' ]+ parking$/, "Estacionamento"],
  [/^commercial vehicles?\b.*\b(not (allowed|permitted)|prohibited)/, "Não são permitidos veículos comerciais, motorhomes, trailers, ônibus, carrinhos de golfe nem barcos."],
  [/^please (place|dispose|put)\b.*\btrash\b/, "Coloque o lixo todos os dias na lixeira externa."],
  [/usps/, "O correio americano (USPS) não entrega em casas de temporada, e o pacote volta para o remetente."],
  [/\bups\b.*\b(dhl|fedex)\b/, "Use transportadoras como UPS, FedEx ou DHL."],
  [/not responsible for (any )?unexpected issues with your online purchases/, "Não nos responsabilizamos por problemas com compras pela internet."],
  [/nearest supermarket/, "Para o restante da estadia, há supermercados por perto."],
  [/^mid-stay cleaning services?/, "Uma limpeza durante a estadia pode ser pedida, com custo à parte."],
  [/washcloths/, "Toalhas de rosto não estão incluídas: leve as suas."],
  [/(pack 'n play|portable crib).*high chair.*(free|included)/, "Berço portátil e cadeirão gratuitos, se você pedir"],
  [/^family rooms? with flat[- ](screen|panel) tv$/, "Sala de estar com TV de tela plana"],
  [/(towed|towing) at (the )?(guest|owner)'s expense/, "Veículos em local proibido são guinchados, por conta do hóspede."],
  [/(parking|parked|park) (is not permitted )?on (the )?grass/, "Não é permitido estacionar na grama nem bloquear a calçada."],
  [/blocking the sidewalk|obstructs the sidewalk|^do not block driveways/, "Não bloqueie entradas de garagem, calçadas, hidrantes nem caixas de correio."],
  [/^vehicles parked on the street must face/, "Na rua, estacione no sentido do trânsito, com o lado do passageiro junto à calçada."],
  [/pumps? ha(s|ve) a (built-in )?safety|^(it|they|this way).*(shuts?|causes a temporary shut) off/, "Em dias muito frios, o sistema de segurança pode desligar o aquecedor por um tempo para proteger o equipamento."],
  [/^(please )?keep in mind (that )?this service is optional/, "O serviço é opcional e depende de disponibilidade."],
  [/^the (oasis|retreat) club - champions ?gate/, "Clube do condomínio (The Oasis Club e The Retreat Club)"],
  [/^champions ?gate basketball, soccer field/, "Quadra de basquete, campo de futebol e parquinho"],
  [/^champions ?gate country club golf course/, "Campo de golfe do Country Club (com taxa)"],
  [/^(the )?(bronson|hideaway|reef) club - /, ""],
  [/^clubhouse \(# ?(mi|ft)\)|^mco \(/, ""],
  [/ amenities.* included with your stay,? featuring$/, "Lazer do condomínio"],
  [/ amenities - .*phase #$/, "Lazer do condomínio"],
  [/private screened-in pool (&|and) spa ?\+ /, "Piscina privativa e spa, com tela e cerca de proteção"],
  [/private screened-in pool ?\+ (child )?safety/, "Piscina privativa com tela e cerca de proteção"],
  [/^covered lanai.*private pool/, "Varanda coberta e piscina privativa com cerca de proteção"],
  [/lanai with (private )?screened-in pool and spa/, "Varanda coberta com piscina e spa"],
  [/private pool (with|\+) child safety/, "Piscina privativa com cerca de proteção para crianças"],
  [/service or emotional support animals/, "Animais de serviço precisam de cadastro válido no condomínio."],
];

/** Tradução da frase; "" = não precisa aparecer; null = falta traduzir. */
export function translateLine(s: string): string | null {
  const key = lineKey(s).replace(/^>/, "");
  const t = MEMORY[key] ?? RULES.find(([re]) => re.test(key))?.[1];
  if (t === undefined) return null;
  const nums = numbersOf(s);
  let i = 0;
  // {f} = graus Fahrenheit convertidos para Celsius
  return t.replace(/#(F?)/g, (_m, f) => {
    const n = nums[i++] ?? "";
    return f ? `${Math.round(((Number(n) - 32) * 5) / 9)} °C` : brNumber(n);
  });
}

const isHeading = (l: string) => {
  const t = l.replace(/^[\s•*\-–—]+/, "").replace(/[^A-Za-z]/g, "");
  return t.length > 2 && l.length < 70 && t === t.toUpperCase();
};

/** Seções já mostradas em outro lugar da página (quartos) ou só em inglês. */
const SKIP_SECTION = /bedroom|floor\b|^sleep/i;
/** Ficha que a página já mostra: condomínio, tamanho, endereço e distâncias. */
const SKIP_LINE = /^[\s•*\-–—]*(community\s*:|location\s*:|address\s*:|\d+\s*bed ?rooms?\b|bedroom\s*#?\d|disney\s*\(|convention center\s*\(|[\w ]+\(\d+([.,]\d+)?\s*(min|miles?)\.?\))/i;

export function splitDescription(text: string): { heading: boolean; skip: boolean; text: string }[] {
  const out: { heading: boolean; skip: boolean; text: string }[] = [];
  let skipping = false;
  for (const raw of text.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\r/g, "").split("\n")) {
    const l = raw.replace(/\s+/g, " ").trim();
    if (!/[A-Za-z]/.test(l)) continue;
    if (isHeading(l)) {
      skipping = SKIP_SECTION.test(l);
      out.push({ heading: true, skip: skipping, text: l });
      continue;
    }
    if (skipping || SKIP_LINE.test(l) || /master ?vacation|mastervh/i.test(l)) {
      out.push({ heading: false, skip: true, text: l });
      continue;
    }
    out.push({ heading: false, skip: false, text: l });
  }
  return out;
}

/** Frases de uma linha (cada uma tem a sua tradução). */
export const sentencesOf = (l: string) => l.split(/(?<=[a-z)\]"'’][.!?])\s+(?=[A-Z])/);

export function translateDescription(text: string | null | undefined): TextBlock[] {
  const blocks: TextBlock[] = [];
  let cur: TextBlock = { title: null, lines: [] };
  const push = () => {
    if (cur.lines.length) blocks.push(cur);
  };
  // a mesma frase em português não se repete dentro do bloco
  const add = (sentences: (string | null)[]) => {
    const seen = cur.lines.join(" ");
    const pt = [...new Set(sentences)].filter((x): x is string => !!x && !cur.lines.includes(x) && !(x.endsWith(".") && seen.includes(x))).join(" ");
    if (pt) cur.lines.push(pt);
  };
  for (const l of splitDescription(text ?? "")) {
    if (l.heading) {
      const title = l.skip ? null : translateLine(l.text) || null;
      // aviso escrito como título ("É preciso fazer um cadastro...") continua no bloco, como frase
      if (title?.endsWith(".")) {
        add([title]);
        continue;
      }
      push();
      cur = { title, lines: [] };
      continue;
    }
    if (l.skip) continue;
    add(sentencesOf(l.text).map((x) => translateLine(x)));
  }
  push();
  // blocos com o mesmo título (ex.: dois "Estacionamento") viram um só
  const byTitle = new Map<string, TextBlock>();
  return blocks.filter((b) => {
    const prev = b.title ? byTitle.get(b.title) : undefined;
    if (!prev) {
      if (b.title) byTitle.set(b.title, b);
      return true;
    }
    for (const l of b.lines) if (!prev.lines.includes(l)) prev.lines.push(l);
    return false;
  });
}
