/**
 * Separa as fotos das casas por ambiente (piscina, fachada, salas, cozinha, quartos, banheiros…) e
 * escolhe a capa (a fachada). A Master só manda nomes de arquivo como legenda, então cada foto é lida pelo
 * Vision do macOS (offline e grátis), por isso este script roda num Mac, não na Vercel.
 *
 *   npm run fotos:ambientes                 casas novas ou cuja capa saiu do ar (a Master trocou as fotos)
 *   npm run fotos:ambientes -- --force      refaz todas
 *   npm run fotos:ambientes -- --limit 20   só as 20 primeiras pendentes
 *   npm run fotos:ambientes -- --ids 392135,379973
 *   npm run fotos:ambientes -- --reclassificar   reaplica as regras aos rótulos já guardados (sem baixar nada)
 *
 * O resultado vai para a tabela house_photos (o site só lê). Pode parar e rodar de novo: continua de onde parou.
 */
import "./env";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { and, eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/server/db";
import { housePhotos } from "../src/server/db/schema";
import { createMvhFromEnv, MVH_CODE } from "../src/server/suppliers/mvh/adapter";
import { classifyPhoto, labelSignature, pickCover, smoothRooms } from "../src/server/suppliers/mvh/content";

const run = promisify(execFile);
const BIN = path.join(import.meta.dirname, "vision/classify");
const SRC = path.join(import.meta.dirname, "vision/classify.swift");

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(url: string, file: string): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) return false;
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
      return true;
    } catch {
      await sleep(1000);
    }
  }
  return false;
}

async function pool<T>(items: T[], n: number, fn: (x: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  }));
}

type Vision = { caption: string | null; labels: Record<string, number> };

/** Em quantas casas cada foto aparece: a partir de 3 é foto do condomínio e não serve de fachada. */
const seenIn = new Map<string, number>();
function countPhotos(vision: Vision[]) {
  for (const k of new Set(vision.map((v) => labelSignature(v.labels)))) seenIn.set(k, (seenIn.get(k) ?? 0) + 1);
}
const shared = (labels: Record<string, number>) => (seenIn.get(labelSignature(labels)) ?? 0) >= 3;

/** A foto ainda existe na Master? Na dúvida (rede), considera que sim. */
async function gone(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15_000) });
    return res.status === 403 || res.status === 404 || res.status === 410;
  } catch {
    return false;
  }
}

function classify(photos: { url: string; caption: string | null; labels: Record<string, number> }[]) {
  const rooms = smoothRooms(photos.map((p) => classifyPhoto(p.labels, p.caption)));
  const out = photos.map((p, i) => ({ url: p.url, room: rooms[i] }));
  const vision: Vision[] = photos.map((p) => ({ caption: p.caption, labels: p.labels }));
  return { out, vision, cover: pickCover(out.map((p, i) => ({ ...p, labels: photos[i].labels })), shared) };
}

/** Reaplica as regras aos rótulos guardados, sem baixar fotos nem chamar a Master. */
async function reclassify() {
  const db = getDb();
  const rows = await db.select().from(housePhotos).where(eq(housePhotos.supplierCode, MVH_CODE));
  for (const r of rows) if (r.vision) countPhotos(r.vision as Vision[]);
  let n = 0;
  let missing = 0;
  for (const r of rows) {
    const photos = r.photos as { url: string }[];
    const vision = r.vision as Vision[] | null;
    if (!vision || vision.length !== photos.length) {
      missing++;
      continue;
    }
    const { out, cover } = classify(photos.map((p, i) => ({ url: p.url, ...vision[i] })));
    await db.update(housePhotos).set({ photos: out, cover, updatedAt: new Date() }).where(and(eq(housePhotos.supplierCode, MVH_CODE), eq(housePhotos.productId, r.productId)));
    n++;
  }
  console.log(`Reclassificadas: ${n} casas.${missing ? ` ${missing} sem rótulos guardados (rode com --force).` : ""}`);
}

