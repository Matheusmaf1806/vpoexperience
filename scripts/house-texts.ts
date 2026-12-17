/**
 * Textos das casas: lê a descrição completa de cada casa na Master (uma a uma, com calma por causa do
 * limite de requisições) e grava
 *   - data/house-facts.json   sala de jogos ("g"), spa ("s") e taxa do condomínio na chegada ("t");
 *   - as frases que ainda não têm tradução em data/house-lines.json, das mais comuns às mais raras.
 *
 *   npm run casas:textos
 *
 * As descrições ficam em .cache/house-texts.json: pode parar e rodar de novo, continua de onde parou.
 */
import "./env";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createMvhFromEnv } from "../src/server/suppliers/mvh/adapter";
import { parseDescription } from "../src/server/suppliers/mvh/content";
import { localFees } from "../src/server/suppliers/mvh/local-fees";
import { lineKey, sentencesOf, splitDescription, translateLine } from "../src/server/suppliers/mvh/translate";

const root = path.join(import.meta.dirname, "..");
const CACHE = path.join(root, ".cache/house-texts.json");
const FACTS = path.join(root, "data/house-facts.json");
const MISSING = path.join(root, ".cache/house-lines-missing.json");
mkdirSync(path.dirname(CACHE), { recursive: true });
const texts: Record<string, string> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

if (!process.argv.includes("--offline")) {
  const mvh = createMvhFromEnv();
  if (!mvh) throw new Error("Falta a MASTER_VACATION_HOME_API_KEY no .env.");
  const houses = await mvh.showcase!();
  const base = (process.env.MASTER_VACATION_HOME_BASE_URL || "https://api.mastervh.one").replace(/\/$/, "");
  let n = 0;
  for (const h of houses) {
    if (texts[h.productId] !== undefined) continue;
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${base}/api/v1/public/units/${h.productId}`, { headers: { "X-API-Key": process.env.MASTER_VACATION_HOME_API_KEY ?? "" } }).catch(() => null);
      if (res?.ok) {
        texts[h.productId] = ((await res.json()) as { description?: string }).description ?? "";
        break;
      }
      await sleep(res?.status === 429 ? 20_000 : 3_000);
    }
    if (++n % 20 === 0) {
      writeFileSync(CACHE, JSON.stringify(texts));
      console.log(`${Object.keys(texts).length} de ${houses.length}`);
    }
    await sleep(2_200);
  }
  writeFileSync(CACHE, JSON.stringify(texts));
}

const facts: Record<string, string> = {};
const missing = new Map<string, { n: number; ex: string }>();
let total = 0;
let done = 0;
for (const [id, t] of Object.entries(texts)) {
  const keys = new Set(parseDescription(t).features.map((f) => f.key));
  facts[id] = `${keys.has("games") ? "g" : ""}${keys.has("spa") ? "s" : ""}${localFees(t).length ? "t" : ""}`;
  for (const l of splitDescription(t)) {
    if (l.skip) continue;
    for (const s of l.heading ? [l.text] : sentencesOf(l.text)) {
      total++;
      if (translateLine(s) !== null) {
        done++;
        continue;
      }
      const k = lineKey(s);
      missing.set(k, { n: (missing.get(k)?.n ?? 0) + 1, ex: s });
    }
  }
}
writeFileSync(FACTS, `${JSON.stringify(facts)}\n`);
const list = [...missing].sort((a, b) => b[1].n - a[1].n);
writeFileSync(MISSING, JSON.stringify(list.map(([k, v]) => [v.n, k]), null, 0));
console.log(`${Object.keys(texts).length} casas · ${Object.values(facts).filter((f) => f.includes("g")).length} com sala de jogos, ${Object.values(facts).filter((f) => f.includes("s")).length} com spa`);
console.log(`Frases traduzidas: ${total ? Math.round((done / total) * 1000) / 10 : 0}% (${list.length} diferentes ainda sem tradução, em .cache/house-lines-missing.json)`);
