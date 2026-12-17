/**
 * Prepara um banco novo (produção) com o mínimo para a loja abrir. Roda no deploy depois das
 * migrações (vercel-build). Só cria o que falta, e nunca mexe no que a VPO configurou; a exceção são as
 * fotos das casas, que acompanham o arquivo do repositório.
 *   - fornecedores, configurações e cotação inicial do dólar;
 *   - a loja da VPO (com a marca) e a margem padrão;
 *   - o primeiro usuário do painel (equipe@vpoexperience.com) com senha aleatória, mostrada uma vez no log;
 *   - a seleção Luxury inicial (data/luxury.json), uma única vez: depois vale o que estiver no painel;
 *   - as fotos das casas separadas por cômodo (data/house-photos.json, gerado no Mac pelo
 *     `npm run fotos:ambientes` e exportado com `npm run fotos:exportar`).
 */
import "./env";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { closeDb, getDb, resolveDatabaseUrl } from "../src/server/db";
import { affiliates, fxRates, housePhotos, luxuryHouses, marginRules, settings, subrinhoUsers, suppliers } from "../src/server/db/schema";
import { createSubrinhoUser } from "../src/server/admin/affiliates";
import { upsertMarginRule } from "../src/server/admin/margins";
import { updateBranding } from "../src/server/admin/branding";
import { recordFxRate } from "../src/server/fx";
import { photo } from "../src/lib/images";
import { VPO_SLUG } from "../src/lib/vpo";
import { DEFAULT_SETTINGS, writeSetting } from "../src/server/settings";
import { MVH_CODE } from "../src/server/suppliers/mvh/adapter";
import { SUPPLIERS } from "../src/server/suppliers/registry";

if (!resolveDatabaseUrl()) {
  console.warn("⚠ DATABASE_URL não definida: banco não preparado.");
  process.exit(0);
}
const db = getDb();
const done: string[] = [];

await db.insert(suppliers).values(SUPPLIERS.map(({ ref: _ref, ...s }) => s)).onConflictDoNothing();
await db.insert(settings).values(Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value: value as never }))).onConflictDoNothing();
const [rate] = await db.select({ id: fxRates.id }).from(fxRates).limit(1);
if (!rate) {
  await recordFxRate(db, { currency: "USD", rate: "5.42", source: "manual" });
  await recordFxRate(db, { currency: "EUR", rate: "5.86", source: "manual" });
  done.push("cotação inicial");
}

let [owner] = await db.select({ id: subrinhoUsers.id }).from(subrinhoUsers).limit(1);
if (!owner) {
  const password = randomBytes(9).toString("base64url");
  owner = await createSubrinhoUser(db, { name: "Equipe VPO", email: "equipe@vpoexperience.com", password, role: "OWNER" });
  console.log(`\n🔑 Primeiro acesso ao painel (/painel): equipe@vpoexperience.com / ${password}\n   Troque a senha em Painel › Segurança. Esta senha não aparece de novo.\n`);
  done.push("usuário do painel");
}

const [rule] = await db.select({ id: marginRules.id }).from(marginRules).limit(1);
if (!rule) {
  await upsertMarginRule(db, { owner: "SUBRINHO", scope: "DEFAULT", marginPct: "10", label: "Padrão VPO" }, owner.id);
  done.push("margem padrão 10%");
}

const [store] = await db.select({ id: affiliates.id }).from(affiliates).where(eq(affiliates.slug, VPO_SLUG));
if (!store) {
  const [a] = await db.insert(affiliates).values({ name: "VPO Experience", slug: VPO_SLUG, email: "contato@vpoexperience.com", brandColor: "#EA559B" }).returning();
  await updateBranding(db, a.id, {
    brandColor: "#EA559B", darkColor: "#0B0B0C", fontFamily: "inter-tight",
    logoUrl: "/brand/vpo-logo.svg", logoOnDarkUrl: "/brand/vpo-logo.svg", faviconUrl: null,
    heroTitle: "A casa certa\nem Orlando.", heroSubtitle: "Casas de temporada com piscina, escolhidas e acompanhadas pela VPO, do primeiro clique à entrega das chaves.",
    heroImageUrl: photo("1613490493576-7fde63acd811", 2000), heroImage2Url: photo("villaPool", 1200),
    tagline: "Casas de temporada em Orlando, com o cuidado VPO.", instagram: "vpoexperience", showPoweredBy: false,
  });
  done.push("loja VPO");
}

type Row = { s: string; p: string; photos: unknown; cover: string | null };
const raw = readFileSync(path.join(import.meta.dirname, "../data/house-photos.json"), "utf8");
const rows = JSON.parse(raw) as Row[];
const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(housePhotos);
const version = createHash("sha1").update(raw).digest("hex").slice(0, 12);
const [seen] = await db.select().from(settings).where(eq(settings.key, "housePhotosVersion"));
if (n < rows.length || seen?.value !== version) {
  for (let i = 0; i < rows.length; i += 200) {
    await db
      .insert(housePhotos)
      .values(rows.slice(i, i + 200).map((r) => ({ supplierCode: r.s, productId: r.p, photos: r.photos, cover: r.cover })))
      .onConflictDoUpdate({ target: [housePhotos.supplierCode, housePhotos.productId], set: { photos: sql`excluded.photos`, cover: sql`excluded.cover` } });
  }
  await writeSetting(db, "housePhotosVersion", version);
  done.push(`fotos de ${rows.length} casas`);
}

const [lux] = await db.select().from(settings).where(eq(settings.key, "luxurySeeded"));
if (!lux) {
  const ids = JSON.parse(readFileSync(path.join(import.meta.dirname, "../data/luxury.json"), "utf8")) as string[];
  await db.insert(luxuryHouses).values(ids.map((productId) => ({ supplierCode: MVH_CODE, productId }))).onConflictDoNothing();
  await writeSetting(db, "luxurySeeded", true);
  done.push(`seleção Luxury com ${ids.length} casas`);
}

console.log(done.length ? `✔ Banco preparado: ${done.join(", ")}` : "✔ Banco já estava preparado");
await closeDb();