async function main() {
  if (flag("reclassificar")) return reclassify();
  if (process.platform !== "darwin") throw new Error("Este script usa o Vision do macOS: rode num Mac.");
  if (!existsSync(BIN)) {
    console.log("Compilando o classificador…");
    await run("swiftc", ["-O", SRC, "-o", BIN]);
  }
  const mvh = createMvhFromEnv();
  if (!mvh) throw new Error("MASTER_VACATION_HOME_API_KEY não configurada.");
  const db = getDb();

  const ids = opt("ids")?.split(",").map((s) => s.trim()).filter(Boolean);
  const units = (await mvh.units()).filter((u) => !ids || ids.includes(String(u.unit_id)));
  const rows = await db.select({ id: housePhotos.productId, photos: housePhotos.photos, cover: housePhotos.cover, vision: housePhotos.vision }).from(housePhotos).where(eq(housePhotos.supplierCode, MVH_CODE));
  for (const r of rows) if (r.vision) countPhotos(r.vision as Vision[]);
  const done = new Map(rows.map((r) => [r.id, (r.photos as { url: string }[]).map((p) => p.url).join("|")]));
  // a Master trocou as fotos da casa (a capa guardada não existe mais): lê de novo
  if (!ids && !flag("force")) {
    const stale: string[] = [];
    await pool(rows, 12, async (r) => {
      if (r.cover && (await gone(r.cover))) stale.push(r.id);
    });
    for (const id of stale) done.delete(id);
    if (stale.length) console.log(`${stale.length} casas com a capa fora do ar: ${stale.join(", ")}`);
  }
  const limit = Number(opt("limit") ?? Infinity);
  console.log(`${units.length} casas; ${done.size} já processadas.`);

  let count = 0;
  for (const u of units) {
    if (count >= limit) break;
    const id = String(u.unit_id);
    if (!flag("force") && !ids && done.has(id)) continue;

    let detail = null;
    for (let attempt = 0; attempt < 6 && !detail; attempt++) {
      try {
        detail = await mvh.unitDetail(id);
        if (!detail) break;
      } catch (e) {
        const wait = /429|limite/.test(String(e)) ? 30_000 : 5_000;
        console.log(`  ${id}: ${String((e as Error).message).slice(0, 80)}; esperando ${wait / 1000} s`);
        await sleep(wait);
      }
    }
    if (!detail) continue;
    const photos = [...(detail.photos ?? [])]
      .filter((p) => p?.url?.trim())
      .sort((a, b) => Number(b.is_main ?? 0) - Number(a.is_main ?? 0) || Number(a.display_order ?? 0) - Number(b.display_order ?? 0))
      .map((p) => ({ url: p.url!.trim(), caption: p.caption ?? null }));
    if (!photos.length) continue;
    if (!flag("force") && done.get(id) === photos.map((p) => p.url).join("|")) continue;

    const dir = await mkdtemp(path.join(tmpdir(), "vpo-fotos-"));
    try {
      const files: (string | null)[] = photos.map(() => null);
      await pool(photos, 8, async (p, i) => {
        const f = path.join(dir, `${String(i).padStart(3, "0")}.jpg`);
        if (await download(p.url, f)) files[i] = f;
      });
      const ok = files.filter((f): f is string => !!f);
      const labels = new Map<string, Record<string, number>>();
      if (ok.length) {
        const { stdout } = await run(BIN, ok, { maxBuffer: 32 * 1024 * 1024 });
        for (const line of stdout.split("\n")) {
          if (!line.trim()) continue;
          const o = JSON.parse(line) as { file: string; labels: Record<string, number> };
          labels.set(o.file, o.labels);
        }
      }
      const { out, vision, cover } = classify(photos.map((p, i) => ({ url: p.url, caption: p.caption, labels: files[i] ? (labels.get(path.basename(files[i]!)) ?? {}) : {} })));
      await db
        .insert(housePhotos)
        .values({ supplierCode: MVH_CODE, productId: id, photos: out, cover, vision })
        .onConflictDoUpdate({ target: [housePhotos.supplierCode, housePhotos.productId], set: { photos: out, cover, vision, updatedAt: new Date() } });
      count++;
      const tally = Object.entries(out.reduce<Record<string, number>>((a, p) => ((a[p.room] = (a[p.room] ?? 0) + 1), a), {})).map(([k, v]) => `${k} ${v}`).join(", ");
      console.log(`✔ ${count} · ${id} · ${out.length} fotos (${tally})`);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
    await sleep(1200); // folga para o limite de requisições da Master
  }
  console.log(`Pronto: ${count} casas processadas.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
